import { db, type Database } from '../db.js'
import { listDatasets, tableOf } from '../datasets.js'
import type {
  GameConfig,
  RuntimeAttackMode,
  RuntimeAudioCue,
  RuntimeHero,
  RuntimeMonster,
  RuntimePartner,
  RuntimeSkill,
  RuntimeStage,
  RuntimeUltimateForm,
} from '../models/game-config.js'

function requireDb(): Database {
  if (!db) throw new Error('游戏配置数据源尚未连接')
  return db
}

function gameTable(name: string): string {
  const datasets = listDatasets()
  if (datasets.length !== 1) throw new Error(`Expected one bound dataset, found ${datasets.length}`)
  return tableOf(datasets[0].dataset_uid, name)
}

function jsonObject(value: unknown): Record<string, any> {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value as Record<string, any>
  if (typeof value !== 'string') return {}
  try {
    const parsed = JSON.parse(value)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

function effectsOf(metaValue: unknown): RuntimeSkill['effects'] {
  const effects = jsonObject(metaValue).effects
  if (!Array.isArray(effects)) return []
  return effects
    .map((effect) => ({ key: String(effect?.key ?? ''), value: Number(effect?.value) }))
    .filter((effect) => effect.key && Number.isFinite(effect.value))
}

function monsterBehavior(value: unknown): RuntimeMonster['behavior'] | undefined {
  if (value === 'teleport' || value === 'erratic' || value === 'ranged' || value === 'charge') return value
  return undefined
}

export function runtimeMonsterFromRow(row: Record<string, any>): RuntimeMonster {
  const meta = jsonObject(row.meta)
  const projectileCount = Math.max(1, Number(meta.projectile_count ?? 1))
  const behavior = monsterBehavior(row.move_pattern)
  return {
    id: row.monster_code,
    name: row.monster_name,
    glyph: String(meta.glyph ?? row.monster_name.slice(0, 1)),
    kind: row.monster_type === 'boss' || meta.is_boss === true ? 'boss' : 'minion',
    hp: Number(row.base_hp),
    r: Number(row.size),
    speed: Number(row.speed),
    dmg: Number(row.base_damage),
    score: Number(row.reward_score),
    armor: Number(meta.armor ?? 0),
    color: String(meta.color ?? 'rgb(180, 72, 62)'),
    accent: String(meta.accent ?? 'rgb(244, 188, 134)'),
    visualForm: String(meta.visual_form ?? 'armored_guard'),
    projectileCount,
    stationaryProjectileCount: Math.max(projectileCount, Number(meta.stationary_projectile_count ?? projectileCount)),
    rageProjectileCount: Math.max(projectileCount, Number(meta.rage_projectile_count ?? meta.stationary_projectile_count ?? projectileCount)),
    projectileSpeed: Math.max(1, Number(meta.projectile_speed ?? 5.4)),
    projectileRadius: Math.max(2, Number(meta.projectile_radius ?? 5)),
    projectileForm: meta.projectile_form === 'sword_wave' || meta.projectile_form === 'magic_wave' ? meta.projectile_form : 'orb',
    projectilePierce: Math.max(0, Math.floor(Number(meta.projectile_pierce ?? 0))),
    rangedAnchorX: Math.max(300, Math.min(1000, Number(meta.ranged_anchor_x ?? 760))),
    shootCadence: Math.max(0, Number(meta.shoot_cadence ?? 0)),
    rageShootCadence: Math.max(0, Number(meta.rage_shoot_cadence ?? 0)),
    radialBurstEvery: Math.max(0, Math.floor(Number(meta.radial_burst_every ?? 0))),
    ...(behavior ? { behavior } : {}),
  }
}

export function runtimeStageFromRow(row: Record<string, any>): RuntimeStage {
  const meta = jsonObject(row.meta)
  const bossWaves = Array.isArray(meta.boss_waves)
    ? meta.boss_waves.map((wave: unknown) => {
      const value = jsonObject(wave)
      return {
        bossIds: Array.isArray(value.boss_ids) ? value.boss_ids.map(String) : [],
        ...(value.label ? { label: String(value.label) } : {}),
        hpScale: Math.max(.1, Number(value.hp_scale ?? 1)),
        damageScale: Math.max(.1, Number(value.damage_scale ?? 1)),
        sizeScale: Math.max(.5, Number(value.size_scale ?? 1)),
      }
    }).filter((wave: { bossIds: string[] }) => wave.bossIds.length > 0)
    : []
  const epilogueMeta = jsonObject(meta.epilogue)
  const epiloguePanels = Array.isArray(epilogueMeta.panels)
    ? epilogueMeta.panels.map((panel: unknown) => {
      const value = jsonObject(panel)
      return {
        order: Math.max(1, Number(value.order ?? 1)),
        chapter: String(value.chapter ?? ''),
        title: String(value.title ?? ''),
        copy: String(value.copy ?? ''),
        assetId: String(value.asset_id ?? ''),
        scene: String(value.scene ?? ''),
      }
    }).filter((panel: { title: string; copy: string; assetId: string }) => panel.title && panel.copy && panel.assetId)
      .sort((a: { order: number }, b: { order: number }) => a.order - b.order)
    : []
  return {
    id: Number(row.stage_id),
    name: row.stage_name,
    minionIds: Array.isArray(meta.minion_ids) ? meta.minion_ids.map(String) : [],
    bossIds: Array.isArray(meta.boss_ids) ? meta.boss_ids.map(String) : [],
    minionCount: Number(row.spawn_base),
    spawnEvery: Number(meta.spawn_every ?? 30),
    hpScale: Number(meta.hp_scale ?? 1),
    speedScale: Number(meta.speed_scale ?? 1),
    damageScale: Math.max(0, Number(meta.damage_scale ?? 1)),
    bossWaves,
    ...(epiloguePanels.length ? {
      epilogue: {
        version: String(epilogueMeta.version ?? ''),
        panels: epiloguePanels,
      },
    } : {}),
    final: meta.final === true,
  }
}

export async function loadGameConfig(): Promise<GameConfig> {
  const database = requireDb()
  const [skillRows, monsterRows, stageRows, attackRows, ultimateRows, heroRows, partnerRows, audioRows] = await Promise.all([
    database.query<any>(`SELECT skill_code, skill_name, skill_type, description, meta FROM ${gameTable('game_skills')} WHERE meta->>'active'='true' ORDER BY skill_type, skill_code`),
    database.query<any>(`SELECT monster_code, monster_name, monster_type, base_hp, size, speed, base_damage, reward_score, move_pattern, meta FROM ${gameTable('game_monsters')} WHERE meta->>'active'='true' ORDER BY monster_type, monster_code`),
    database.query<any>(`SELECT stage_id, stage_name, spawn_base, meta FROM ${gameTable('game_stages')} WHERE meta->>'active'='true' ORDER BY stage_order, stage_id`),
    database.query<any>(`SELECT mode_id, mode_name, description, mechanic, color, accent, meta FROM ${gameTable('game_attack_modes')} WHERE meta->>'active'='true' ORDER BY sort_order, mode_id`),
    database.query<any>(`SELECT form_id, form_name, short_name, description, color, accent FROM ${gameTable('game_ultimate_forms')} WHERE meta->>'active'='true' ORDER BY sort_order, form_id`),
    database.query<any>(`SELECT hero_code, hero_name, title, attack_kind, attack_name, description, primary_color, accent_color, base_stats, visual_profile FROM ${gameTable('game_heroes')} WHERE meta->>'active'='true' ORDER BY sort_order, hero_code`),
    database.query<any>(`SELECT partner_code, partner_name, title, glyph, role, attack_style, signature, color, accent, damage_mul, cadence_mul, meta FROM ${gameTable('game_partners')} WHERE meta->>'active'='true' ORDER BY sort_order, partner_code`),
    database.query<any>(`SELECT cue_code, cue_name, cue_type, trigger_event, volume, cooldown_ms, polyphony, synth_profile, music_pattern FROM ${gameTable('game_audio_cues')} WHERE meta->>'active'='true' ORDER BY sort_order, cue_code`),
  ])

  const skills: RuntimeSkill[] = skillRows.map((row) => ({
    id: row.skill_code,
    track: row.skill_type,
    name: row.skill_name,
    desc: row.description,
    effects: effectsOf(row.meta),
  }))
  const monsters: RuntimeMonster[] = monsterRows.map(runtimeMonsterFromRow)
  const stages: RuntimeStage[] = stageRows.map(runtimeStageFromRow)
  const attackModes: RuntimeAttackMode[] = attackRows.map((row) => {
    const meta = jsonObject(row.meta)
    return {
      id: Number(row.mode_id),
      name: row.mode_name,
      description: row.description,
      mechanic: row.mechanic,
      color: row.color,
      accent: row.accent,
      soundCue: String(meta.sound_cue ?? 'wave_fire'),
      visualProfile: jsonObject(meta.visual_profile),
    }
  })
  const ultimateForms: RuntimeUltimateForm[] = ultimateRows.map((row) => ({
    id: Number(row.form_id), name: row.form_name, shortName: row.short_name,
    description: row.description, color: row.color, accent: row.accent,
  }))
  const heroes: RuntimeHero[] = heroRows.map((row) => ({
    id: row.hero_code,
    name: row.hero_name,
    title: row.title,
    attackKind: row.attack_kind,
    attackName: row.attack_name,
    description: row.description,
    primaryColor: row.primary_color,
    accentColor: row.accent_color,
    baseStats: jsonObject(row.base_stats),
    visualProfile: jsonObject(row.visual_profile),
  }))
  const partners: RuntimePartner[] = partnerRows.map((row) => {
    const element = String(jsonObject(row.meta).element ?? '')
    return {
      id: row.partner_code,
      name: row.partner_name,
      title: row.title,
      glyph: row.glyph,
      role: row.role,
      attackStyle: row.attack_style,
      signature: row.signature,
      color: row.color,
      accent: row.accent,
      damageMul: Number(row.damage_mul),
      cadenceMul: Number(row.cadence_mul),
      ...(element === 'metal' || element === 'wood' || element === 'water' || element === 'fire' || element === 'earth' ? { element } : {}),
    }
  })
  const audioCues: RuntimeAudioCue[] = audioRows.map((row) => ({
    id: row.cue_code,
    name: row.cue_name,
    type: row.cue_type,
    event: row.trigger_event,
    volume: Number(row.volume),
    cooldownMs: Number(row.cooldown_ms),
    polyphony: Number(row.polyphony),
    synth: jsonObject(row.synth_profile),
    music: jsonObject(row.music_pattern),
  }))

  const counts = { skills: skills.length, stages: stages.length, minions: monsters.filter((m) => m.kind === 'minion').length, bosses: monsters.filter((m) => m.kind === 'boss').length, attackModes: attackModes.length, ultimateForms: ultimateForms.length, heroes: heroes.length, partners: partners.length, audioCues: audioCues.length }
  assertCompleteGameConfig(counts)

  return { version: 'queyue-mobile-five-boss-v16-20260725', skills, monsters, stages, attackModes, ultimateForms, heroes, partners, audioCues }
}

export function assertCompleteGameConfig(counts: { skills: number; stages: number; minions: number; bosses: number; attackModes: number; ultimateForms: number; heroes: number; partners: number; audioCues: number }): void {
  const expected = { skills: 315, stages: 10, minions: 20, bosses: 18, attackModes: 10, ultimateForms: 10, heroes: 3, partners: 120, audioCues: 13 }
  const invalid = Object.entries(expected).filter(([key, count]) => counts[key as keyof typeof counts] !== count)
  if (invalid.length) throw new Error(`游戏配置不完整：${invalid.map(([key, count]) => `${key} 应为 ${count}`).join('，')}`)
}

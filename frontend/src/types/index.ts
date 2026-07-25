/**
 * [auto-generated] Type definitions synced from the backend models
 * Do not edit manually; run npx tsx scripts/gen-types.ts to regenerate
 *
 * Source: backend/src/models/game-config.ts
 * Source: backend/src/models/score.ts
 */
export interface SkillEffect {
  key: string
  value: number
}

export interface RuntimeSkill {
  id: string
  track: string
  name: string
  desc: string
  effects: SkillEffect[]
}

export interface RuntimeMonster {
  id: string
  name: string
  glyph: string
  kind: 'minion' | 'boss'
  hp: number
  r: number
  speed: number
  dmg: number
  score: number
  armor: number
  color: string
  accent: string
  visualForm: string
  projectileCount: number
  stationaryProjectileCount: number
  rageProjectileCount: number
  projectileSpeed: number
  projectileRadius: number
  projectileForm: 'orb' | 'sword_wave' | 'magic_wave'
  projectilePierce: number
  rangedAnchorX: number
  shootCadence: number
  rageShootCadence: number
  radialBurstEvery: number
  behavior?: 'march' | 'teleport' | 'erratic' | 'ranged' | 'charge'
}

export interface RuntimeStage {
  id: number
  name: string
  minionIds: string[]
  bossIds: string[]
  minionCount: number
  spawnEvery: number
  hpScale: number
  speedScale: number
  damageScale: number
  bossWaves: Array<{
    bossIds: string[]
    label?: string
    hpScale: number
    damageScale: number
    sizeScale: number
  }>
  epilogue?: {
    version: string
    panels: Array<{
      order: number
      chapter: string
      title: string
      copy: string
      assetId: string
      scene: string
    }>
  }
  final: boolean
}

export interface RuntimeAttackMode {
  id: number
  name: string
  description: string
  mechanic: string
  color: string
  accent: string
  soundCue: string
  visualProfile: Record<string, unknown>
}

export interface RuntimeUltimateForm {
  id: number
  name: string
  shortName: string
  description: string
  color: string
  accent: string
}

export interface RuntimeHero {
  id: string
  name: string
  title: string
  attackKind: 'wave' | 'laser' | 'sword'
  attackName: string
  description: string
  primaryColor: string
  accentColor: string
  baseStats: Record<string, number>
  visualProfile: Record<string, unknown>
}

export interface RuntimePartner {
  id: string
  name: string
  title: string
  glyph: string
  role: string
  attackStyle: string
  signature: string
  color: string
  accent: string
  damageMul: number
  cadenceMul: number
  element?: 'metal' | 'wood' | 'water' | 'fire' | 'earth'
}

export interface RuntimeAudioCue {
  id: string
  name: string
  type: 'music' | 'effect' | 'ambient' | 'ui'
  event: string
  volume: number
  cooldownMs: number
  polyphony: number
  synth: Record<string, unknown>
  music: Record<string, unknown>
}

export interface GameConfig {
  version: string
  skills: RuntimeSkill[]
  monsters: RuntimeMonster[]
  stages: RuntimeStage[]
  attackModes: RuntimeAttackMode[]
  ultimateForms: RuntimeUltimateForm[]
  heroes: RuntimeHero[]
  partners: RuntimePartner[]
  audioCues: RuntimeAudioCue[]
}

export interface Score {
  id: number
  player_name: string
  score: number
  wave_reached: number
  kills: number
  play_seconds: number
  created_at: string
}

export interface ScoreSubmission {
  player_name: string
  score: number
  wave_reached: number
  kills: number
  play_seconds: number
}

import { describe, expect, it } from 'vitest'
import { assertCompleteGameConfig, runtimeMonsterFromRow, runtimeStageFromRow } from '../../src/services/game-config.service.js'

describe('game config completeness', () => {
  it('rejects a catalog that loses one of the three starting heroes', () => {
    expect(() => assertCompleteGameConfig({ skills: 315, stages: 10, minions: 20, bosses: 18, attackModes: 10, ultimateForms: 10, heroes: 2, partners: 120, audioCues: 13 })).toThrow('heroes 应为 3')
  })

  it('accepts the complete ten-stage production catalog', () => {
    expect(() => assertCompleteGameConfig({ skills: 315, stages: 10, minions: 20, bosses: 18, attackModes: 10, ultimateForms: 10, heroes: 3, partners: 120, audioCues: 13 })).not.toThrow()
  })

  it('rejects the retired six-stage catalog', () => {
    expect(() => assertCompleteGameConfig({ skills: 315, stages: 6, minions: 20, bosses: 18, attackModes: 10, ultimateForms: 10, heroes: 3, partners: 120, audioCues: 13 })).toThrow('stages 应为 10')
  })

  it('maps the fourth boss barrage profile from dataset metadata', () => {
    const boss = runtimeMonsterFromRow({
      monster_code: 'venom_oracle', monster_name: '百目毒魔', monster_type: 'boss',
      base_hp: 1000, size: 42, speed: 1, base_damage: 20, reward_score: 900, move_pattern: 'ranged',
      meta: {
        visual_form: 'venom_archdemon', projectile_count: 3, stationary_projectile_count: 9,
        rage_projectile_count: 13, projectile_speed: 6.2, projectile_radius: 6,
        projectile_form: 'magic_wave', projectile_pierce: 3,
        ranged_anchor_x: 640, shoot_cadence: 36, rage_shoot_cadence: 24, radial_burst_every: 3,
      },
    })
    expect(boss).toMatchObject({
      visualForm: 'venom_archdemon', projectileCount: 3, stationaryProjectileCount: 9,
      projectileForm: 'magic_wave', projectilePierce: 3,
      rageProjectileCount: 13, rangedAnchorX: 640, shootCadence: 36,
      rageShootCadence: 24, radialBurstEvery: 3, behavior: 'ranged',
    })
  })

  it('maps the incoming-damage scale from stage metadata', () => {
    expect(runtimeStageFromRow({
      stage_id: 2,
      stage_name: '霜火河道',
      spawn_base: 34,
      meta: {
        minion_ids: ['frostling'],
        boss_ids: ['frost_queen'],
        spawn_every: 29,
        hp_scale: 1.16,
        speed_scale: 1,
        damage_scale: .78,
        boss_waves: [
          { boss_ids: ['crimson_overlord'], label: '前锋', hp_scale: .48, damage_scale: .7, size_scale: .8 },
          { boss_ids: ['moon_tyrant'], label: '终极首领', hp_scale: 1.1, damage_scale: 1.05, size_scale: 1.2 },
        ],
        epilogue: {
          version: 'queyue-epilogue-comic-v15-20260725',
          panels: [
            { order: 2, chapter: '终章之二', title: '孤烽复明', copy: '烽火再明。', asset_id: 'epilogue-02', scene: 'beacon' },
            { order: 1, chapter: '终章之一', title: '长夜裂晓', copy: '长夜将晓。', asset_id: 'epilogue-01', scene: 'strike' },
          ],
        },
        final: false,
      },
    })).toMatchObject({
      id: 2,
      minionCount: 34,
      spawnEvery: 29,
      hpScale: 1.16,
      speedScale: 1,
      damageScale: .78,
      bossWaves: [
        { bossIds: ['crimson_overlord'], label: '前锋', hpScale: .48, damageScale: .7, sizeScale: .8 },
        { bossIds: ['moon_tyrant'], label: '终极首领', hpScale: 1.1, damageScale: 1.05, sizeScale: 1.2 },
      ],
      epilogue: {
        version: 'queyue-epilogue-comic-v15-20260725',
        panels: [
          { order: 1, chapter: '终章之一', title: '长夜裂晓', copy: '长夜将晓。', assetId: 'epilogue-01', scene: 'strike' },
          { order: 2, chapter: '终章之二', title: '孤烽复明', copy: '烽火再明。', assetId: 'epilogue-02', scene: 'beacon' },
        ],
      },
      final: false,
    })
  })

  it('leaves generic seek movement to the established boss identity fallback', () => {
    expect(runtimeMonsterFromRow({
      monster_code: 'venom_oracle', monster_name: '百目毒魔', monster_type: 'boss',
      base_hp: 1000, size: 42, speed: 1, base_damage: 20, reward_score: 900,
      move_pattern: 'seek', meta: { visual_form: 'venom_archdemon' },
    }).behavior).toBeUndefined()
  })
})

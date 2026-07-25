import { describe, expect, it } from 'vitest'
import type { HeroDef, MonsterDef, StageDef } from './runtimeConfig'
import {
  barrageProjectilesPerSecond,
  bossTtkSeconds,
  heroSingleTargetDps,
  projectileBuildDps,
  spiritBuildDps,
  stagePressureIndex,
  stageSpawnDurationSeconds,
  ultimateBuildDps,
} from './balanceModel'

const stages: StageDef[] = [
  { id: 1, name: '青铜峡谷', minionIds: [], bossIds: [], minionCount: 30, spawnEvery: 30, hpScale: 1.12, speedScale: .96, final: false },
  { id: 2, name: '霜火河道', minionIds: [], bossIds: [], minionCount: 38, spawnEvery: 27, hpScale: 1.24, speedScale: 1, final: false },
  { id: 3, name: '骸骨前线', minionIds: [], bossIds: [], minionCount: 46, spawnEvery: 24, hpScale: 1.36, speedScale: 1.04, final: false },
  { id: 4, name: '瘟月密林', minionIds: [], bossIds: [], minionCount: 54, spawnEvery: 21, hpScale: 1.48, speedScale: 1.07, final: false },
  { id: 5, name: '熔晶王城', minionIds: [], bossIds: [], minionCount: 56, spawnEvery: 18, hpScale: 1.56, speedScale: 1.08, final: false },
]

const heroes: HeroDef[] = [
  { id: 'wang', name: '王荣荣', title: '', attackKind: 'wave', attackName: '', description: '', primaryColor: '', accentColor: '', baseStats: { boltDamage: 6.5, fireCdMul: .9, autoDamage: 2.8, critChance: .06, critDamage: 1.9 }, visualProfile: {} },
  { id: 'shen', name: '沈曜', title: '', attackKind: 'laser', attackName: '', description: '', primaryColor: '', accentColor: '', baseStats: { boltDamage: 3.7, fireCdMul: .4, autoDamage: 2.6, critChance: .08, critDamage: 1.8 }, visualProfile: {} },
  { id: 'pei', name: '裴凌霄', title: '', attackKind: 'sword', attackName: '', description: '', primaryColor: '', accentColor: '', baseStats: { boltDamage: 9.5, fireCdMul: 1.15, autoDamage: 2.7, critChance: .15, critDamage: 2.05 }, visualProfile: {} },
]

function boss(hp: number, barrage: Partial<MonsterDef> = {}): MonsterDef {
  return { id: 'boss', name: '首领', glyph: '', kind: 'boss', hp, r: 42, speed: .5, dmg: 40, score: 0, armor: 4, color: '', accent: '', visualForm: 'moon_beast', ...barrage }
}

describe('moon beacon balance model', () => {
  it('keeps the first five stage pressure curve smooth with no third-to-fourth wall', () => {
    const pressure = stages.map(stagePressureIndex)
    const growth = pressure.slice(1).map((value, index) => value / pressure[index])
    expect(growth.every((ratio) => ratio >= 1.2 && ratio <= 1.32)).toBe(true)
    expect(growth[2]).toBeLessThan(1.3)
    expect(stages.map(stageSpawnDurationSeconds)).toEqual([15, 17.1, 18.4, 18.9, 16.8])
  })

  it('keeps the three heroes within a narrow base single-target DPS band', () => {
    const dps = heroes.map(heroSingleTargetDps)
    expect(Math.max(...dps) / Math.min(...dps)).toBeLessThan(1.25)
    expect(Math.min(...dps)).toBeGreaterThan(25)
  })

  it('turns the first x4-health boss into a readable thirty-five-second-plus fight at base power', () => {
    const ttk = heroes.map((hero) => bossTtkSeconds(hero, boss(1040), stages[0]))
    expect(Math.min(...ttk)).toBeGreaterThan(35)
    expect(Math.max(...ttk)).toBeLessThan(50)
    expect(1040 / 260).toBe(4)
  })

  it('introduces boss barrages progressively and makes the ranged boss denser in rage', () => {
    const frost = boss(1280, { stationaryProjectileCount: 7, rageProjectileCount: 11, shootCadence: 72, rageShootCadence: 50, radialBurstEvery: 3 })
    const storm = boss(1560, { stationaryProjectileCount: 11, rageProjectileCount: 15, shootCadence: 60, rageShootCadence: 40, radialBurstEvery: 3 })
    const venom = boss(1880, { stationaryProjectileCount: 15, rageProjectileCount: 21, shootCadence: 50, rageShootCadence: 30, radialBurstEvery: 2 })
    expect(barrageProjectilesPerSecond(frost)).toBeLessThan(barrageProjectilesPerSecond(storm))
    expect(barrageProjectilesPerSecond(storm)).toBeLessThan(barrageProjectilesPerSecond(venom))
    expect(barrageProjectilesPerSecond(venom, true)).toBeGreaterThan(barrageProjectilesPerSecond(venom) * 1.8)
  })

  it('keeps a level-20 ultimate build useful but below sustained projectile and spirit damage', () => {
    const projectile = projectileBuildDps({
      level: 20, damage: 19.8, growth: .06, lateGrowth: .045,
      fireCooldownFrames: 14.4, effectiveProjectiles: 1.3,
    })
    const spirit = spiritBuildDps({
      level: 20, damage: 16.4, growth: .065, lateGrowth: .05,
      companions: 4, cooldownFrames: 32, partnerDamageMultiplier: 1.05,
    })
    const ultimate = ultimateBuildDps({
      level: 20, damage: 43.9, growth: .035, lateGrowth: .018,
      cooldownFrames: 374, profileCoefficient: 62.4, strikeScale: .19,
    })

    expect(projectile).toBeGreaterThan(260)
    expect(spirit / projectile).toBeGreaterThan(.95)
    expect(spirit / projectile).toBeLessThan(1.3)
    expect(ultimate / projectile).toBeGreaterThan(.55)
    expect(ultimate / projectile).toBeLessThan(.8)
  })
})

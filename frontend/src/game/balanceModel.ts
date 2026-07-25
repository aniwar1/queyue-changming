import type { HeroDef, MonsterDef, StageDef } from './runtimeConfig'

const FRAMES_PER_SECOND = 60
const BASE_FIRE_COOLDOWN = 22
const BASE_AUTO_COOLDOWN = 40

export interface GrowthCurve {
  level: number
  growth: number
  lateGrowth: number
  lateGrowthStart?: number
}

export interface ProjectileBuild extends GrowthCurve {
  damage: number
  fireCooldownFrames: number
  effectiveProjectiles: number
}

export interface SpiritBuild extends GrowthCurve {
  damage: number
  companions: number
  cooldownFrames: number
  partnerDamageMultiplier: number
}

export interface UltimateBuild extends GrowthCurve {
  damage: number
  cooldownFrames: number
  profileCoefficient: number
  strikeScale: number
}

export function levelGrowthMultiplier({ level, growth, lateGrowth, lateGrowthStart = 12 }: GrowthCurve): number {
  const levels = Math.max(0, level - 1)
  const lateLevels = Math.max(0, level - Math.max(2, lateGrowthStart))
  return 1 + levels * Math.max(0, growth) + lateLevels * Math.max(0, lateGrowth)
}

export function projectileBuildDps(build: ProjectileBuild): number {
  return build.damage * levelGrowthMultiplier(build) * build.effectiveProjectiles * FRAMES_PER_SECOND / Math.max(3, build.fireCooldownFrames)
}

export function spiritBuildDps(build: SpiritBuild): number {
  return build.damage * levelGrowthMultiplier(build) * build.companions * build.partnerDamageMultiplier * FRAMES_PER_SECOND / Math.max(10, build.cooldownFrames)
}

export function ultimateBuildDps(build: UltimateBuild): number {
  const castDamage = build.damage * levelGrowthMultiplier(build) * build.profileCoefficient * build.strikeScale
  return castDamage * FRAMES_PER_SECOND / Math.max(278, build.cooldownFrames)
}

export function stagePressureIndex(stage: StageDef): number {
  return stage.hpScale * stage.speedScale / stage.spawnEvery * 1000
}

export function stageSpawnDurationSeconds(stage: StageDef): number {
  const burst = stage.final ? 2 : 1
  return stage.minionCount / burst * stage.spawnEvery / FRAMES_PER_SECOND
}

export function heroSingleTargetDps(hero: HeroDef): number {
  const damage = Number(hero.baseStats.boltDamage ?? 4)
  const fireCooldown = Math.max(3, BASE_FIRE_COOLDOWN * Number(hero.baseStats.fireCdMul ?? 1))
  const autoDamage = Number(hero.baseStats.autoDamage ?? 2)
  const critChance = Number(hero.baseStats.critChance ?? 0)
  const critDamage = Number(hero.baseStats.critDamage ?? 1.75)
  const expectedCritMultiplier = 1 + critChance * Math.max(0, critDamage - 1)
  return (damage * FRAMES_PER_SECOND / fireCooldown + autoDamage * FRAMES_PER_SECOND / BASE_AUTO_COOLDOWN) * expectedCritMultiplier
}

export function bossTtkSeconds(hero: HeroDef, boss: MonsterDef, stage: StageDef): number {
  return boss.hp * stage.hpScale / Math.max(1, heroSingleTargetDps(hero))
}

export function barrageProjectilesPerSecond(monster: MonsterDef, raging = false): number {
  const cadence = raging ? monster.rageShootCadence : monster.shootCadence
  if (!cadence) return 0
  const fan = raging ? monster.rageProjectileCount : monster.stationaryProjectileCount
  const ringEvery = monster.radialBurstEvery ?? 0
  const ring = ringEvery > 0 ? Math.max(12, Math.min(20, Number(fan ?? 1) + 5)) / ringEvery : 0
  return (Number(fan ?? 1) + ring) * FRAMES_PER_SECOND / cadence
}

export type SkillTrack = 'projectile' | 'tempo' | 'crit' | 'ultimate' | 'barrier' | 'wingman' | 'control' | 'survival' | 'economy' | 'boss'

export type SkillEffectKey =
  | 'attackForm' | 'ultForm' | 'boltDamage' | 'fireRate' | 'boltPierce' | 'multishot' | 'boltSpeed'
  | 'projectileSize'
  | 'splash' | 'chain' | 'burn' | 'autoDamage' | 'autoRate' | 'critChance' | 'critDamage'
  | 'ultDamage' | 'ultRadius' | 'ultCooldown' | 'ultKnockback' | 'ultFreeze' | 'ultExecute'
  | 'unlockBarrier' | 'barrierMax' | 'barrierRegen' | 'barrierThorns' | 'barrierDuration'
  | 'barrierCooldown' | 'barrierSlow' | 'addWingman' | 'wingmanDamage' | 'wingmanRate'
  | 'wingmanRange' | 'wingmanPierce' | 'wingmanSplash' | 'wingmanElement' | 'slowChance' | 'slowPower'
  | 'stunChance' | 'knockback' | 'crystalMax' | 'repair' | 'repairOnKill' | 'damageReduction'
  | 'xpGain' | 'scoreGain' | 'choiceLuck' | 'levelPace' | 'bossDamage' | 'bossArmorBreak' | 'execute'

export interface SkillDef { id: string; track: SkillTrack; name: string; desc: string; effects: Array<{ key: SkillEffectKey; value: number }> }
export interface MonsterDef {
  id: string; name: string; glyph: string; kind: 'minion' | 'boss'; hp: number; r: number; speed: number
  dmg: number; score: number; armor: number; color: string; accent: string; visualForm: string
  projectileCount?: number; stationaryProjectileCount?: number; rageProjectileCount?: number
  projectileSpeed?: number; projectileRadius?: number; rangedAnchorX?: number
  projectileForm?: 'orb' | 'sword_wave' | 'magic_wave'; projectilePierce?: number
  shootCadence?: number; rageShootCadence?: number; radialBurstEvery?: number
  behavior?: 'march' | 'teleport' | 'erratic' | 'ranged' | 'charge'
}
export interface BossWaveDef {
  bossIds: string[]; label?: string; hpScale?: number; damageScale?: number; sizeScale?: number
}
export interface StageDef {
  id: number; name: string; minionIds: string[]; bossIds: string[]; minionCount: number; spawnEvery: number
  hpScale: number; speedScale: number; damageScale?: number; bossWaves?: BossWaveDef[]
  epilogue?: {
    version: string
    panels: Array<{ order: number; chapter: string; title: string; copy: string; assetId: string; scene: string }>
  }
  final: boolean
}
export interface AttackMode { id: number; name: string; description: string; mechanic: string; color: string; accent: string; soundCue: string; visualProfile: Record<string, unknown> }
export interface UltimateForm { id: number; name: string; shortName: string; description: string; color: string; accent: string }
export interface HeroDef { id: string; name: string; title: string; attackKind: 'wave' | 'laser' | 'sword'; attackName: string; description: string; primaryColor: string; accentColor: string; baseStats: Record<string, number>; visualProfile: Record<string, any> }
export type CompanionElement = 'metal' | 'wood' | 'water' | 'fire' | 'earth'
export interface PartnerDef { id: string; name: string; title: string; glyph: string; role: string; attackStyle: string; signature: string; color: string; accent: string; damageMul: number; cadenceMul: number; element?: CompanionElement }
export interface AudioCue { id: string; name: string; type: 'music' | 'effect' | 'ambient' | 'ui'; event: string; volume: number; cooldownMs: number; polyphony: number; synth: Record<string, any>; music: Record<string, any> }
export interface GameConfig { version: string; skills: SkillDef[]; monsters: MonsterDef[]; stages: StageDef[]; attackModes: AttackMode[]; ultimateForms: UltimateForm[]; heroes: HeroDef[]; partners: PartnerDef[]; audioCues: AudioCue[] }

interface ApiResponse<T> { code: number; message: string; data: T | null }

export async function fetchGameConfig(signal?: AbortSignal): Promise<GameConfig> {
  const response = await fetch('/api/game-config', { signal })
  const payload = await response.json() as ApiResponse<GameConfig>
  if (!response.ok || payload.code !== 0 || !payload.data) throw new Error(payload.message || '游戏配置暂不可用')
  return payload.data
}

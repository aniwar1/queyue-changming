import type { GameAudio } from './audio'
import type { BossWaveDef, CompanionElement, GameConfig, HeroDef, MonsterDef, PartnerDef, SkillDef, SkillEffectKey, SkillTrack, StageDef } from './runtimeConfig'
import battlefieldArtUrl from '../assets/battlefield-moon-beacon-v3.png'
import heroAtlasUrl from '../assets/battle-heroes-atlas-v3.png'
import monsterAtlasUrl from '../assets/battle-monsters-atlas-v2.png'
import bossAtlasUrl from '../assets/battle-bosses-atlas-v1.webp'
import spiritGuardiansAtlasUrl from '../assets/spirit-guardians-five-elements-v1.webp'
import { drawUltimateVisual, type UltimateVisual } from './ultimateVfx'

const WIDTH = 1280
const HEIGHT = 720
const HERO = { x: 170, y: 360, r: 9.5 }
const BASE = { x: 76, y: 360, r: 22 }
const LANE_TOP = 0
const LANE_BOTTOM = HEIGHT
const BARRIER_X = 126
const MAX_ULTIMATE_SWORDS = 28
const MAX_PARTICLES = 360
const MAX_TRACES = 72
const MAX_RINGS = 36
const COLLISION_CELL = 96

interface SpriteFrame { x: number; y: number; width: number; height: number }

const HERO_SPRITE_FRAMES: Record<HeroDef['attackKind'], SpriteFrame> = {
  wave: { x: 42, y: 167, width: 546, height: 602 },
  laser: { x: 624, y: 163, width: 382, height: 595 },
  sword: { x: 1107, y: 160, width: 548, height: 607 },
}

export const SPIRIT_GUARDIAN_FRAMES: Record<CompanionElement, SpriteFrame> = {
  metal: { x: 0, y: 0, width: 420, height: 793 },
  wood: { x: 370, y: 0, width: 450, height: 793 },
  water: { x: 760, y: 0, width: 440, height: 793 },
  fire: { x: 1160, y: 0, width: 450, height: 793 },
  earth: { x: 1520, y: 0, width: 463, height: 793 },
}

export const HERO_SPRITE_BASE_HEIGHT = 112
export const HERO_SPRITE_SIZE_MULTIPLIER = .5

const HERO_ATTACK_DURATIONS: Record<HeroDef['attackKind'], number> = {
  wave: 16,
  laser: 14,
  sword: 20,
}

export interface HeroAttackPose {
  active: boolean
  phase: 'idle' | 'windup' | 'strike' | 'recovery'
  progress: number
  offsetX: number
  offsetY: number
  rotation: number
  scaleX: number
  scaleY: number
  trailAlpha: number
}

export function heroAttackDuration(attackKind: HeroDef['attackKind']): number {
  return HERO_ATTACK_DURATIONS[attackKind]
}

function easeOutQuart(value: number): number {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, value)), 4)
}

export function heroAttackPose(attackKind: HeroDef['attackKind'], framesRemaining: number): HeroAttackPose {
  if (framesRemaining <= 0) {
    return { active: false, phase: 'idle', progress: 0, offsetX: 0, offsetY: 0, rotation: 0, scaleX: 1, scaleY: 1, trailAlpha: 0 }
  }

  const duration = heroAttackDuration(attackKind)
  const progress = Math.max(0, Math.min(1, 1 - framesRemaining / duration))
  const windupX = attackKind === 'laser' ? -4 : attackKind === 'sword' ? -8 : -7
  const strikeX = attackKind === 'laser' ? -12 : attackKind === 'sword' ? 20 : 15
  const windupRotation = attackKind === 'laser' ? .045 : attackKind === 'sword' ? -.15 : -.09
  const strikeRotation = attackKind === 'laser' ? -.035 : attackKind === 'sword' ? .22 : .15

  if (progress < .24) {
    const amount = easeOutQuart(progress / .24)
    return {
      active: true,
      phase: 'windup',
      progress,
      offsetX: windupX * amount,
      offsetY: 2.5 * amount,
      rotation: windupRotation * amount,
      scaleX: 1 - .07 * amount,
      scaleY: 1 + .06 * amount,
      trailAlpha: 0,
    }
  }

  if (progress < .58) {
    const amount = easeOutQuart((progress - .24) / .34)
    const impact = Math.sin(Math.PI * Math.min(1, (progress - .24) / .34))
    return {
      active: true,
      phase: 'strike',
      progress,
      offsetX: windupX + (strikeX - windupX) * amount,
      offsetY: -3.5 * impact,
      rotation: windupRotation + (strikeRotation - windupRotation) * amount,
      scaleX: 1 + (attackKind === 'laser' ? .08 : .18) * impact,
      scaleY: 1 - (attackKind === 'laser' ? .05 : .1) * impact,
      trailAlpha: impact,
    }
  }

  const amount = easeOutQuart((progress - .58) / .42)
  return {
    active: true,
    phase: 'recovery',
    progress,
    offsetX: strikeX * (1 - amount),
    offsetY: -2 * (1 - amount),
    rotation: strikeRotation * (1 - amount),
    scaleX: 1 + .06 * (1 - amount),
    scaleY: 1 - .035 * (1 - amount),
    trailAlpha: .24 * (1 - amount),
  }
}

const MONSTER_SPRITE_FRAMES: readonly SpriteFrame[] = [
  { x: 58, y: 29, width: 455, height: 406 },
  { x: 607, y: 33, width: 432, height: 408 },
  { x: 1103, y: 84, width: 357, height: 386 },
  { x: 130, y: 544, width: 391, height: 358 },
  { x: 579, y: 573, width: 420, height: 345 },
  { x: 1025, y: 470, width: 506, height: 447 },
] as const

const BOSS_SPRITE_FRAMES: readonly SpriteFrame[] = Array.from({ length: 12 }, (_, index) => ({
  x: (index % 4) * 362,
  y: Math.floor(index / 4) * 362,
  width: 362,
  height: 362,
}))

export const GENERATED_BOSS_IDS = [
  'bronze_executioner',
  'verdant_root_king',
  'tide_naga_queen',
  'magma_lion_lord',
  'pagoda_colossus',
  'lantern_bone_monk',
  'jade_mantis_empress',
  'crimson_cavalry_lord',
  'thunder_kirin',
  'sunken_bell_revenant',
  'golden_scorpion_sovereign',
  'eclipse_star_judge',
] as const
const BOSS_SPRITE_INDEX = new Map<string, number>(GENERATED_BOSS_IDS.map((id, index) => [id, index]))

export function generatedBossSpriteFrameIndex(id: string): number {
  return BOSS_SPRITE_INDEX.get(id) ?? -1
}

function imageReady(image: HTMLImageElement | null): image is HTMLImageElement {
  return Boolean(image?.complete && image.naturalWidth > 0)
}

export type Status = 'playing' | 'paused' | 'choosing' | 'gameover' | 'victory'
type StagePhase = 'break' | 'minions' | 'boss' | 'final'
type EnemyKind = 'minion' | 'boss'
type BoltKind = 'skill' | 'auto' | 'wingman'
type EnemyBehavior = 'march' | 'teleport' | 'erratic' | 'ranged' | 'charge'
export type EliteAffixId =
  | 'unshakable' | 'swift' | 'vital' | 'mirror' | 'tiny' | 'giant' | 'iron' | 'berserk' | 'blinker'
  | 'serpentine' | 'artillery' | 'volley' | 'siege' | 'frostcore' | 'regenerator' | 'phase' | 'reflector'
  | 'magnetic' | 'overload' | 'legion' | 'healer' | 'guardian' | 'bombardier' | 'splitter' | 'thorned'
  | 'juggernaut' | 'stormwalker' | 'timewarper' | 'executioner' | 'shell' | 'evasive' | 'charger'
  | 'sniper' | 'multiplier' | 'crowned' | 'scorching'
export type EnemyFigureRole = 'spearman' | 'shieldbearer' | 'archer' | 'assassin' | 'mystic' | 'warlord'

export interface EliteAffixDef { id: EliteAffixId; label: string; color: string }
export const ELITE_AFFIX_POOL: EliteAffixDef[] = [
  { id: 'unshakable', label: '霸体', color: 'rgb(242, 198, 92)' },
  { id: 'swift', label: '疾行', color: 'rgb(104, 224, 200)' },
  { id: 'vital', label: '厚血', color: 'rgb(115, 204, 128)' },
  { id: 'mirror', label: '分身', color: 'rgb(181, 137, 242)' },
  { id: 'tiny', label: '缩小化', color: 'rgb(126, 214, 238)' },
  { id: 'giant', label: '巨大化', color: 'rgb(231, 137, 80)' },
  { id: 'iron', label: '铁甲', color: 'rgb(175, 184, 191)' },
  { id: 'berserk', label: '狂袭', color: 'rgb(239, 83, 65)' },
  { id: 'blinker', label: '闪烁', color: 'rgb(208, 144, 246)' },
  { id: 'serpentine', label: '蛇行', color: 'rgb(120, 213, 147)' },
  { id: 'artillery', label: '远射', color: 'rgb(242, 166, 80)' },
  { id: 'volley', label: '连珠', color: 'rgb(231, 116, 93)' },
  { id: 'siege', label: '破城', color: 'rgb(230, 105, 58)' },
  { id: 'frostcore', label: '冰核', color: 'rgb(128, 207, 244)' },
  { id: 'regenerator', label: '复苏', color: 'rgb(104, 208, 143)' },
  { id: 'phase', label: '虚化', color: 'rgb(159, 145, 236)' },
  { id: 'reflector', label: '反弹', color: 'rgb(237, 199, 116)' },
  { id: 'magnetic', label: '磁斥', color: 'rgb(112, 195, 228)' },
  { id: 'overload', label: '超载', color: 'rgb(245, 126, 67)' },
  { id: 'legion', label: '召众', color: 'rgb(199, 149, 93)' },
  { id: 'healer', label: '司命', color: 'rgb(113, 218, 163)' },
  { id: 'guardian', label: '护军', color: 'rgb(132, 170, 219)' },
  { id: 'bombardier', label: '爆裂', color: 'rgb(245, 99, 54)' },
  { id: 'splitter', label: '裂殖', color: 'rgb(193, 115, 218)' },
  { id: 'thorned', label: '荆棘', color: 'rgb(185, 202, 87)' },
  { id: 'juggernaut', label: '重锚', color: 'rgb(161, 151, 132)' },
  { id: 'stormwalker', label: '风行', color: 'rgb(115, 206, 218)' },
  { id: 'timewarper', label: '迟滞场', color: 'rgb(150, 132, 224)' },
  { id: 'executioner', label: '斩台', color: 'rgb(226, 84, 73)' },
  { id: 'shell', label: '硬壳', color: 'rgb(154, 184, 169)' },
  { id: 'evasive', label: '幻步', color: 'rgb(183, 150, 235)' },
  { id: 'charger', label: '冲阵', color: 'rgb(241, 145, 73)' },
  { id: 'sniper', label: '狙杀', color: 'rgb(235, 187, 91)' },
  { id: 'multiplier', label: '群生', color: 'rgb(202, 124, 185)' },
  { id: 'crowned', label: '王冠', color: 'rgb(244, 211, 112)' },
  { id: 'scorching', label: '灼弹', color: 'rgb(246, 104, 49)' },
]

export interface SkillChoiceView { id: string; track: SkillTrack; name: string; desc: string; element?: CompanionElement }
export interface GameSnapshot {
  wave: number; stage: number; stageName: string; stagePhase: string; level: number; xp: number; nextXp: number
  choices: SkillChoiceView[]; score: number; kills: number; crystalHp: number; crystalMax: number; ultFrac: number
  status: Status; seconds: number; barrierHp: number; barrierMax: number; barrierActive: boolean; wingmen: number; spiritLevel: number; partnerNames: string[]; partnerElements: CompanionElement[]; bossAlive: number
  bossRaging: boolean; bossId: string; bossName: string; bossGlyph: string; bossAccent: string; bossFormName: string; bossHpFrac: number; eliteAlive: number
  attackFormName: string; attackFormLevel: number; attackFormNext: string
  ultimateFormName: string; ultimateFormLevel: number; ultimateFormNext: string; nextMilestoneIn: number
  projectileType: string; projectileDamage: number; projectileLevel: number
  petType: string; petDamageMin: number; petDamageMax: number; petLevel: number
  ultimateType: string; ultimateDamage: number; ultimateLevel: number
  attackPower: number; attacksPerSecond: number; pierceCount: number; pierceKind: '穿透' | '传导'
  critChancePercent: number; critDamagePercent: number
}
export interface GameCallbacks {
  onState: (snapshot: GameSnapshot) => void
  onReady?: (snapshot: GameSnapshot) => void
}
export interface GameOptions { config: GameConfig; hero: HeroDef; audio: GameAudio | null }

export type CompanionArchetype = 'skirmisher' | 'ranger' | 'mystic' | 'guardian' | 'support'
const COMPANION_ELEMENTS: readonly CompanionElement[] = ['metal', 'wood', 'water', 'fire', 'earth']

export function companionArchetype(partner: Pick<PartnerDef, 'role' | 'attackStyle'>): CompanionArchetype {
  if (partner.role.includes('射')) return 'ranger'
  if (partner.role.includes('法')) return 'mystic'
  if (partner.role.includes('坦') || partner.attackStyle === 'guard') return 'guardian'
  if (partner.role.includes('辅') || partner.role.includes('医')) return 'support'
  return 'skirmisher'
}

export function companionElement(partner: Pick<PartnerDef, 'id' | 'element'>): CompanionElement {
  if (partner.element) return partner.element
  const family = partner.id.split('_', 1)[0]
  if (family === 'verdant' || family === 'shadow') return 'wood'
  if (family === 'tide' || family === 'frost') return 'water'
  if (family === 'ember' || family === 'storm') return 'fire'
  if (family === 'dune' || family === 'lunar') return 'earth'
  return 'metal'
}

export function companionElementLabel(element: CompanionElement): string {
  return ({ metal: '金', wood: '木', water: '水', fire: '火', earth: '土' } as const)[element]
}

interface Enemy extends MonsterDef {
  uid: number; x: number; y: number; maxHp: number; hitFlash: number; slow: number; stun: number; burn: number
  behavior: EnemyBehavior; elite: boolean; affixes: EliteAffixId[]; scaleMul: number; resilience: number; damageTakenMul: number
  shootCd: number; teleportCd: number; dashCd: number; motionPhase: number; projectileCount: number; projectileSpeed: number; projectileRadius: number
  projectileForm: 'orb' | 'sword_wave' | 'magic_wave'; projectilePierce: number
  stationaryProjectileCount: number; rageProjectileCount: number; rangedAnchorX: number; shootCadence: number; rageShootCadence: number
  radialBurstEvery: number; volleyIndex: number
  regen: number; revives: number; splits: number; cloneCd: number; phaseCycle: boolean; deflectChance: number; siegeMul: number
  healAura: number; guardAura: number; deathBurst: number; thornDamage: number; slowAura: number; rageThreshold: number
  rageSpeedMul: number; rageDamageMul: number; raging: boolean; clone: boolean; queryStamp: number
}
interface Bolt {
  x: number; y: number; vx: number; vy: number; baseVx: number; baseVy: number; r: number; dmg: number; pierce: number
  chain: number; splash: number; knockback: number; kind: BoltKind; form: number; age: number; phase: number; hitIds: Set<number>; queryStamp?: number
}
interface EnemyBolt {
  x: number; y: number; vx: number; vy: number; r: number; dmg: number; age: number; color: string; ownerUid: number
  form?: 'orb' | 'sword_wave' | 'magic_wave'; pierce?: number
}
interface UltimateSword {
  x: number; y: number; vx: number; vy: number; angle: number; age: number; delay: number; targetUid: number; dmg: number; color: string
  speed: number; size: number; pierce: number; splash: number; chain: number; freeze: number; burn: number
  visual: UltimateVisual; homing: boolean; fallbackX: number; fallbackY: number; hitIds: Set<number>
}
interface UltimateProfile {
  count: number; damageMul: number; speed: number; size: number; delayStep: number
  pierce: number; splash: number; chain: number; freeze: number; burn: number
  entry: 'surround' | 'rain' | 'sides' | 'left'; visual: UltimateVisual; homing: boolean
}
interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string }
interface Ring { x: number; y: number; r: number; max: number; life: number; color: string }
interface Trace { points: Array<{ x: number; y: number }>; life: number; max: number; width: number; color: string }
interface Callout { text: string; life: number; max: number; color: string }
interface Wingman { cd: number; guardCd: number; partner: PartnerDef }

const PAL = {
  floor1: 'rgb(17, 30, 29)', floor2: 'rgb(9, 19, 19)', lane: 'rgb(28, 45, 40)', edge: 'rgb(119, 99, 59)',
  grid: 'rgba(202, 178, 110, 0.09)', portal: 'rgb(177, 58, 47)',
  gold: 'rgb(222, 181, 91)', paper: 'rgb(247, 230, 183)', ink: 'rgb(13, 25, 24)', white: 'rgb(239, 230, 205)',
  jade: 'rgb(89, 188, 170)', wing: 'rgb(112, 194, 150)', danger: 'rgb(190, 72, 57)', hp: 'rgb(113, 181, 111)',
  rage: 'rgb(245, 45, 48)', rageCore: 'rgb(255, 173, 72)', hostileBolt: 'rgb(241, 89, 61)', elite: 'rgb(239, 198, 90)',
} as const
const MAX_WINGMEN = 8

const SHIELD = new Set(['iron_guard', 'stone_bruiser', 'shield_gnoll', 'mirror_knight', 'abyss_colossus'])
const ARCHER = new Set(['storm_scout', 'sun_archer', 'war_drummer'])
const ASSASSIN = new Set(['shadow_runner', 'blade_wisp', 'void_tick', 'plague_rat', 'moon_assassin', 'crystal_spider'])
const MYSTIC = new Set(['venom_crawler', 'frostling', 'scarlet_mage'])
const TELEPORTERS = new Set(['shadow_runner', 'blade_wisp', 'void_tick', 'moon_assassin', 'crystal_spider'])
const ERRATIC = new Set(['venom_crawler', 'frostling', 'plague_rat', 'thunder_bird', 'astral_dragon', 'moon_tyrant_dragon'])
const CREATURE_FORMS = new Set(['ember_sprite', 'shadow_rider', 'venom_scorpion', 'frost_spirit', 'stone_golem', 'blade_wraith', 'thunder_bird', 'void_beetle', 'plague_rat', 'lava_hound', 'crystal_spider', 'abyss_golem', 'storm_titan', 'astral_dragon', 'moon_tyrant_dragon', 'moon_beast'])
const DEMON_FORMS = new Set(['frost_demon_queen', 'venom_archdemon', 'iron_ogre', 'bone_lancer_demon', 'mirror_demon', 'moonshade_demon', 'scarlet_demon', 'sunfire_demon', 'war_drum_ogre'])
const ELITE_AFFIX_LABELS = new Map(ELITE_AFFIX_POOL.map((affix) => [affix.id, affix.label]))

export function isCreatureVisualForm(visualForm: string): boolean {
  return CREATURE_FORMS.has(visualForm)
}

export function isDemonVisualForm(visualForm: string): boolean {
  return DEMON_FORMS.has(visualForm)
}

export function enemyVisualCategory(visualForm: string, kind: EnemyKind): 'creature' | 'demon' | 'humanoid' {
  if (isCreatureVisualForm(visualForm)) return 'creature'
  if (isDemonVisualForm(visualForm) || kind === 'minion') return 'demon'
  return 'humanoid'
}

export function getEnemyFigureRole(id: string, kind: EnemyKind): EnemyFigureRole {
  if (kind === 'boss') return 'warlord'
  if (SHIELD.has(id)) return 'shieldbearer'
  if (ARCHER.has(id)) return 'archer'
  if (ASSASSIN.has(id)) return 'assassin'
  if (MYSTIC.has(id)) return 'mystic'
  return 'spearman'
}

export function enemySpriteFrameIndex(id: string, visualForm: string, kind: EnemyKind): number {
  if (kind === 'boss') {
    if (id === 'crimson_overlord' || visualForm === 'moon_beast') return 0
    if (id === 'storm_warlord' || visualForm === 'storm_titan') return 1
    if (id === 'venom_oracle' || visualForm === 'venom_archdemon') return 2
    if (id === 'frost_queen' || visualForm === 'frost_demon_queen') return 3
    if (id === 'astral_dragon' || visualForm === 'astral_dragon') return 4
    if (id === 'moon_tyrant' || visualForm === 'moon_tyrant_dragon') return 5
    return [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % MONSTER_SPRITE_FRAMES.length
  }
  if (visualForm.includes('spider') || visualForm.includes('scorpion') || visualForm.includes('beetle')) return 4
  if (visualForm.includes('ogre') || visualForm.includes('golem') || visualForm.includes('titan')) return 1
  const role = getEnemyFigureRole(id, kind)
  if (role === 'shieldbearer') return 1
  if (role === 'archer') return 2
  if (role === 'assassin' || role === 'mystic' || enemyVisualCategory(visualForm, kind) === 'creature') return 3
  return 0
}

export function bossFormName(id: string, visualForm: string): string {
  const generatedForms: Record<string, string> = {
    bronze_executioner: '铜面断狱相',
    verdant_root_king: '万根森王相',
    tide_naga_queen: '沧海蛇后相',
    magma_lion_lord: '熔鬃炎王相',
    pagoda_colossus: '镇岳浮屠相',
    lantern_bone_monk: '引魂灯骨相',
    jade_mantis_empress: '翠镰虫后相',
    crimson_cavalry_lord: '赤瞳铁骑相',
    thunder_kirin: '墨霆麒麟相',
    sunken_bell_revenant: '沉钟冥将相',
    golden_scorpion_sovereign: '金翼蝎皇相',
    eclipse_star_judge: '蚀曜星官相',
  }
  if (generatedForms[id]) return generatedForms[id]
  if (id === 'crimson_overlord' || visualForm === 'moon_beast') return '荒角凶兽'
  if (id === 'frost_queen' || visualForm === 'frost_demon_queen') return '霜冠魔后'
  if (id === 'storm_warlord' || visualForm === 'storm_titan') return '雷铠巨灵'
  if (id === 'venom_oracle' || visualForm === 'venom_archdemon') return '百目巫相'
  if (id === 'astral_dragon' || visualForm === 'astral_dragon') return '星骸魔龙'
  if (id === 'moon_tyrant' || visualForm === 'moon_tyrant_dragon') return '蚀月帝相'
  return '异相首领'
}

interface Point { x: number; y: number }
interface LaserSweep {
  origin: Point
  previousEnd: Point
  currentEnd: Point
  width: number
}

function pointInTriangle(point: Point, a: Point, b: Point, c: Point): boolean {
  const cross = (p1: Point, p2: Point, p3: Point) => (p2.x - p1.x) * (p3.y - p1.y) - (p2.y - p1.y) * (p3.x - p1.x)
  const ab = cross(a, b, point)
  const bc = cross(b, c, point)
  const ca = cross(c, a, point)
  return (ab >= 0 && bc >= 0 && ca >= 0) || (ab <= 0 && bc <= 0 && ca <= 0)
}

function segmentsIntersect(a: Point, b: Point, c: Point, d: Point): boolean {
  const orient = (p: Point, q: Point, r: Point) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)
  const onSegment = (p: Point, q: Point, r: Point) =>
    q.x >= Math.min(p.x, r.x) && q.x <= Math.max(p.x, r.x)
    && q.y >= Math.min(p.y, r.y) && q.y <= Math.max(p.y, r.y)
  const o1 = orient(a, b, c)
  const o2 = orient(a, b, d)
  const o3 = orient(c, d, a)
  const o4 = orient(c, d, b)
  if (o1 === 0 && onSegment(a, c, b)) return true
  if (o2 === 0 && onSegment(a, d, b)) return true
  if (o3 === 0 && onSegment(c, a, d)) return true
  if (o4 === 0 && onSegment(c, b, d)) return true
  return (o1 > 0 !== o2 > 0) && (o3 > 0 !== o4 > 0)
}

function distanceToSegmentSq(point: Point, start: Point, end: Point): number {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const t = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / (dx * dx + dy * dy || 1)))
  const offsetX = point.x - (start.x + t * dx)
  const offsetY = point.y - (start.y + t * dy)
  return offsetX * offsetX + offsetY * offsetY
}

export function sweptLaserIntersectsProjectile(previous: Point, current: Point, radius: number, sweep: LaserSweep): boolean {
  const edges: Array<[Point, Point]> = [
    [sweep.origin, sweep.previousEnd],
    [sweep.origin, sweep.currentEnd],
    [sweep.previousEnd, sweep.currentEnd],
  ]
  if (pointInTriangle(previous, sweep.origin, sweep.previousEnd, sweep.currentEnd)
    || pointInTriangle(current, sweep.origin, sweep.previousEnd, sweep.currentEnd)) return true
  if (edges.some(([start, end]) => segmentsIntersect(previous, current, start, end))) return true
  const hitRadiusSq = Math.pow(radius + sweep.width, 2)
  return edges.some(([start, end]) =>
    distanceToSegmentSq(previous, start, end) <= hitRadiusSq
    || distanceToSegmentSq(current, start, end) <= hitRadiusSq)
}

export class QueyueGame {
  private ctx: CanvasRenderingContext2D
  private battlefieldImage: HTMLImageElement | null = null
  private heroAtlasImage: HTMLImageElement | null = null
  private monsterAtlasImage: HTMLImageElement | null = null
  private bossAtlasImage: HTMLImageElement | null = null
  private spiritGuardiansAtlasImage: HTMLImageElement | null = null
  private raf = 0
  private started = false
  private destroyed = false
  private readyPresented = false
  private assetsPending = 0
  private config: GameConfig
  private hero: HeroDef
  private audio: GameAudio | null
  private stage: StageDef
  private minions = new Map<string, MonsterDef>()
  private bosses = new Map<string, MonsterDef>()
  private attackModes = new Map<number, GameConfig['attackModes'][number]>()
  private ultimateForms = new Map<number, GameConfig['ultimateForms'][number]>()
  private status: Status = 'playing'
  private stagePhase: StagePhase = 'break'
  private stageIndex = 0
  private stageTimer = 8
  private minionsLeft = 0
  private spawnTimer = 0
  private bossSpawned = false
  private bossWaveIndex = 0
  private bossWaveTimer = 0
  private previousLaserGuardEnd: Point | null = null
  private score = 0
  private kills = 0
  private crystalMax = 140
  private crystalHp = 140
  private playFrames = 0
  private tick = 0
  private enemyUid = 0
  private enemies: Enemy[] = []
  private bolts: Bolt[] = []
  private enemyBolts: EnemyBolt[] = []
  private ultimateSwords: UltimateSword[] = []
  private particles: Particle[] = []
  private rings: Ring[] = []
  private traces: Trace[] = []
  private callouts: Callout[] = []
  private wingmen: Wingman[] = []
  private lastHitSoundTick = -1
  private guardSourceTick = -1
  private guardSourceLength = -1
  private guardSourceEnemies: Enemy[] | null = null
  private guardSources: Enemy[] = []
  private enemyGrid = new Map<number, Enemy[]>()
  private enemyCandidates: Enemy[] = []
  private boltGrid = new Map<number, Bolt[]>()
  private boltCandidates: Bolt[] = []
  private spatialQueryStamp = 0
  private level = 1
  private xp = 0
  private nextXp = 95
  private upgradeCount = 0
  private choices: SkillDef[] = []
  private acquired = new Set<string>()
  private affinity = new Map<SkillTrack, number>()
  private attackFormLevels = new Map<number, number>()
  private ultimateFormLevels = new Map<number, number>()
  private attackRouteLocked = false
  private ultimateRouteLocked = false
  private spiritLevel = 0
  private preferredCompanionElement: CompanionElement | null = null
  private firing = false
  private heroAttackFrames = 0
  private heroAttackAngle = 0
  private aimX = WIDTH * 0.66
  private aimY = HEIGHT / 2
  private fireTimer = 0
  private autoTimer = 0
  private ultTimer = 0
  private barrierUnlocked = false
  private barrierHp = 0
  private barrierMax = 0
  private barrierTimer = 0
  private barrierDuration = 900
  private barrierCooldown = 0
  private barrierCooldownBase = 540
  private barrierThorns = 4
  private barrierRegen = 0
  private barrierSlow = 0
  private lastKillFrame = -999
  private streak = 0
  private stats = this.makeStats()

  constructor(private canvas: HTMLCanvasElement, private cb: GameCallbacks, options: GameOptions) {
    this.config = options.config
    this.hero = options.hero
    this.audio = options.audio
    this.stage = this.config.stages[0]
    for (const monster of this.config.monsters) (monster.kind === 'boss' ? this.bosses : this.minions).set(monster.id, monster)
    for (const mode of this.config.attackModes) this.attackModes.set(mode.id, mode)
    for (const form of this.config.ultimateForms) this.ultimateForms.set(form.id, form)
    canvas.width = WIDTH
    canvas.height = HEIGHT
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('2D canvas context unavailable')
    this.ctx = ctx
    this.battlefieldImage = this.loadImage(battlefieldArtUrl)
    this.heroAtlasImage = this.loadImage(heroAtlasUrl)
    this.monsterAtlasImage = this.loadImage(monsterAtlasUrl)
    this.bossAtlasImage = this.loadImage(bossAtlasUrl)
    this.spiritGuardiansAtlasImage = this.loadImage(spiritGuardiansAtlasUrl)
    this.resetStats()
    canvas.addEventListener('pointerdown', this.onDown)
    canvas.addEventListener('pointermove', this.onMove)
    window.addEventListener('pointerup', this.onUp)
    window.addEventListener('keydown', this.onKey)
    canvas.addEventListener('contextmenu', this.onContext)
  }

  start(): void {
    if (this.started || this.destroyed) return
    this.started = true
    const loop = () => {
      if (this.destroyed) return
      if (this.assetsPending === 0 && (typeof document === 'undefined' || !document.hidden)) {
        this.update()
        if (this.status !== 'paused') this.render()
      }
      this.raf = requestAnimationFrame(loop)
    }
    this.raf = requestAnimationFrame(loop)
    this.emit()
    this.presentReady()
  }
  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    cancelAnimationFrame(this.raf)
    this.audio?.setPaused(false)
    this.canvas.removeEventListener('pointerdown', this.onDown)
    this.canvas.removeEventListener('pointermove', this.onMove)
    window.removeEventListener('pointerup', this.onUp)
    window.removeEventListener('keydown', this.onKey)
    this.canvas.removeEventListener('contextmenu', this.onContext)
  }
  private loadImage(url: string): HTMLImageElement | null {
    if (typeof Image === 'undefined') return null
    this.assetsPending++
    const image = new Image()
    image.decoding = 'async'
    const settle = () => {
      image.onload = null
      image.onerror = null
      this.assetsPending = Math.max(0, this.assetsPending - 1)
      this.presentReady()
    }
    image.onload = settle
    image.onerror = settle
    image.src = url
    return image
  }
  private presentReady(): void {
    if (!this.started || this.destroyed || this.readyPresented || this.assetsPending > 0) return
    this.render()
    this.readyPresented = true
    this.cb.onReady?.(this.snapshot())
  }
  restart(): void {
    this.audio?.setPaused(false)
    this.status = 'playing'; this.stagePhase = 'break'; this.stageIndex = 0; this.stage = this.config.stages[0]; this.stageTimer = 8
    this.minionsLeft = 0; this.spawnTimer = 0; this.bossSpawned = false; this.bossWaveIndex = 0; this.bossWaveTimer = 0
    this.score = 0; this.kills = 0; this.playFrames = 0; this.tick = 0
    this.enemies = []; this.bolts = []; this.enemyBolts = []; this.ultimateSwords = []; this.particles = []; this.rings = []; this.traces = []; this.callouts = []; this.wingmen = []
    this.lastHitSoundTick = -1; this.guardSourceTick = -1; this.guardSourceLength = -1; this.guardSourceEnemies = null; this.guardSources = []
    this.enemyGrid.clear(); this.enemyCandidates.length = 0; this.boltGrid.clear(); this.boltCandidates.length = 0; this.spatialQueryStamp = 0
    this.level = 1; this.xp = 0; this.upgradeCount = 0; this.choices = []; this.acquired.clear(); this.affinity.clear()
    this.attackRouteLocked = false; this.ultimateRouteLocked = false; this.preferredCompanionElement = null
    this.firing = false; this.heroAttackFrames = 0; this.heroAttackAngle = 0; this.fireTimer = 0; this.autoTimer = 0; this.ultTimer = 0; this.resetStats(); this.emit()
  }
  snapshot(): GameSnapshot {
    const bosses = this.enemies.filter((enemy) => enemy.kind === 'boss' && enemy.hp > 0)
    const leadBoss = bosses.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]
    const bossHp = bosses.reduce((total, enemy) => total + Math.max(0, enemy.hp), 0)
    const bossMaxHp = bosses.reduce((total, enemy) => total + enemy.maxHp, 0)
    const multiBoss = bosses.length > 1
    const attackMode = this.attackModes.get(this.stats.attackForm)
    const ultimateForm = this.ultimateForms.get(this.stats.ultForm)
    const attackLevel = this.attackFormLevels.get(this.stats.attackForm) ?? 1
    const ultimateLevel = this.ultimateFormLevels.get(this.stats.ultForm) ?? 1
    const attackFormName = this.stats.attackForm === 2 ? '裂空剑罡' : attackMode?.name ?? `形态 ${this.stats.attackForm}`
    const ultimateFormName = ultimateForm?.shortName ?? ultimateForm?.name ?? `剑阵 ${this.stats.ultForm}`
    const petDamage = this.spiritDamageRange()
    const ultimateProfile = this.ultimateProfile(this.stats.ultForm, ultimateLevel)
    return {
      wave: this.stage.id, stage: this.stage.id, stageName: this.stage.name, stagePhase: this.phaseText(), level: this.level,
      xp: Math.floor(this.xp), nextXp: this.nextXp, choices: this.choices.map((skill) => this.choiceView(skill)),
      score: this.score, kills: this.kills, crystalHp: Math.max(0, Math.ceil(this.crystalHp)), crystalMax: this.crystalMax,
      ultFrac: Math.min(1, 1 - this.ultTimer / this.ultCd()), status: this.status, seconds: Math.floor(this.playFrames / 60),
      barrierHp: Math.max(0, Math.ceil(this.barrierHp)), barrierMax: Math.max(0, Math.ceil(this.barrierMax)),
      barrierActive: this.barrierHp > 0, wingmen: this.wingmen.length, spiritLevel: this.spiritLevel,
      partnerNames: this.wingmen.map((wing) => wing.partner.name), partnerElements: this.wingmen.map((wing) => companionElement(wing.partner)), bossAlive: bosses.length,
      bossRaging: bosses.some((enemy) => enemy.raging), bossId: leadBoss?.id ?? '',
      bossName: multiBoss ? `五首领同阵 · ${bosses.length}存活` : leadBoss?.name ?? '',
      bossGlyph: multiBoss ? '阵' : leadBoss?.glyph ?? '', bossAccent: leadBoss?.accent ?? PAL.gold,
      bossFormName: multiBoss && leadBoss ? `当前受创 · ${leadBoss.name}` : leadBoss ? bossFormName(leadBoss.id, leadBoss.visualForm) : '',
      bossHpFrac: bossMaxHp > 0 ? Math.max(0, bossHp / bossMaxHp) : 0,
      eliteAlive: this.enemies.filter((enemy) => enemy.elite && enemy.hp > 0).length,
      attackFormName, attackFormLevel: attackLevel, attackFormNext: this.attackUpgradeText(this.stats.attackForm, attackLevel + 1),
      ultimateFormName, ultimateFormLevel: ultimateLevel,
      ultimateFormNext: this.ultimateUpgradeText(this.stats.ultForm, ultimateLevel + 1), nextMilestoneIn: 3 - this.level % 3 || 3,
      projectileType: attackFormName, projectileDamage: this.combatValue(this.projectileDamage()), projectileLevel: attackLevel,
      petType: this.wingmen.length ? this.wingmen.map((wing) => wing.partner.name).join('、') : '尚未契约',
      petDamageMin: this.combatValue(petDamage.min), petDamageMax: this.combatValue(petDamage.max), petLevel: this.spiritLevel,
      ultimateType: ultimateFormName, ultimateDamage: this.combatValue(this.ultimateTotalDamage(ultimateProfile, this.enemies.filter((enemy) => enemy.hp > 0).length)),
      ultimateLevel,
      attackPower: this.combatValue(this.stats.boltDamage * this.levelDamageMultiplier()),
      attacksPerSecond: Math.round(6000 / this.fireCd()) / 100,
      pierceCount: this.effectivePierceCount(), pierceKind: this.stats.attackForm === 8 ? '传导' : '穿透',
      critChancePercent: this.combatValue(this.stats.critChance * 100),
      critDamagePercent: this.combatValue(this.stats.critDamage * 100),
    }
  }
  castUltimate(): void { this.castUlt() }
  pause(): void {
    if (this.status !== 'playing') return
    this.status = 'paused'; this.firing = false; this.audio?.setPaused(true); this.emit()
  }
  resume(): void {
    if (this.status !== 'paused') return
    this.status = 'playing'; this.audio?.setPaused(false); this.emit()
  }
  togglePause(): void {
    if (this.status === 'paused') this.resume()
    else this.pause()
  }
  selectSkill(skillId: string): void {
    if (this.status !== 'choosing') return
    const skill = this.choices.find((choice) => choice.id === skillId)
    if (!skill) return
    this.acquired.add(skill.id)
    this.affinity.set(skill.track, (this.affinity.get(skill.track) ?? 0) + 1)
    if (skill.effects.some((effect) => effect.key === 'addWingman') || this.hasSpiritUpgrade(skill)) this.advanceSpiritTrack(skill)
    const elementEffect = skill.effects.find((effect) => effect.key === 'wingmanElement')
    if (elementEffect) this.applyEffect(elementEffect.key, elementEffect.value)
    for (const effect of skill.effects) if (effect !== elementEffect) this.applyEffect(effect.key, effect.value)
    if (skill.effects.some((effect) => effect.key === 'attackForm')) this.attackRouteLocked = true
    if (skill.effects.some((effect) => effect.key === 'ultForm')) this.ultimateRouteLocked = true
    this.pushCallout(this.choiceView(skill).name, PAL.gold)
    this.choices = []; this.status = 'playing'
    if (this.xp >= this.nextXp) this.levelUp()
    this.emit()
  }

  private makeStats() {
    return { attackForm: 0, ultForm: 0, boltDamage: 4, fireCdMul: 1, boltPierce: 1, multishot: 1, boltSpeedMul: 1, projectileScale: 1,
      splash: 0, chain: 0, burn: 0, autoDamage: 2, autoCdMul: 1, autoRange: 560, critChance: 0, critDamage: 1.75,
      ultDamage: 18, ultRadius: 215, ultCdMul: 1, ultKnockback: 34, ultFreeze: 0, ultExecute: 0,
      wingmanDamage: 3, wingmanCdMul: 1, wingmanRange: 520, wingmanPierce: 0, wingmanSplash: 0,
      slowChance: 0, slowPower: 0.25, stunChance: 0, knockback: 0, damageReduction: 0, repairOnKill: 0,
      xpGain: 1, scoreGain: 1, choiceLuck: 0, nextXpMul: 1, bossDamage: 1, bossArmorBreak: 0, execute: 0,
      levelDamageGrowth: 0, levelUltimateGrowth: 0, levelPetGrowth: 0,
      lateGrowthStart: 12, lateLevelDamageGrowth: 0, lateLevelUltimateGrowth: 0, lateLevelPetGrowth: 0,
      stageClearRepair: 0, lateStageClearRepair: 0 }
  }
  private resetStats(): void {
    this.stats = this.makeStats()
    for (const [key, value] of Object.entries(this.hero.baseStats)) if (key in this.stats && Number.isFinite(value)) (this.stats as any)[key] = value
    this.crystalMax = 140 + Number(this.hero.baseStats.crystalBonus ?? 0)
    this.crystalHp = this.crystalMax
    this.attackFormLevels.clear(); this.ultimateFormLevels.clear()
    this.attackFormLevels.set(this.stats.attackForm, 1); this.ultimateFormLevels.set(this.stats.ultForm, 1)
    this.attackRouteLocked = false; this.ultimateRouteLocked = false
    this.spiritLevel = 0; this.preferredCompanionElement = null
    this.nextXp = this.xpRequirement(this.level)
    this.barrierUnlocked = false; this.barrierHp = 0; this.barrierMax = 0; this.barrierTimer = 0; this.barrierDuration = 900
    this.barrierCooldown = 0; this.barrierCooldownBase = 540; this.barrierThorns = 4; this.barrierRegen = 0; this.barrierSlow = 0
  }
  private phaseText(): string {
    if (this.status === 'paused') return '暂停'; if (this.status === 'choosing') return '升级'; if (this.status === 'victory') return '通关'
    if (this.stagePhase === 'break') return '准备'; if (this.stagePhase === 'minions') return '敌群'
    if (this.stagePhase === 'boss') return this.stage.final ? '最终战' : '首领'
    return '最终战'
  }
  private emit(): void { this.cb.onState(this.snapshot()) }
  private fireCd(): number { return Math.max(3, Math.round(22 * this.stats.fireCdMul)) }
  private ultCd(): number { return Math.max(278, Math.round(480 * this.stats.ultCdMul)) }

  private onDown = (event: PointerEvent): void => {
    if (this.status !== 'playing') return
    const p = this.worldPoint(event); this.aimX = p.x; this.aimY = p.y
    if (event.button === 2) { this.castUlt(); return }
    this.firing = true; this.canvas.setPointerCapture?.(event.pointerId)
  }
  private onMove = (event: PointerEvent): void => { const p = this.worldPoint(event); this.aimX = p.x; this.aimY = p.y }
  private onUp = (): void => { this.firing = false }
  private onContext = (event: Event): void => event.preventDefault()
  private onKey = (event: KeyboardEvent): void => {
    if ((this.status === 'playing' || this.status === 'paused') && (event.code === 'Escape' || event.code === 'KeyP')) {
      event.preventDefault(); this.togglePause(); return
    }
    if (this.status === 'playing' && (event.code === 'Space' || event.code === 'KeyR')) { event.preventDefault(); this.castUlt() }
  }
  private worldPoint(event: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect()
    return { x: ((event.clientX - rect.left) / rect.width) * WIDTH, y: ((event.clientY - rect.top) / rect.height) * HEIGHT }
  }

  private startStage(index: number): void {
    this.stageIndex = index; this.stage = this.config.stages[index]; this.stagePhase = 'minions'
    this.minionsLeft = this.stage.minionCount; this.spawnTimer = 20; this.bossSpawned = false
    this.bossWaveIndex = 0; this.bossWaveTimer = 0
    this.pushCallout(this.stage.final ? '终局魔潮' : `第 ${this.stage.id} 关`, this.stage.final ? PAL.gold : PAL.danger)
    this.emit()
  }
  private updateStage(): void {
    if (this.stagePhase === 'break') { if (--this.stageTimer <= 0) this.startStage(this.stageIndex); return }
    if (this.minionsLeft > 0) {
      if (--this.spawnTimer <= 0) {
        const burst = this.stageSpawnBurst()
        for (let i = 0; i < burst && this.minionsLeft > 0; i++) { this.spawnMinion(); this.minionsLeft-- }
        this.spawnTimer = Math.max(9, this.stage.spawnEvery - Math.floor(this.level / 7))
      }
    }
    if (this.stagePhase === 'minions' && this.minionsLeft <= 0 && this.enemies.length === 0) {
      this.stagePhase = 'boss'; this.spawnBosses(); this.emit()
    }
    if (this.stagePhase === 'boss' && this.bossSpawned && this.enemies.length === 0) {
      const waveCount = this.stage.bossWaves?.length || 1
      if (this.bossWaveIndex >= waveCount) this.clearStage()
      else {
        this.bossSpawned = false; this.bossWaveTimer = 72; this.enemyBolts = []
        this.pushCallout(`下一阵 · ${this.bossWaveIndex + 1}/${waveCount}`, PAL.paper)
      }
    } else if (this.stagePhase === 'boss' && !this.bossSpawned && this.bossWaveTimer > 0 && --this.bossWaveTimer <= 0) {
      this.spawnBosses()
    }
  }
  private stageSpawnBurst(): number {
    return this.stage.final ? 2 : 1
  }
  private spawnMinion(): void {
    const ids = this.stage.minionIds; const id = ids[(this.tick + this.minionsLeft * 7 + this.kills * 3) % ids.length]
    const template = this.minions.get(id) ?? this.config.monsters.find((monster) => monster.kind === 'minion')
    if (template) this.enemies.push(this.makeEnemy(template))
  }
  private spawnBosses(): void {
    this.bossSpawned = true; this.audio?.play('boss_spawn')
    const wave: BossWaveDef = this.stage.bossWaves?.[this.bossWaveIndex] ?? { bossIds: this.stage.bossIds }
    const templates = wave.bossIds.map((id) => this.bosses.get(id)).filter(Boolean) as MonsterDef[]
    this.bossWaveIndex++
    templates.forEach((template, index) => {
      const y = templates.length === 1 ? 360 : LANE_TOP + 66 + index * ((LANE_BOTTOM - LANE_TOP - 132) / Math.max(1, templates.length - 1))
      this.enemies.push(this.makeEnemy(template, y, undefined, wave))
    })
    this.pushCallout(wave.label ?? (templates.length > 2 ? `${templates.length}首领共阵` : templates.length > 1 ? '双首领压阵' : templates[0]?.name ?? '首领'), PAL.gold)
  }
  private baseBehavior(template: MonsterDef): EnemyBehavior {
    if (template.behavior) return template.behavior
    if (template.kind === 'boss') {
      if (template.id.includes('queen')) return 'teleport'
      if (template.id.includes('oracle')) return 'ranged'
      if (template.visualForm.includes('dragon')) return 'erratic'
      return 'march'
    }
    if (ARCHER.has(template.id)) return 'ranged'
    if (TELEPORTERS.has(template.id)) return 'teleport'
    if (ERRATIC.has(template.id) || MYSTIC.has(template.id)) return 'erratic'
    return 'march'
  }
  private rollEliteAffixes(): EliteAffixId[] {
    const chance = Math.min(.38, .12 + this.stage.id * .035)
    if (Math.random() >= chance) return []
    const count = Math.random() < .12 + this.stage.id * .025 ? 3 : Math.random() < .46 ? 2 : 1
    const pool = [...ELITE_AFFIX_POOL]
    const picked: EliteAffixId[] = []
    while (picked.length < count && pool.length) {
      const index = Math.floor(Math.random() * pool.length)
      const [affix] = pool.splice(index, 1)
      if ((affix.id === 'tiny' && picked.includes('giant')) || (affix.id === 'giant' && picked.includes('tiny'))) continue
      picked.push(affix.id)
    }
    return picked
  }
  private makeEnemy(template: MonsterDef, fixedY?: number, forcedAffixes?: EliteAffixId[], bossWave?: BossWaveDef): Enemy {
    const bossHpScale = template.kind === 'boss' ? Math.max(.1, bossWave?.hpScale ?? 1) : 1
    const bossDamageScale = template.kind === 'boss' ? Math.max(.1, bossWave?.damageScale ?? 1) : 1
    const bossSizeScale = template.kind === 'boss' ? Math.max(.5, bossWave?.sizeScale ?? 1) : 1
    const scale = template.kind === 'boss' ? this.stage.hpScale * bossHpScale : this.stage.hpScale
    const hp = Math.ceil(template.hp * scale + this.stage.id * 2 - 1e-9)
    const stageDamageScale = Math.max(0, this.stage.damageScale ?? 1)
    const affixes = template.kind === 'boss' ? [] : forcedAffixes ?? this.rollEliteAffixes()
    const behavior = this.baseBehavior(template)
    const enemy: Enemy = { ...template, uid: ++this.enemyUid, x: WIDTH + (template.kind === 'boss' ? 80 : 42),
      y: fixedY ?? LANE_TOP + 32 + ((this.tick * 53 + this.enemies.length * 97) % (LANE_BOTTOM - LANE_TOP - 64)),
      hp, maxHp: hp, r: template.r * bossSizeScale, speed: template.speed * this.stage.speedScale,
      dmg: template.dmg * stageDamageScale * bossDamageScale, hitFlash: 0, slow: 0, stun: 0, burn: 0,
      behavior, elite: affixes.length > 0, affixes, scaleMul: 1, resilience: template.kind === 'boss' ? .9 : 0,
      damageTakenMul: 1, shootCd: 42 + this.enemyUid % 38, teleportCd: 110 + this.enemyUid % 90, dashCd: behavior === 'charge' ? 54 : 0,
      motionPhase: (this.enemyUid * 1.618) % (Math.PI * 2), projectileCount: Math.max(1, template.projectileCount ?? 1),
      stationaryProjectileCount: Math.max(1, template.stationaryProjectileCount ?? template.projectileCount ?? 1),
      rageProjectileCount: Math.max(1, template.rageProjectileCount ?? template.stationaryProjectileCount ?? template.projectileCount ?? 1),
      projectileSpeed: Math.max(1, template.projectileSpeed ?? 5.4), projectileRadius: Math.max(2, template.projectileRadius ?? 5),
      projectileForm: template.projectileForm ?? 'orb', projectilePierce: Math.max(0, Math.floor(template.projectilePierce ?? 0)),
      rangedAnchorX: Math.max(300, Math.min(1000, template.rangedAnchorX ?? 760)),
      shootCadence: Math.max(0, template.shootCadence ?? 0), rageShootCadence: Math.max(0, template.rageShootCadence ?? 0),
      radialBurstEvery: Math.max(0, Math.floor(template.radialBurstEvery ?? 0)), volleyIndex: 0,
      regen: 0, revives: 0, splits: 0, cloneCd: 0, phaseCycle: false, deflectChance: 0, siegeMul: 1,
      healAura: 0, guardAura: 0, deathBurst: 0, thornDamage: 0, slowAura: 0, rageThreshold: template.kind === 'boss' ? .3 : 0,
      rageSpeedMul: template.kind === 'boss' ? 1.62 : 1.45, rageDamageMul: template.kind === 'boss' ? 1.45 : 1.25, raging: false, clone: false, queryStamp: 0 }
    for (const affix of affixes) this.applyEnemyAffix(enemy, affix)
    enemy.maxHp = Math.max(1, Math.ceil(enemy.maxHp)); enemy.hp = enemy.maxHp
    return enemy
  }
  private applyEnemyAffix(enemy: Enemy, affix: EliteAffixId): void {
    switch (affix) {
      case 'unshakable': enemy.resilience = Math.max(enemy.resilience, .8); break
      case 'swift': enemy.speed *= 1.55; break
      case 'vital': enemy.maxHp *= 2.2; break
      case 'mirror': enemy.splits += 2; break
      case 'tiny': enemy.scaleMul *= .52; enemy.r *= .56; enemy.speed *= 1.32; break
      case 'giant': enemy.scaleMul *= 1.2; enemy.r *= 1.58; enemy.maxHp *= 1.7; enemy.dmg *= 1.35; break
      case 'iron': enemy.armor += 6; break
      case 'berserk': enemy.rageThreshold = Math.max(enemy.rageThreshold, .65); enemy.rageSpeedMul = 1.8; break
      case 'blinker': enemy.behavior = 'teleport'; enemy.teleportCd = 56; break
      case 'serpentine': enemy.behavior = 'erratic'; enemy.speed *= 1.12; break
      case 'artillery': enemy.behavior = 'ranged'; enemy.projectileSpeed += 1.4; break
      case 'volley': enemy.behavior = 'ranged'; enemy.projectileCount += 2; break
      case 'siege': enemy.siegeMul = 2; break
      case 'frostcore': enemy.armor += 2; enemy.resilience = Math.max(enemy.resilience, .62); break
      case 'regenerator': enemy.regen += Math.max(.035, enemy.maxHp * .00075); enemy.revives += 1; break
      case 'phase': enemy.phaseCycle = true; break
      case 'reflector': enemy.deflectChance += .18; break
      case 'magnetic': enemy.deflectChance += .3; break
      case 'overload': enemy.rageThreshold = Math.max(enemy.rageThreshold, .55); enemy.rageSpeedMul = 2.05; break
      case 'legion': enemy.cloneCd = 250; break
      case 'healer': enemy.healAura += .75; break
      case 'guardian': enemy.guardAura += 3.5; break
      case 'bombardier': enemy.deathBurst += 18; break
      case 'splitter': enemy.splits += 3; break
      case 'thorned': enemy.thornDamage += 4; break
      case 'juggernaut': enemy.speed *= .72; enemy.maxHp *= 1.55; enemy.resilience = Math.max(enemy.resilience, .66); break
      case 'stormwalker': enemy.behavior = 'erratic'; enemy.speed *= 1.36; break
      case 'timewarper': enemy.slowAura = Math.max(enemy.slowAura, .1); break
      case 'executioner': enemy.dmg *= 1.72; break
      case 'shell': enemy.damageTakenMul *= .68; break
      case 'evasive': enemy.behavior = 'teleport'; enemy.deflectChance += .2; break
      case 'charger': enemy.dashCd = 42; enemy.speed *= 1.18; break
      case 'sniper': enemy.behavior = 'ranged'; enemy.projectileSpeed += 3.4; enemy.dmg *= 1.45; break
      case 'multiplier': enemy.cloneCd = 145; enemy.splits += 1; break
      case 'crowned': enemy.maxHp *= 1.45; enemy.armor += 4; enemy.dmg *= 1.3; break
      case 'scorching': enemy.behavior = 'ranged'; enemy.projectileRadius += 3; enemy.dmg *= 1.22; break
    }
  }
  private clearStage(): void {
    this.clearCombatProjectiles()
    this.score += Math.round(this.stage.id * 600 * this.stats.scoreGain); this.gainXp(64 + this.stage.id * 18)
    const lateRepair = this.level >= Math.max(2, this.stats.lateGrowthStart) ? this.stats.lateStageClearRepair : 0
    const repair = this.crystalMax * Math.max(0, this.stats.stageClearRepair + lateRepair)
    this.crystalHp = Math.min(this.crystalMax, this.crystalHp + repair)
    const next = this.stageIndex + 1
    if (next >= this.config.stages.length) { this.win(); return }
    this.stageIndex = next; this.stage = this.config.stages[next]; this.stagePhase = 'break'; this.stageTimer = 150; this.emit()
  }
  private clearCombatProjectiles(): void {
    this.bolts = []
    this.enemyBolts = []
    this.ultimateSwords = []
    this.previousLaserGuardEnd = null
    this.boltGrid.clear()
    this.boltCandidates.length = 0
  }

  private gainXp(amount: number): void { this.xp += amount * this.stats.xpGain; if (this.status === 'playing' && this.xp >= this.nextXp) this.levelUp() }
  private levelUp(): void {
    this.xp -= this.nextXp; this.level++; this.upgradeCount++; this.nextXp = this.xpRequirement(this.level)
    this.choices = this.rollChoices(); this.status = 'choosing'; this.firing = false; this.audio?.play('level_up'); this.emit()
  }
  private xpRequirement(level: number): number {
    return Math.max(95, Math.round((68 + level * 24 + level * level * 3) * this.stats.nextXpMul))
  }
  private rollChoices(): SkillDef[] {
    if (this.level > 1 && this.level % 3 === 0) {
      const choices = [this.pickMilestoneChoice('projectile'), this.pickMilestoneChoice('ultimate'), this.pickMilestoneChoice('wingman')]
      const bonusPool = this.config.skills.filter((skill) => this.canOfferSkill(skill, false) && !choices.some((choice) => choice.id === skill.id))
      if (bonusPool.length) choices.push(this.pickWeighted(bonusPool))
      return choices
    }
    const candidates = this.config.skills.filter((skill) => this.canOfferSkill(skill, false))
    let pool = candidates.filter((skill) => !this.acquired.has(skill.id))
    if (pool.length < 4) {
      for (const skill of candidates) this.acquired.delete(skill.id)
      pool = candidates.slice()
    }
    const result: SkillDef[] = []
    while (result.length < 4 && pool.length) { const picked = this.pickWeighted(pool); result.push(picked); pool = pool.filter((skill) => skill.id !== picked.id) }
    return result
  }
  private canOfferSkill(skill: SkillDef, milestone: boolean): boolean {
    const keys = new Set(skill.effects.map((effect) => effect.key))
    if (!milestone && (keys.has('attackForm') || keys.has('ultForm'))) return false
    const attackForm = skill.effects.find((effect) => effect.key === 'attackForm')
    if (attackForm && this.attackRouteLocked && attackForm.value !== this.stats.attackForm) return false
    const ultimateForm = skill.effects.find((effect) => effect.key === 'ultForm')
    if (ultimateForm && this.ultimateRouteLocked && ultimateForm.value !== this.stats.ultForm) return false
    const petUpgradeKeys: SkillEffectKey[] = ['wingmanDamage', 'wingmanRate', 'wingmanRange', 'wingmanPierce', 'wingmanSplash']
    const addsPet = keys.has('addWingman')
    const upgradesPet = petUpgradeKeys.some((key) => keys.has(key))
    if (this.wingmen.length === 0 && upgradesPet && !addsPet) return false
    if (this.wingmen.length >= MAX_WINGMEN && addsPet) return false
    return true
  }
  private pickMilestoneChoice(track: 'projectile' | 'ultimate' | 'wingman'): SkillDef {
    const trackPool = this.config.skills.filter((skill) => skill.track === track && this.canOfferSkill(skill, true))
    if (track === 'wingman') {
      return this.pickWeighted(trackPool)
    }
    const key: SkillEffectKey = track === 'projectile' ? 'attackForm' : 'ultForm'
    const current = track === 'projectile' ? this.stats.attackForm : this.stats.ultForm
    const forms = trackPool.filter((skill) => skill.effects.some((effect) => effect.key === key))
    const currentChoices = forms.filter((skill) => skill.effects.some((effect) => effect.key === key && effect.value === current))
    const alternatives = forms.filter((skill) => skill.effects.some((effect) => effect.key === key && effect.value !== current))
    const locked = track === 'projectile' ? this.attackRouteLocked : this.ultimateRouteLocked
    const preferred = locked ? currentChoices : alternatives.length ? alternatives : currentChoices
    return this.pickWeighted(preferred.length ? preferred : forms.length ? forms : trackPool)
  }
  private pickWeighted(pool: SkillDef[]): SkillDef {
    const fallback = pool[0] ?? this.config.skills[0]
    const weighted = pool.map((skill) => ({ skill, weight: 1 + Math.min(4, (this.affinity.get(skill.track) ?? 0) * 2) * (1 + this.stats.choiceLuck * 0.12) }))
    let roll = Math.random() * weighted.reduce((sum, item) => sum + item.weight, 0)
    for (const item of weighted) { roll -= item.weight; if (roll <= 0) return item.skill }
    return fallback
  }

  private applyEffect(key: SkillEffectKey, value: number): void {
    switch (key) {
      case 'attackForm': this.equipAttackForm(Math.max(0, Math.min(9, value))); break
      case 'ultForm': this.equipUltimateForm(Math.max(0, Math.min(9, value))); break
      case 'boltDamage': this.stats.boltDamage = Math.max(1, this.stats.boltDamage + value); break
      case 'fireRate': this.stats.fireCdMul = Math.max(0.28, this.stats.fireCdMul * (1 - value)); break
      case 'boltPierce': this.stats.boltPierce += value; break
      case 'multishot': this.stats.multishot = Math.min(7, Math.max(1, this.stats.multishot + value)); break
      case 'boltSpeed': this.stats.boltSpeedMul += value; break
      case 'projectileSize': this.stats.projectileScale = Math.min(1.8, this.stats.projectileScale + value); break
      case 'splash': this.stats.splash += value; break
      case 'chain': this.stats.chain += value; break
      case 'burn': this.stats.burn += value; break
      case 'autoDamage': this.stats.autoDamage += value; break
      case 'autoRate': this.stats.autoCdMul = Math.max(0.34, this.stats.autoCdMul * (1 - value)); break
      case 'critChance': this.stats.critChance = Math.min(0.75, this.stats.critChance + value); break
      case 'critDamage': this.stats.critDamage += value; break
      case 'ultDamage': this.stats.ultDamage += value; break
      case 'ultRadius': this.stats.ultRadius += value; break
      case 'ultCooldown': this.stats.ultCdMul = Math.max(0.58, this.stats.ultCdMul * (1 - value)); break
      case 'ultKnockback': this.stats.ultKnockback += value; break
      case 'ultFreeze': this.stats.ultFreeze = Math.max(this.stats.ultFreeze, value); break
      case 'ultExecute': this.stats.ultExecute += value; break
      case 'unlockBarrier': this.unlockBarrier(); break
      case 'barrierMax': this.barrierMax = Math.max(this.barrierUnlocked ? 35 : 0, this.barrierMax + value); if (this.barrierUnlocked) this.barrierHp = Math.min(this.barrierMax, this.barrierHp + Math.max(0, value)); break
      case 'barrierRegen': this.barrierRegen += value; break
      case 'barrierThorns': this.barrierThorns += value; break
      case 'barrierDuration': this.barrierDuration += value; this.barrierTimer += Math.max(0, value); break
      case 'barrierCooldown': this.barrierCooldownBase = Math.max(160, Math.round(this.barrierCooldownBase * (1 - value))); break
      case 'barrierSlow': this.barrierSlow += value; break
      case 'addWingman': this.addWingmen(value); break
      case 'wingmanDamage': this.stats.wingmanDamage += value; break
      case 'wingmanRate': this.stats.wingmanCdMul = Math.max(0.35, this.stats.wingmanCdMul * (1 - value)); break
      case 'wingmanRange': this.stats.wingmanRange += value; this.stats.autoRange += value * 0.4; break
      case 'wingmanPierce': this.stats.wingmanPierce += value; break
      case 'wingmanSplash': this.stats.wingmanSplash += value; break
      case 'wingmanElement': this.preferredCompanionElement = COMPANION_ELEMENTS[Math.max(0, Math.min(4, Math.round(value)))]; break
      case 'slowChance': this.stats.slowChance = Math.min(0.65, this.stats.slowChance + value); break
      case 'slowPower': this.stats.slowPower = Math.min(0.7, this.stats.slowPower + value); break
      case 'stunChance': this.stats.stunChance = Math.min(0.45, this.stats.stunChance + value); break
      case 'knockback': this.stats.knockback += value; break
      case 'crystalMax': this.crystalMax += value; this.crystalHp = Math.min(this.crystalMax, this.crystalHp + value); break
      case 'repair': this.crystalHp = Math.min(this.crystalMax, this.crystalHp + value); break
      case 'repairOnKill': this.stats.repairOnKill += value; break
      case 'damageReduction': this.stats.damageReduction = Math.max(0, Math.min(0.55, this.stats.damageReduction + value)); break
      case 'xpGain': this.stats.xpGain += value; break
      case 'scoreGain': this.stats.scoreGain += value; break
      case 'choiceLuck': this.stats.choiceLuck += value; break
      case 'levelPace': this.stats.nextXpMul = Math.max(0.55, this.stats.nextXpMul * (1 - value)); break
      case 'bossDamage': this.stats.bossDamage += value; break
      case 'bossArmorBreak': this.stats.bossArmorBreak += value; break
      case 'execute': this.stats.execute += value; break
    }
  }
  private equipAttackForm(form: number): void {
    if (this.attackRouteLocked && form !== this.stats.attackForm) return
    const sourceForm = this.stats.attackForm
    const sourceLevel = this.attackFormLevels.get(sourceForm) ?? 1
    const previousLevel = this.attackFormLevels.get(form) ?? 0
    const switching = form !== sourceForm
    const level = switching ? Math.max(1, sourceLevel, previousLevel) : previousLevel + 1
    this.stats.attackForm = form; this.attackFormLevels.set(form, level)
    if (previousLevel === 0) this.grantAttackLegacy(form)
    else if (!switching) this.grantAttackUpgrade(form, level)
    this.pushCallout(`${this.config.attackModes.find((item) => item.id === form)?.name ?? '攻击形态'} Lv.${level}`, this.attackColor())
  }
  private grantAttackLegacy(form: number): void {
    switch (form) {
      case 0: this.stats.boltPierce += 1; break
      case 1: this.stats.boltDamage += .7; this.stats.boltSpeedMul += .08; break
      case 2: this.stats.critChance = Math.min(.75, this.stats.critChance + .03); break
      case 3: this.stats.multishot = Math.min(9, this.stats.multishot + 1); break
      case 4: this.stats.projectileScale = Math.min(2.6, this.stats.projectileScale + .12); break
      case 5: this.stats.chain += 1; break
      case 6: this.stats.splash += 20; break
      case 7: this.stats.slowChance = Math.min(.65, this.stats.slowChance + .05); break
      case 8: this.stats.fireCdMul = Math.max(.28, this.stats.fireCdMul * .94); break
      case 9: this.stats.critDamage += .12; break
    }
  }
  private grantAttackUpgrade(form: number, level: number): void {
    this.stats.boltDamage += .8
    switch (form) {
      case 0: level % 2 ? this.stats.boltPierce++ : this.stats.projectileScale = Math.min(2.6, this.stats.projectileScale + .18); break
      case 1: this.stats.boltDamage += 1.1; this.stats.boltSpeedMul += .08; break
      case 2: this.stats.projectileScale = Math.min(2.6, this.stats.projectileScale + .16); this.stats.critChance = Math.min(.75, this.stats.critChance + .025); break
      case 3: this.stats.multishot = Math.min(9, this.stats.multishot + 1); this.stats.boltDamage += .35; break
      case 4: this.stats.projectileScale = Math.min(2.6, this.stats.projectileScale + .2); if (level % 2 === 0) this.stats.multishot = Math.min(9, this.stats.multishot + 1); break
      case 5: this.stats.chain += 1; this.stats.boltDamage += .55; break
      case 6: this.stats.splash += 24; this.stats.projectileScale = Math.min(2.6, this.stats.projectileScale + .14); break
      case 7: this.stats.slowChance = Math.min(.65, this.stats.slowChance + .04); this.stats.multishot = Math.min(9, this.stats.multishot + 1); break
      case 8: this.stats.projectileScale = Math.min(2.6, this.stats.projectileScale + .18); this.stats.fireCdMul = Math.max(.28, this.stats.fireCdMul * .95); break
      case 9: this.stats.multishot = Math.min(9, this.stats.multishot + 1); this.stats.critDamage += .1; break
    }
  }
  private equipUltimateForm(form: number): void {
    if (this.ultimateRouteLocked && form !== this.stats.ultForm) return
    const sourceForm = this.stats.ultForm
    const sourceLevel = this.ultimateFormLevels.get(sourceForm) ?? 1
    const previousLevel = this.ultimateFormLevels.get(form) ?? 0
    const switching = form !== sourceForm
    const level = switching ? Math.max(1, sourceLevel, previousLevel) : previousLevel + 1
    this.stats.ultForm = form; this.ultimateFormLevels.set(form, level)
    if (previousLevel === 0) this.grantUltimateLegacy(form)
    else if (!switching) this.grantUltimateUpgrade(form, level)
    const def = this.config.ultimateForms.find((item) => item.id === form)
    this.pushCallout(`${def?.shortName ?? def?.name ?? '剑阵'} Lv.${level}`, def?.color ?? PAL.gold)
  }
  private grantUltimateLegacy(form: number): void {
    switch (form) {
      case 0: this.stats.ultDamage += 3; break
      case 1: this.stats.ultRadius += 18; break
      case 2: this.stats.ultKnockback += 10; break
      case 3: this.stats.ultDamage += 2; break
      case 4: this.stats.ultFreeze = Math.max(this.stats.ultFreeze, 18); break
      case 5: this.stats.burn += 2; break
      case 6: this.stats.ultRadius += 24; break
      case 7: this.stats.ultCdMul = Math.max(.58, this.stats.ultCdMul * .97); break
      case 8: this.stats.ultDamage += 4; break
      case 9: this.stats.ultExecute += .02; break
    }
  }
  private grantUltimateUpgrade(form: number, level: number): void {
    switch (form) {
      case 0: this.stats.ultDamage += 1.8; break
      case 1: this.stats.ultRadius += 20; break
      case 2: this.stats.ultKnockback += 12; break
      case 3: this.stats.ultDamage += 1.5; break
      case 4: this.stats.ultFreeze += 4 + level; break
      case 5: this.stats.burn += 1.5; break
      case 6: this.stats.ultRadius += 26; break
      case 7: this.stats.ultCdMul = Math.max(.58, this.stats.ultCdMul * .96); break
      case 8: this.stats.ultDamage += 2.4; break
      case 9: this.stats.ultExecute = Math.min(.22, this.stats.ultExecute + .015); break
    }
  }
  private attackUpgradeText(form: number, level: number): string {
    const formDetail = ([
      level % 2 ? '穿透次数 +1' : '弹体宽度 +18%',
      `额外伤害 +${this.relativePercent(1.1, this.stats.boltDamage)}；弹速 +8%`,
      '剑气宽度 +16%；暴击率 +2.5%',
      `弹道数量 +1；额外伤害 +${this.relativePercent(.35, this.stats.boltDamage)}`,
      `摆幅宽度 +20%${level % 2 === 0 ? '；弹道数量 +1' : ''}`,
      `连锁目标 +1；额外伤害 +${this.relativePercent(.55, this.stats.boltDamage)}`,
      '爆炸半径 +26%；弹体宽度 +14%',
      '冰刃数量 +1；减速触发率 +4%',
      '光束宽度 +18%；攻击间隔 -5%',
      '飞剑数量 +1；暴击伤害 +10%',
    ][form] ?? '形态威力提升')
    return `攻击伤害 +${this.relativePercent(.8, this.stats.boltDamage)}；${formDetail}（Lv.${level}）`
  }
  private ultimateUpgradeText(form: number, level: number): string {
    return ([
      `飞剑数量 +2；伤害 +${this.relativePercent(1.8, this.stats.ultDamage)}`,
      '陨星数量 +1；爆炸半径 +9%',
      `剑气宽度 +14%；击退强度 +${this.relativePercent(12, Math.max(34, this.stats.ultKnockback))}`,
      `连锁目标 +1；伤害 +${this.relativePercent(1.5, this.stats.ultDamage)}`,
      `冻结时长 +${Math.max(5, 4 + level)}%`,
      `灼烧伤害 +${this.relativePercent(1.5, this.stats.boltDamage)}`,
      '黑洞半径 +12%；牵引强度 +10%',
      '飞剑数量 +3；大招冷却 -4%',
      `龙息宽度 +12%；伤害 +${this.relativePercent(2.4, this.stats.ultDamage)}`,
      '军阵数量 +1；处决线 +1.5%',
    ][form] ?? '大招强化') + `（Lv.${level}）`
  }
  private relativePercent(delta: number, current: number): string {
    return `${Math.max(1, Math.round(Math.abs(delta) / Math.max(.01, Math.abs(current)) * 100))}%`
  }
  private signedPercent(value: number): string {
    return `${value >= 0 ? '+' : '-'}${Math.round(Math.abs(value) * 1000) / 10}%`
  }
  private describeEffects(effects: SkillDef['effects'], excluded: SkillEffectKey[] = []): string[] {
    const skip = new Set(excluded)
    return effects.flatMap(({ key, value }) => {
      if (skip.has(key)) return []
      switch (key) {
        case 'attackForm':
        case 'ultForm': return []
        case 'boltDamage': return [`攻击伤害 +${this.relativePercent(value, this.stats.boltDamage)}`]
        case 'fireRate': return [`攻击间隔 ${this.signedPercent(-value)}`]
        case 'boltPierce': return [`穿透次数 +${value}`]
        case 'multishot': return [`弹道数量 +${value}`]
        case 'boltSpeed': return [`弹速 ${this.signedPercent(value)}`]
        case 'projectileSize': return [`弹体宽度 +${this.relativePercent(value, this.stats.projectileScale)}`]
        case 'splash': return [`爆炸半径 +${this.relativePercent(value, Math.max(92, this.stats.splash))}`]
        case 'chain': return [`连锁目标 +${value}`]
        case 'burn': return [`灼烧伤害 +${this.relativePercent(value, this.stats.boltDamage)}`]
        case 'autoDamage': return [`自动攻击伤害 +${this.relativePercent(value, this.stats.autoDamage)}`]
        case 'autoRate': return [`自动攻击间隔 ${this.signedPercent(-value)}`]
        case 'critChance': return [`暴击率 ${this.signedPercent(value)}`]
        case 'critDamage': return [`暴击伤害 +${this.relativePercent(value, this.stats.critDamage)}`]
        case 'ultDamage': return [`大招伤害 +${this.relativePercent(value, this.stats.ultDamage)}`]
        case 'ultRadius': return [`大招范围 +${this.relativePercent(value, this.stats.ultRadius)}`]
        case 'ultCooldown': return [`大招冷却 ${this.signedPercent(-value)}`]
        case 'ultKnockback': return [`大招击退 +${this.relativePercent(value, Math.max(34, this.stats.ultKnockback))}`]
        case 'ultFreeze': return [`冻结时长 +${this.relativePercent(value, 60)}`]
        case 'ultExecute': return [`大招处决线 ${this.signedPercent(value)}`]
        case 'unlockBarrier': return ['解锁护盾（100%基础容量）']
        case 'barrierMax': return [`护盾上限 +${this.relativePercent(value, Math.max(90, this.barrierMax))}`]
        case 'barrierRegen': return [`护盾每秒恢复 +${this.relativePercent(value * 60, Math.max(90, this.barrierMax))}上限`]
        case 'barrierThorns': return [`护盾反伤 +${this.relativePercent(value, this.stats.boltDamage)}基础攻击`]
        case 'barrierDuration': return [`护盾持续时间 +${this.relativePercent(value, this.barrierDuration)}`]
        case 'barrierCooldown': return [`护盾重建时间 ${this.signedPercent(-value)}`]
        case 'barrierSlow': return [`护盾减速时长 +${this.relativePercent(value, 120)}`]
        case 'addWingman': return [`灵宠数量 +${value}`]
        case 'wingmanDamage': return [`灵宠伤害 +${this.relativePercent(value, this.stats.wingmanDamage)}`]
        case 'wingmanRate': return [`灵宠攻击间隔 ${this.signedPercent(-value)}`]
        case 'wingmanRange': return [`灵宠射程 +${this.relativePercent(value, this.stats.wingmanRange)}`]
        case 'wingmanPierce': return [`灵宠穿透次数 +${value}`]
        case 'wingmanSplash': return [`灵宠爆炸半径 +${this.relativePercent(value, 50)}`]
        case 'wingmanElement': return [`引契${companionElementLabel(COMPANION_ELEMENTS[Math.max(0, Math.min(4, Math.round(value)))])}行灵宠`]
        case 'slowChance': return [`减速触发率 ${this.signedPercent(value)}`]
        case 'slowPower': return [`减速强度 ${this.signedPercent(value)}`]
        case 'stunChance': return [`眩晕触发率 ${this.signedPercent(value)}`]
        case 'knockback': return [`击退距离 +${this.relativePercent(value, 34)}`]
        case 'crystalMax': return [`星台生命上限 +${this.relativePercent(value, this.crystalMax)}`]
        case 'repair': return [`立即修复 ${this.relativePercent(value, this.crystalMax)}最大生命`]
        case 'repairOnKill': return [`每次击杀修复 ${this.relativePercent(value, this.crystalMax)}最大生命`]
        case 'damageReduction': return [`星台减伤 ${this.signedPercent(value)}`]
        case 'xpGain': return [`经验获取 ${this.signedPercent(value)}`]
        case 'scoreGain': return [`得分获取 ${this.signedPercent(value)}`]
        case 'choiceLuck': return [`同流派出现权重 +${Math.round(value * 100)}%`]
        case 'levelPace': return [`升级所需经验 ${this.signedPercent(-value)}`]
        case 'bossDamage': return [`对首领伤害 ${this.signedPercent(value)}`]
        case 'bossArmorBreak': return [`首领护甲削减 ${Math.round(value)} 层`]
        case 'execute': return [`处决线 ${this.signedPercent(value)}`]
      }
    })
  }
  private choiceView(skill: SkillDef): SkillChoiceView {
    const elementEffect = skill.effects.find((effect) => effect.key === 'wingmanElement')
    const element = elementEffect ? COMPANION_ELEMENTS[Math.max(0, Math.min(4, Math.round(elementEffect.value)))] : undefined
    const attack = skill.effects.find((effect) => effect.key === 'attackForm')
    if (attack) {
      const known = this.attackFormLevels.get(attack.value) ?? 0
      const current = attack.value === this.stats.attackForm
      const level = current && this.attackRouteLocked ? Math.max(1, known) + 1 : 1
      const action = this.attackRouteLocked ? `招式精进至 Lv.${level}` : '引此式入阵'
      const details = current && this.attackRouteLocked ? [this.attackUpgradeText(attack.value, level)] : this.describeEffects(skill.effects, ['attackForm'])
      return { id: skill.id, track: skill.track, name: skill.name, desc: `${action}${details.length ? `；${details.join('；')}` : ''}` }
    }
    const ultimate = skill.effects.find((effect) => effect.key === 'ultForm')
    if (ultimate) {
      const known = this.ultimateFormLevels.get(ultimate.value) ?? 0
      const current = ultimate.value === this.stats.ultForm
      const level = current && this.ultimateRouteLocked ? Math.max(1, known) + 1 : 1
      const action = this.ultimateRouteLocked ? `神诀精进至 Lv.${level}` : '悟此诀入阵'
      const details = current && this.ultimateRouteLocked ? [this.ultimateUpgradeText(ultimate.value, level)] : this.describeEffects(skill.effects, ['ultForm'])
      return { id: skill.id, track: skill.track, name: skill.name, desc: `${action}${details.length ? `；${details.join('；')}` : ''}` }
    }
    if (skill.track === 'wingman') {
      const effects = new Set(skill.effects.map((effect) => effect.key))
      if (effects.has('addWingman')) {
        const count = skill.effects.find((effect) => effect.key === 'addWingman')!.value
        const inheritedLevel = this.wingmen.length ? this.spiritLevel + (this.hasSpiritUpgrade(skill) ? 1 : 0) : 1
        const bonuses = this.describeEffects(skill.effects, ['addWingman', 'wingmanElement'])
        const desc = `灵宠数量 +${count}，继承当前 Lv.${inheritedLevel}${bonuses.length ? `；${bonuses.join('；')}` : ''}`
        return { id: skill.id, track: skill.track, name: element ? `${companionElementLabel(element)}行灵契` : count > 1 ? '双灵契约' : '灵宠契约', desc, ...(element ? { element } : {}) }
      }
    }
    const pierce = skill.effects.find((effect) => effect.key === 'boltPierce')
    if (pierce && this.stats.attackForm === 2) return { id: skill.id, track: skill.track, name: skill.name, desc: `剑气穿透与弹丸抵消次数 +${pierce.value}。` }
    const details = this.describeEffects(skill.effects)
    return { id: skill.id, track: skill.track, name: skill.name, desc: details.length ? details.join('；') : skill.desc, ...(element ? { element } : {}) }
  }
  private unlockBarrier(): void {
    if (!this.barrierUnlocked) { this.barrierUnlocked = true; this.barrierMax = Math.max(this.barrierMax, 90); this.barrierHp = this.barrierMax; this.barrierTimer = this.barrierDuration }
    else this.barrierHp = Math.min(this.barrierMax, this.barrierHp + 30)
  }
  private addWingmen(count: number): void {
    if (count > 0) this.spiritLevel = Math.max(1, this.spiritLevel)
    const target = Math.min(MAX_WINGMEN, this.wingmen.length + count)
    while (this.wingmen.length < target) {
      const used = new Set(this.wingmen.map((wing) => wing.partner.id))
      const desiredElement = this.preferredCompanionElement ?? COMPANION_ELEMENTS[this.wingmen.length % COMPANION_ELEMENTS.length]
      const partner = this.config.partners.find((candidate) => !used.has(candidate.id) && companionElement(candidate) === desiredElement)
        ?? this.config.partners.find((candidate) => !used.has(candidate.id))
        ?? this.config.partners[this.wingmen.length % this.config.partners.length]
      if (!partner) return
      this.wingmen.push({ cd: 12 + this.wingmen.length * 6, guardCd: 18 + this.wingmen.length * 5, partner })
      this.pushCallout(`${companionElementLabel(companionElement(partner))}行灵契 · ${partner.name}`, partner.accent)
    }
  }

  private hasSpiritUpgrade(skill: SkillDef): boolean {
    return skill.effects.some((effect) => ['wingmanDamage', 'wingmanRate', 'wingmanRange', 'wingmanPierce', 'wingmanSplash'].includes(effect.key))
  }

  private advanceSpiritTrack(skill: SkillDef): void {
    const addsPet = skill.effects.some((effect) => effect.key === 'addWingman')
    if (this.wingmen.length === 0) { this.spiritLevel = 1; return }
    if (!addsPet || this.hasSpiritUpgrade(skill)) this.spiritLevel++
  }

  private fireAttack(): void {
    const form = this.stats.attackForm
    const angle = Math.atan2(this.aimY - HERO.y, this.aimX - HERO.x)
    this.heroAttackFrames = heroAttackDuration(this.hero.attackKind); this.heroAttackAngle = angle
    const mode = this.attackModes.get(form)
    this.audio?.play(mode?.soundCue ?? (form === 8 ? 'laser_fire' : form === 2 || form === 9 ? 'sword_fire' : 'wave_fire'))
    if (form === 8) { this.fireLaser(angle); return }
    const bonusShots = Math.max(0, this.stats.multishot - 1)
    const baseCount = form === 3 || form === 7 ? 5 + bonusShots : form === 4 ? 2 + bonusShots : form === 9 ? 4 + bonusShots : this.stats.multishot
    const count = Math.max(baseCount, this.stats.multishot)
    const spread = form === 3 || form === 7 ? 0.62 : count === 1 ? 0 : Math.min(0.42, 0.08 * (count - 1))
    for (let index = 0; index < count; index++) {
      const offset = count === 1 ? 0 : -spread / 2 + (spread * index) / (count - 1)
      const damageMul = form === 3 ? 0.72 : form === 9 ? 0.68 : 1
      const baseRadius = form === 0 ? 11 : form === 2 ? 24 : form === 6 ? 8 : form === 7 ? 5 : form === 9 ? 5 : 4.5
      const radius = baseRadius * this.stats.projectileScale
      const speed = (form === 2 ? 7.2 : form === 6 ? 9 : form === 0 ? 11 : 14) * this.stats.boltSpeedMul
      this.spawnBolt(angle + offset, HERO.x, HERO.y, this.stats.boltDamage * this.levelDamageMultiplier() * damageMul, speed, radius,
        form === 0 ? 4 + Math.max(0, this.stats.boltPierce - 1) : this.stats.boltPierce,
        form === 5 ? 3 + this.stats.chain : this.stats.chain,
        form === 6 ? 92 + this.stats.splash : this.stats.splash, this.stats.knockback, 'skill', form, index)
    }
  }
  private combatValue(value: number): number { return Math.round(Math.max(0, value) * 10) / 10 }
  private levelMultiplier(growth: number, lateGrowth: number): number {
    const levels = Math.max(0, this.level - 1)
    const lateLevels = Math.max(0, this.level - Math.max(2, this.stats.lateGrowthStart))
    return 1 + levels * Math.max(0, growth) + lateLevels * Math.max(0, lateGrowth)
  }
  private levelDamageMultiplier(): number { return this.levelMultiplier(this.stats.levelDamageGrowth, this.stats.lateLevelDamageGrowth) }
  private levelUltimateMultiplier(): number { return this.levelMultiplier(this.stats.levelUltimateGrowth, this.stats.lateLevelUltimateGrowth) }
  private levelPetMultiplier(): number { return this.levelMultiplier(this.stats.levelPetGrowth, this.stats.lateLevelPetGrowth) }
  private projectileDamage(): number {
    const formMultiplier = this.stats.attackForm === 3 ? .72 : this.stats.attackForm === 9 ? .68 : 1
    return this.stats.boltDamage * this.levelDamageMultiplier() * formMultiplier
  }
  private effectivePierceCount(): number {
    const basePierce = Math.max(0, Math.floor(this.stats.boltPierce))
    return this.stats.attackForm === 0 ? 4 + Math.max(0, basePierce - 1) : basePierce
  }
  private spiritDamageRange(): { min: number; max: number } {
    if (!this.wingmen.length) return { min: 0, max: 0 }
    const values = this.wingmen.map((wing) => this.stats.wingmanDamage * this.levelPetMultiplier() * wing.partner.damageMul)
    return { min: Math.min(...values), max: Math.max(...values) }
  }
  private ultimateStrikeDamage(profile: UltimateProfile, targetCount: number): number {
    return Math.max(3, this.stats.ultDamage * this.levelUltimateMultiplier() * (targetCount <= 2 ? .19 : .13) * profile.damageMul)
  }
  private ultimateTotalDamage(profile: UltimateProfile, targetCount: number): number {
    return this.ultimateStrikeDamage(profile, targetCount) * profile.count
  }
  private fireLaser(angle: number): void {
    const maxEnd = { x: HERO.x + Math.cos(angle) * 1200, y: HERO.y + Math.sin(angle) * 1200 }
    const width = (6 + Math.min(4, this.stats.multishot)) * this.stats.projectileScale
    const color = this.attackColor()
    const collision = this.firstLaserCollision(maxEnd, width)
    const target = collision.target
    if (target) {
      const damage = this.stats.boltDamage * this.levelDamageMultiplier()
      this.damageEnemy(target, damage, color)
      const transfers = Math.max(0, Math.floor(this.stats.boltPierce))
      if (transfers > 0) {
        this.chainFrom(target, transfers, damage * .78, color)
        this.audio?.play('chain_lightning')
      }
    }
    const before = this.enemyBolts.length
    this.enemyBolts = this.enemyBolts.filter((bolt) => { const hitRadius = bolt.r + width; return this.distanceToSegmentSq(bolt.x, bolt.y, HERO.x, HERO.y, collision.end.x, collision.end.y) > hitRadius * hitRadius })
    if (this.enemyBolts.length < before) this.burst(collision.end.x, collision.end.y, PAL.gold, 10)
    this.resolveDeaths()
  }
  private firstLaserCollision(maxEnd: { x: number; y: number }, width: number): { target: Enemy | null; end: { x: number; y: number } } {
    const dx = maxEnd.x - HERO.x; const dy = maxEnd.y - HERO.y
    const length = Math.hypot(dx, dy) || 1; const unitX = dx / length; const unitY = dy / length
    let target: Enemy | null = null; let nearest = length
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0) continue
      const offsetX = enemy.x - HERO.x; const offsetY = enemy.y - HERO.y
      const along = offsetX * unitX + offsetY * unitY
      const hitRadius = enemy.r + width * .5
      const perpendicularSq = Math.max(0, offsetX * offsetX + offsetY * offsetY - along * along)
      if (along < 0 || along > length || perpendicularSq > hitRadius * hitRadius) continue
      const entry = Math.max(0, along - Math.sqrt(Math.max(0, hitRadius * hitRadius - perpendicularSq)))
      if (entry >= nearest) continue
      nearest = entry; target = enemy
    }
    return { target, end: { x: HERO.x + unitX * nearest, y: HERO.y + unitY * nearest } }
  }
  private spawnBolt(angle: number, x: number, y: number, dmg: number, speed: number, r: number, pierce: number, chain: number, splash: number, knockback: number, kind: BoltKind, form = -1, phase = 0): void {
    const vx = Math.cos(angle) * speed; const vy = Math.sin(angle) * speed
    this.bolts.push({ x: x + Math.cos(angle) * HERO.r, y: y + Math.sin(angle) * HERO.r, vx, vy, baseVx: vx, baseVy: vy, r, dmg, pierce, chain, splash, knockback, kind, form, age: 0, phase, hitIds: new Set() })
  }
  private castUlt(): void {
    if (this.status !== 'playing' || this.ultTimer > 0) return
    this.ultTimer = this.ultCd(); this.audio?.play('ultimate')
    const form = this.ultimateForms.get(this.stats.ultForm)
    const color = form?.color ?? PAL.gold
    const targets = this.enemies.filter((enemy) => enemy.hp > 0)
    const level = this.ultimateFormLevels.get(this.stats.ultForm) ?? 1
    const profile = this.ultimateProfile(this.stats.ultForm, level)
    const aimAngle = Math.atan2(this.aimY - HERO.y, this.aimX - HERO.x)
    if (this.stats.ultForm === 6) {
      const radius = this.stats.ultRadius * (1 + Math.max(0, level - 1) * .12)
      for (const enemy of targets) {
        if (!this.withinRadius(enemy.x, enemy.y, this.aimX, this.aimY, radius + enemy.r)) continue
        const dx = this.aimX - enemy.x; const dy = this.aimY - enemy.y; const distance = Math.hypot(dx, dy) || 1
        const pull = Math.min(150, 62 + level * 12) * (1 - enemy.resilience)
        enemy.x += dx / distance * pull; enemy.y += dy / distance * pull
        this.damageEnemy(enemy, this.stats.ultDamage * this.levelUltimateMultiplier() * (.42 + level * .05), color, false)
      }
      this.pushRing({ x: this.aimX, y: this.aimY, r: 0, max: radius, life: 0, color })
    }
    const swordCount = Math.min(MAX_ULTIMATE_SWORDS, profile.count)
    const damageScale = profile.count / swordCount
    for (let index = 0; index < swordCount; index++) {
      const lane = (index + .5) / swordCount
      const side = index % 4
      let x = profile.entry === 'rain' ? WIDTH * lane : profile.entry === 'sides' ? (index % 2 ? WIDTH + 26 : -26) : profile.entry === 'left' ? -70 - (index % 3) * 18 : side === 0 ? -26 : side === 1 ? WIDTH + 26 : WIDTH * lane
      let y = profile.entry === 'rain' ? -60 - (index % 4) * 24 : profile.entry === 'sides' ? HEIGHT * lane : profile.entry === 'left' ? HEIGHT * lane : side === 2 ? -26 : side === 3 ? HEIGHT + 26 : HEIGHT * lane
      if (!profile.homing) {
        const spawn = this.fixedUltimateSpawn(profile.visual, index, swordCount, aimAngle)
        x = spawn.x; y = spawn.y
      }
      const target = targets[index % Math.max(1, targets.length)]
      const angle = profile.homing ? Math.atan2((target?.y ?? this.aimY) - y, (target?.x ?? this.aimX) - x) : aimAngle
      const initialSpeed = profile.homing ? 2 : 13.5 * profile.speed
      this.ultimateSwords.push({ x, y, vx: Math.cos(angle) * initialSpeed, vy: Math.sin(angle) * initialSpeed, angle, age: 0,
        delay: index % 14 + Math.floor(index / 14) * profile.delayStep, targetUid: target?.uid ?? -1,
        dmg: this.ultimateStrikeDamage(profile, targets.length) * damageScale, color,
        speed: profile.speed, size: profile.size, pierce: profile.pierce, splash: profile.splash, chain: profile.chain,
        freeze: profile.freeze, burn: profile.burn + (this.stats.ultForm === 5 ? this.stats.burn : 0),
        visual: profile.visual, homing: profile.homing, fallbackX: this.aimX, fallbackY: this.aimY, hitIds: new Set() })
    }
    this.pushCallout(form?.name ? `${form.name} · Lv.${level}` : `万剑归宗 · Lv.${level}`, color)
    this.burst(HERO.x, HERO.y, color, 36); this.emit()
  }
  private fixedUltimateSpawn(visual: UltimateVisual, index: number, count: number, aimAngle: number): { x: number; y: number } {
    const directionX = Math.cos(aimAngle); const directionY = Math.sin(aimAngle)
    const normalX = -directionY; const normalY = directionX
    const centeredIndex = index - (count - 1) / 2
    const gap = visual === 'wave' ? 105 : visual === 'phoenix' ? 68 : visual === 'dragon' ? 0 : visual === 'meteor' ? 52 : 38
    const behind = visual === 'meteor' ? 210 + (index % 4) * 10 : 58 + (index % 3) * 14
    const cross = centeredIndex * gap
    return {
      x: Math.max(-55, Math.min(WIDTH + 55, HERO.x - directionX * behind + normalX * cross)),
      y: Math.max(-55, Math.min(HEIGHT + 55, HERO.y - directionY * behind + normalY * cross)),
    }
  }
  private ultimateProfile(form: number, level: number): UltimateProfile {
    const bonus = Math.max(0, level - 1)
    const profiles: UltimateProfile[] = [
      { count: 42 + bonus * 2, damageMul: 1 + bonus * .04, speed: 1, size: 1 + bonus * .08, delayStep: 3, pierce: Math.floor(bonus / 2), splash: 0, chain: 0, freeze: 0, burn: 0, entry: 'surround', visual: 'sword', homing: true },
      { count: 12 + bonus, damageMul: 2.35 + bonus * .08, speed: .78, size: 2.35 + bonus * .16, delayStep: 3, pierce: 0, splash: 118 + bonus * 14, chain: 0, freeze: 0, burn: 2 + bonus * .4, entry: 'rain', visual: 'meteor', homing: false },
      { count: 3 + Math.floor(bonus / 3), damageMul: 8.5 + bonus * .35, speed: 1.02, size: 3.8 + bonus * .28, delayStep: 6, pierce: 99, splash: 42 + bonus * 10, chain: 0, freeze: 0, burn: 0, entry: 'left', visual: 'wave', homing: false },
      { count: 24 + bonus * 2, damageMul: 1.05 + bonus * .04, speed: 1.3, size: .92 + bonus * .05, delayStep: 2, pierce: 0, splash: 0, chain: 3 + Math.floor(bonus / 2), freeze: 8, burn: 0, entry: 'sides', visual: 'lightning', homing: true },
      { count: 18 + bonus, damageMul: 1.18 + bonus * .04, speed: .9, size: 1.25 + bonus * .08, delayStep: 3, pierce: 1, splash: 34 + bonus * 8, chain: 0, freeze: 70 + bonus * 12, burn: 0, entry: 'surround', visual: 'frost', homing: true },
      { count: 5 + Math.floor(bonus / 3), damageMul: 3.4 + bonus * .12, speed: 1.2, size: 2.3 + bonus * .16, delayStep: 4, pierce: 12, splash: 68 + bonus * 10, chain: 0, freeze: 0, burn: 4 + bonus, entry: 'left', visual: 'phoenix', homing: false },
      { count: 10 + bonus, damageMul: 1.45 + bonus * .06, speed: .82, size: 1.8 + bonus * .12, delayStep: 4, pierce: 1, splash: 92 + bonus * 16, chain: 0, freeze: 18, burn: 0, entry: 'surround', visual: 'void', homing: true },
      { count: 48 + bonus * 3, damageMul: .68 + bonus * .025, speed: 1.55 + bonus * .05, size: .72 + bonus * .035, delayStep: 1, pierce: 0, splash: 0, chain: 0, freeze: 0, burn: 0, entry: 'sides', visual: 'blade', homing: true },
      { count: 1 + Math.floor(bonus / 4), damageMul: 18 + bonus * .7, speed: .9, size: 5.2 + bonus * .38, delayStep: 8, pierce: 99, splash: 112 + bonus * 16, chain: 0, freeze: 0, burn: 2 + bonus * .5, entry: 'left', visual: 'dragon', homing: false },
      { count: 18 + bonus, damageMul: 2.25 + bonus * .08, speed: 1.08, size: 1.35 + bonus * .08, delayStep: 2, pierce: 4 + Math.floor(bonus / 2), splash: 24 + bonus * 6, chain: 0, freeze: 0, burn: 0, entry: 'left', visual: 'army', homing: false },
    ]
    const profile = profiles[form] ?? profiles[0]
    return { ...profile, count: Math.min(84, profile.count + Math.max(0, Math.round((this.stats.ultRadius - 215) / 22))) }
  }
  private updateUltimateSwords(): void {
    if (!this.ultimateSwords.length) return
    const live: UltimateSword[] = []
    const enemiesByUid = new Map<number, Enemy>()
    for (const enemy of this.enemies) if (enemy.hp > 0) enemiesByUid.set(enemy.uid, enemy)
    for (const sword of this.ultimateSwords) {
      sword.age++
      if (sword.age <= sword.delay) { live.push(sword); continue }
      if (sword.age - sword.delay >= 150) continue
      const indexedTarget = sword.homing ? enemiesByUid.get(sword.targetUid) : undefined
      const target = sword.homing ? (indexedTarget && !sword.hitIds.has(indexedTarget.uid) ? indexedTarget : this.findTarget(sword.x, sword.y, WIDTH * 1.5, sword.hitIds)) : null
      if (sword.homing && !target && sword.targetUid >= 0) continue
      if (sword.homing) {
        const targetX = target?.x ?? sword.fallbackX; const targetY = target?.y ?? sword.fallbackY
        const angle = Math.atan2(targetY - sword.y, targetX - sword.x); const speed = (13.5 + Math.min(5, (sword.age - sword.delay) * .12)) * sword.speed
        sword.vx = sword.vx * .72 + Math.cos(angle) * speed * .28; sword.vy = sword.vy * .72 + Math.sin(angle) * speed * .28
      }
      sword.angle = Math.atan2(sword.vy, sword.vx); sword.x += sword.vx; sword.y += sword.vy
      let hitTarget = target && this.circlesOverlap(sword.x, sword.y, 12 * sword.size, target.x, target.y, target.r) ? target : null
      if (!hitTarget) {
        for (const enemy of this.enemies) {
          if (enemy.hp > 0 && !sword.hitIds.has(enemy.uid) && this.circlesOverlap(sword.x, sword.y, 12 * sword.size, enemy.x, enemy.y, enemy.r)) { hitTarget = enemy; break }
        }
      }
      if (hitTarget) {
        sword.hitIds.add(hitTarget.uid)
        this.damageEnemy(hitTarget, sword.dmg, sword.color, false)
        if (hitTarget.hp / hitTarget.maxHp <= this.stats.ultExecute) hitTarget.hp = 0
        const freeze = Math.max(this.stats.ultFreeze, sword.freeze)
        if (freeze > 0) hitTarget.stun = Math.max(hitTarget.stun, Math.round(freeze * (1 - hitTarget.resilience)))
        if (sword.burn > 0) hitTarget.burn = Math.max(hitTarget.burn, sword.burn)
        if (sword.splash > 0) { this.splash(hitTarget, sword.splash, sword.dmg * .58, sword.color); this.pushRing({ x: hitTarget.x, y: hitTarget.y, r: 0, max: sword.splash, life: 0, color: sword.color }) }
        if (sword.chain > 0) this.chainFrom(hitTarget, sword.chain, sword.dmg * .62, sword.color)
        const force = this.stats.ultKnockback * (1 - hitTarget.resilience)
        hitTarget.x += Math.cos(sword.angle) * force; hitTarget.y += Math.sin(sword.angle) * force
        this.pushTrace({ points: [{ x: sword.x - sword.vx * 2.5, y: sword.y - sword.vy * 2.5 }, { x: sword.x, y: sword.y }], life: 0, max: 8, width: 3 * sword.size, color: sword.color })
        if (sword.pierce <= 0) continue
        sword.pierce--
        if (sword.homing) {
          const followUp = this.findTarget(sword.x, sword.y, WIDTH * 1.5, sword.hitIds)
          if (!followUp) continue
          sword.targetUid = followUp.uid
        }
      }
      if (sword.x > -70 && sword.x < WIDTH + 70 && sword.y > -70 && sword.y < HEIGHT + 70) live.push(sword)
    }
    this.ultimateSwords = live; this.resolveDeaths()
  }

  private update(): void {
    if (this.status === 'paused') return
    this.tick++; this.updateEffects(); if (this.heroAttackFrames > 0) this.heroAttackFrames--
    if (this.status !== 'playing') return
    this.playFrames++; if (this.ultTimer > 0) this.ultTimer--; this.updateBarrier(); this.updateStage()
    if (this.status !== 'playing') return
    if (this.fireTimer > 0) this.fireTimer--
    if (this.firing && this.fireTimer <= 0) { this.fireAttack(); this.fireTimer = this.fireCd() }
    if (--this.autoTimer <= 0) { this.autoAttack(); this.autoTimer = Math.max(9, Math.round(40 * this.stats.autoCdMul)) }
    this.updateWingmen(); this.updateUltimateSwords()
    if (this.status !== 'playing') return
    for (let index = 0, count = this.enemies.length; index < count; index++) {
      this.updateEnemy(this.enemies[index])
      if (this.status !== 'playing') return
    }
    this.resolveDeaths()
    if (this.status !== 'playing') return
    this.updateBolts()
    if (this.status !== 'playing') return
    this.updateEnemyBolts()
    if (this.status === 'playing' && this.playFrames % 20 === 0) this.emit()
  }
  private updateEnemy(enemy: Enemy): void {
    if (enemy.hitFlash > 0) enemy.hitFlash--; if (enemy.slow > 0) enemy.slow--; if (enemy.stun > 0) enemy.stun--
    if (!enemy.raging && enemy.rageThreshold > 0 && enemy.hp / enemy.maxHp <= enemy.rageThreshold) {
      enemy.raging = true; this.burst(enemy.x, enemy.y, PAL.rage, enemy.kind === 'boss' ? 50 : 22)
      this.pushCallout(enemy.kind === 'boss' ? `${enemy.name} · 红怒` : `${enemy.name} 狂化`, PAL.rage); this.audio?.play('boss_spawn'); this.emit()
    }
    if (enemy.burn > 0 && this.tick % 24 === 0) { this.damageEnemy(enemy, enemy.burn, 'rgb(239, 111, 48)', false); this.audio?.play('flame_burn') }
    if (enemy.regen > 0 && enemy.hp > 0) enemy.hp = Math.min(enemy.maxHp, enemy.hp + enemy.regen)
    if (enemy.healAura > 0 && this.tick % 30 === enemy.uid % 30) for (const ally of this.enemies) if (ally.hp > 0 && this.withinRadius(ally.x, ally.y, enemy.x, enemy.y, 150)) ally.hp = Math.min(ally.maxHp, ally.hp + enemy.healAura)
    if (enemy.slowAura > 0) for (const bolt of this.bolts) if (this.withinRadius(bolt.x, bolt.y, enemy.x, enemy.y, 130)) { bolt.vx *= 1 - enemy.slowAura * .018; bolt.vy *= 1 - enemy.slowAura * .018 }
    if (!enemy.clone && enemy.cloneCd > 0 && --enemy.cloneCd <= 0 && this.enemies.length < 70) { this.enemies.push(this.makeClone(enemy, .32)); enemy.cloneCd = enemy.affixes.includes('multiplier') ? 150 : 270 }
    if (enemy.hp <= 0 || this.hitBarrier(enemy) || enemy.stun > 0) return
    if (enemy.kind === 'boss' && enemy.behavior !== 'ranged' && enemy.shootCadence > 0 && --enemy.shootCd <= 0) {
      enemy.volleyIndex++; this.fireEnemyVolley(enemy, true)
      enemy.shootCd = enemy.raging && enemy.rageShootCadence > 0 ? enemy.rageShootCadence : enemy.shootCadence
    }
    if (enemy.behavior === 'teleport' && --enemy.teleportCd <= 0) {
      enemy.x = Math.max(BARRIER_X + enemy.r + 16, enemy.x - (enemy.raging ? 154 : 92)); enemy.y = 38 + ((this.tick * 47 + enemy.uid * 89) % (HEIGHT - 76)); enemy.teleportCd = enemy.raging ? 52 : 112 + enemy.uid % 46
      this.pushRing({ x: enemy.x, y: enemy.y, r: 0, max: 42, life: 0, color: enemy.raging ? PAL.rage : enemy.accent })
    }
    if (enemy.dashCd > 0 && --enemy.dashCd <= 0) { enemy.x -= 54 + enemy.speed * 8; enemy.dashCd = 48 }
    const rageSpeed = enemy.raging ? enemy.rageSpeedMul : 1
    if (enemy.behavior === 'ranged') {
      const anchored = enemy.x <= enemy.rangedAnchorX
      if (!anchored) enemy.x = Math.max(enemy.rangedAnchorX, enemy.x - enemy.speed * rageSpeed)
      else enemy.y = Math.max(30, Math.min(HEIGHT - 30, enemy.y + Math.sin(this.tick * .045 + enemy.motionPhase) * 1.7))
      if (--enemy.shootCd <= 0) {
        enemy.volleyIndex++
        this.fireEnemyVolley(enemy, anchored)
        const configuredCadence = enemy.raging ? enemy.rageShootCadence : enemy.shootCadence
        enemy.shootCd = anchored && configuredCadence > 0
          ? configuredCadence
          : Math.max(34, (enemy.raging ? 58 : 86) - enemy.projectileCount * 5 + enemy.uid % 24)
      }
      return
    }
    const dx = BASE.x - enemy.x; const dy = BASE.y - enemy.y; const distance = Math.hypot(dx, dy) || 1
    if (distance < BASE.r + enemy.r) {
      const rageDamage = enemy.raging ? enemy.rageDamageMul : 1
      this.crystalHp -= Math.max(1, enemy.dmg * enemy.siegeMul * rageDamage * (1 - this.stats.damageReduction)); enemy.hp = -999; this.burst(enemy.x, enemy.y, enemy.raging ? PAL.rage : PAL.danger, 12)
      if (this.crystalHp <= 0) { this.crystalHp = 0; this.gameOver() }
      return
    }
    const controlSlow = enemy.slow > 0 ? Math.max(0.25, 1 - this.stats.slowPower) : 1
    enemy.x += (dx / distance) * enemy.speed * rageSpeed * controlSlow
    const erratic = enemy.behavior === 'erratic'
      ? Math.sin(this.tick * .08 + enemy.motionPhase) * (enemy.raging ? 3.8 : 2.4)
      : enemy.behavior === 'charge'
        ? Math.sin(this.tick * .045 + enemy.motionPhase) * (enemy.raging ? 2.2 : 1.4)
        : 0
    enemy.y = Math.max(24, Math.min(HEIGHT - 24, enemy.y + (dy / distance) * enemy.speed * rageSpeed * controlSlow + erratic))
  }
  private fireEnemyVolley(enemy: Enemy, anchored = false): void {
    const baseAngle = Math.atan2(BASE.y - enemy.y, BASE.x - enemy.x)
    const count = Math.max(1, anchored ? (enemy.raging ? enemy.rageProjectileCount : enemy.stationaryProjectileCount) : enemy.projectileCount)
    const halfSpread = count >= 8 ? .72 : count >= 4 ? .42 : .22
    const damageScale = count >= 8 ? .24 : count >= 4 ? .34 : .48
    const projectileDamageFloor = this.enemies.filter((candidate) => candidate.kind === 'boss' && candidate.hp > 0).length > 1 ? .75 : 2
    for (let index = 0; index < count; index++) {
      const spread = count === 1 ? 0 : -halfSpread + halfSpread * 2 * index / (count - 1); const angle = baseAngle + spread
      const speed = enemy.projectileSpeed * (enemy.raging ? 1.32 : 1); const damage = Math.max(projectileDamageFloor, enemy.dmg * damageScale * enemy.siegeMul * (enemy.raging ? enemy.rageDamageMul : 1))
      this.enemyBolts.push({ x: enemy.x - enemy.r, y: enemy.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        r: enemy.projectileRadius, dmg: damage, age: 0, color: enemy.raging ? PAL.rage : enemy.affixes.includes('scorching') ? PAL.rageCore : PAL.hostileBolt,
        ownerUid: enemy.uid, form: enemy.projectileForm, pierce: enemy.projectilePierce })
    }
    if (!anchored || enemy.radialBurstEvery <= 0 || enemy.volleyIndex % enemy.radialBurstEvery !== 0) return
    const ringCount = Math.max(12, Math.min(20, count + 5))
    for (let index = 0; index < ringCount; index++) {
      const angle = Math.PI * 2 * index / ringCount + enemy.motionPhase
      const speed = enemy.projectileSpeed * (enemy.raging ? 1.18 : .94)
      const damage = Math.max(projectileDamageFloor, enemy.dmg * .18 * enemy.siegeMul * (enemy.raging ? enemy.rageDamageMul : 1))
      this.enemyBolts.push({ x: enemy.x, y: enemy.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        r: Math.max(3, enemy.projectileRadius - 1), dmg: damage, age: 0, color: enemy.raging ? PAL.rageCore : enemy.accent,
        ownerUid: enemy.uid, form: enemy.projectileForm, pierce: enemy.projectilePierce })
    }
    this.pushRing({ x: enemy.x, y: enemy.y, r: 0, max: 76, life: 0, color: enemy.raging ? PAL.rage : enemy.accent })
  }
  private updateEnemyBolts(): void {
    const live: EnemyBolt[] = []; const cancelledHero = new Set<Bolt>()
    const laserSweep = this.currentLaserSweep()
    this.rebuildBoltGrid()
    for (const hostile of this.enemyBolts) {
      const previous = { x: hostile.x, y: hostile.y }
      hostile.age++; hostile.x += hostile.vx; hostile.y += hostile.vy
      if (laserSweep && sweptLaserIntersectsProjectile(previous, hostile, hostile.r, laserSweep)) {
        this.burst(hostile.x, hostile.y, this.attackColor(), 9)
        continue
      }
      const ultimateCounter = this.ultimateSwords.find((sword) =>
        sword.age > sword.delay
        && this.circlesOverlap(sword.x, sword.y, Math.max(8, sword.size * 10), hostile.x, hostile.y, hostile.r))
      if (ultimateCounter) {
        this.burst(hostile.x, hostile.y, ultimateCounter.color, 9)
        continue
      }
      const counter = this.nearbyBolts(hostile.x, hostile.y, hostile.r).find((bolt) => !cancelledHero.has(bolt) && this.circlesOverlap(bolt.x, bolt.y, bolt.r, hostile.x, hostile.y, hostile.r))
      if (counter) {
        if (counter.pierce > 0) counter.pierce--
        else cancelledHero.add(counter)
        this.burst(hostile.x, hostile.y, PAL.gold, 8)
        if (!this.consumeHostileProjectileLayer(hostile)) live.push(hostile)
        continue
      }
      if (this.barrierUnlocked && this.barrierHp > 0 && hostile.x - hostile.r <= BARRIER_X + 8) { this.barrierHp -= hostile.dmg; this.burst(hostile.x, hostile.y, PAL.jade, 7); if (this.barrierHp <= 0) this.breakBarrier(); continue }
      if (this.circlesOverlap(hostile.x, hostile.y, hostile.r, BASE.x, BASE.y, BASE.r)) {
        this.crystalHp -= hostile.dmg * (1 - this.stats.damageReduction); this.burst(hostile.x, hostile.y, PAL.danger, 10)
        if (this.crystalHp <= 0) { this.crystalHp = 0; this.gameOver(); return }
        continue
      }
      if (hostile.age < 220 && hostile.x > -40 && hostile.x < WIDTH + 40 && hostile.y > -40 && hostile.y < HEIGHT + 40) live.push(hostile)
    }
    if (cancelledHero.size) this.bolts = this.bolts.filter((bolt) => !cancelledHero.has(bolt)); this.enemyBolts = live
    this.previousLaserGuardEnd = laserSweep?.currentEnd ?? null
  }
  private consumeHostileProjectileLayer(hostile: EnemyBolt): boolean {
    const pierce = Math.max(0, Math.floor(hostile.pierce ?? 0))
    if (pierce <= 0) return true
    hostile.pierce = pierce - 1
    return false
  }
  private currentLaserSweep(): LaserSweep | null {
    if (this.status !== 'playing' || !this.firing || this.stats.attackForm !== 8) {
      this.previousLaserGuardEnd = null
      return null
    }
    const angle = Math.atan2(this.aimY - HERO.y, this.aimX - HERO.x)
    const width = (6 + Math.min(4, this.stats.multishot)) * this.stats.projectileScale
    const maxEnd = { x: HERO.x + Math.cos(angle) * 1200, y: HERO.y + Math.sin(angle) * 1200 }
    const currentEnd = this.firstLaserCollision(maxEnd, width).end
    return {
      origin: { x: HERO.x, y: HERO.y },
      previousEnd: this.previousLaserGuardEnd ?? currentEnd,
      currentEnd,
      width,
    }
  }
  private updateBolts(): void {
    const live: Bolt[] = []
    this.rebuildEnemyGrid()
    for (const bolt of this.bolts) {
      bolt.age++
      if (bolt.form === 1 || bolt.form === 9) this.steerBolt(bolt, bolt.form === 9 ? 0.2 : 0.12)
      if (bolt.form === 4) { const wave = Math.sin(bolt.age * 0.36 + bolt.phase * Math.PI) * 2.8; const len = Math.hypot(bolt.baseVx, bolt.baseVy) || 1; bolt.x += bolt.vx + (-bolt.baseVy / len) * wave; bolt.y += bolt.vy + (bolt.baseVx / len) * wave } else { bolt.x += bolt.vx; bolt.y += bolt.vy }
      const maxAge = bolt.form === 2 ? 190 : 96
      if (bolt.age > maxAge || bolt.x < -60 || bolt.x > WIDTH + 60 || bolt.y < -60 || bolt.y > HEIGHT + 60) continue
      let consumed = false
      for (const enemy of this.nearbyEnemies(bolt.x, bolt.y, bolt.r)) {
        if (enemy.hp <= 0 || bolt.hitIds.has(enemy.uid) || !this.circlesOverlap(bolt.x, bolt.y, bolt.r, enemy.x, enemy.y, enemy.r)) continue
        if (bolt.form !== 2 && enemy.deflectChance > 0 && Math.random() < enemy.deflectChance) {
          const angle = Math.atan2(BASE.y - bolt.y, BASE.x - bolt.x); const speed = Math.max(5.5, Math.hypot(bolt.vx, bolt.vy) * .62)
          this.enemyBolts.push({ x: bolt.x, y: bolt.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r: Math.max(4, bolt.r * .72), dmg: Math.max(2, bolt.dmg * .42), age: 0, color: PAL.gold, ownerUid: enemy.uid })
          this.burst(bolt.x, bolt.y, PAL.gold, 7); consumed = true; break
        }
        bolt.hitIds.add(enemy.uid); const color = bolt.kind === 'skill' ? this.attackColor() : bolt.kind === 'wingman' ? PAL.wing : PAL.jade
        this.damageEnemy(enemy, bolt.dmg, color)
        if (bolt.form === 7 || bolt.form === 12) enemy.slow = Math.max(enemy.slow, Math.round((bolt.form === 12 ? 72 : 120) * (1 - enemy.resilience)))
        if (bolt.form === 11) enemy.slow = Math.max(enemy.slow, Math.round(34 * (1 - enemy.resilience)))
        if (bolt.form === 13) enemy.burn = Math.max(enemy.burn, Math.max(1, bolt.dmg * .12))
        if (bolt.knockback > 0) enemy.x += bolt.knockback * (1 - enemy.resilience)
        if (bolt.splash > 0) { this.splash(enemy, bolt.splash, bolt.dmg * 0.55, color); if (bolt.form === 6) { this.audio?.play('explosion'); this.pushRing({ x: enemy.x, y: enemy.y, r: 0, max: bolt.splash, life: 0, color }) } }
        if (bolt.chain > 0) { this.chainFrom(enemy, bolt.chain, bolt.dmg * 0.64, color); this.audio?.play('chain_lightning') }
        if (bolt.pierce > 0) bolt.pierce--; else { consumed = true; break }
      }
      if (!consumed) live.push(bolt)
    }
    this.bolts = live; this.resolveDeaths()
  }
  private steerBolt(bolt: Bolt, amount: number): void {
    const target = this.findTarget(bolt.x, bolt.y, 620); if (!target) return
    const speed = Math.hypot(bolt.vx, bolt.vy); const angle = Math.atan2(target.y - bolt.y, target.x - bolt.x)
    bolt.vx = bolt.vx * (1 - amount) + Math.cos(angle) * speed * amount; bolt.vy = bolt.vy * (1 - amount) + Math.sin(angle) * speed * amount
  }
  private autoAttack(): void { const target = this.findTarget(HERO.x, HERO.y, this.stats.autoRange); if (target) this.spawnBolt(Math.atan2(target.y - HERO.y, target.x - HERO.x), HERO.x, HERO.y, this.stats.autoDamage * this.levelDamageMultiplier(), 11, 3.5, 0, 0, 0, 0, 'auto') }
  private updateWingmen(): void {
    this.wingmen.forEach((wing, index) => {
      if (wing.cd > 0) wing.cd--
      if (wing.guardCd > 0) wing.guardCd--
      const p = this.wingPos(wing, index)
      const element = companionElement(wing.partner)
      if (wing.guardCd <= 0 && this.counterHostileProjectile(p, wing.partner, element)) wing.guardCd = this.companionGuardCooldown(element)
      const target = this.findTarget(p.x, p.y, this.stats.wingmanRange)
      if (target && wing.cd <= 0) {
        const damage = this.stats.wingmanDamage * this.levelPetMultiplier() * wing.partner.damageMul
        const profile = this.companionAttackProfile(element)
        this.spawnBolt(Math.atan2(target.y - p.y, target.x - p.x), p.x, p.y, damage * profile.damage,
          profile.speed, profile.radius, this.stats.wingmanPierce + profile.pierce,
          profile.chain, this.stats.wingmanSplash + profile.splash, profile.knockback, 'wingman', profile.form)
        wing.cd = Math.max(10, Math.round(42 * this.stats.wingmanCdMul / Math.max(.5, wing.partner.cadenceMul)))
      }
    })
  }
  private companionAttackProfile(element: CompanionElement): { damage: number; speed: number; radius: number; pierce: number; chain: number; splash: number; knockback: number; form: number } {
    if (element === 'metal') return { damage: 1.08, speed: 15, radius: 3.8, pierce: 2, chain: 0, splash: 0, knockback: 2, form: 10 }
    if (element === 'wood') return { damage: .82, speed: 10.5, radius: 4.8, pierce: 0, chain: 1, splash: 0, knockback: 0, form: 11 }
    if (element === 'water') return { damage: .9, speed: 11.5, radius: 5.2, pierce: 0, chain: 0, splash: 8, knockback: 0, form: 12 }
    if (element === 'fire') return { damage: 1.16, speed: 12.5, radius: 6, pierce: 0, chain: 0, splash: 24, knockback: 3, form: 13 }
    return { damage: 1, speed: 9.5, radius: 7.2, pierce: 1, chain: 0, splash: 10, knockback: 12, form: 14 }
  }
  private companionGuardCooldown(element: CompanionElement): number {
    return ({ metal: 34, wood: 52, water: 46, fire: 58, earth: 40 } as const)[element]
  }
  private counterHostileProjectile(position: Point, partner: PartnerDef, element: CompanionElement): boolean {
    const radius = element === 'earth' ? 250 : element === 'water' ? 220 : 190
    let nearestIndex = -1
    let nearestDistanceSq = radius * radius
    for (let index = 0; index < this.enemyBolts.length; index++) {
      const bolt = this.enemyBolts[index]
      const dx = bolt.x - position.x; const dy = bolt.y - position.y; const distanceSq = dx * dx + dy * dy
      if (distanceSq >= nearestDistanceSq) continue
      nearestDistanceSq = distanceSq; nearestIndex = index
    }
    if (nearestIndex < 0) return false
    const struck = this.enemyBolts[nearestIndex]
    if (this.consumeHostileProjectileLayer(struck)) this.enemyBolts.splice(nearestIndex, 1)
    this.pushTrace({ points: [position, { x: struck.x, y: struck.y }], life: 0, max: 10, width: element === 'earth' ? 5 : 3, color: partner.accent })
    this.burst(struck.x, struck.y, partner.accent, element === 'fire' ? 12 : 7)
    if (element === 'wood') this.crystalHp = Math.min(this.crystalMax, this.crystalHp + .18)
    if (element === 'water') for (const enemy of this.enemies) if (enemy.hp > 0 && this.withinRadius(enemy.x, enemy.y, struck.x, struck.y, 82)) enemy.slow = Math.max(enemy.slow, 34)
    if (element === 'fire') for (const enemy of this.enemies) if (enemy.hp > 0 && this.withinRadius(enemy.x, enemy.y, struck.x, struck.y, 64)) this.damageEnemy(enemy, this.stats.wingmanDamage * .32, partner.accent, false)
    if (element === 'earth') {
      for (let index = this.enemyBolts.length - 1; index >= 0; index--) {
        const bolt = this.enemyBolts[index]
        if (bolt !== struck && this.withinRadius(bolt.x, bolt.y, struck.x, struck.y, 34) && this.consumeHostileProjectileLayer(bolt)) this.enemyBolts.splice(index, 1)
      }
    }
    return true
  }
  private wingPos(_wing: Wingman, index: number): { x: number; y: number } {
    const slots = [
      { x: -50, y: -44 }, { x: -50, y: 44 }, { x: 44, y: -52 }, { x: 44, y: 52 },
      { x: -94, y: -76 }, { x: -94, y: 76 }, { x: 94, y: -78 }, { x: 94, y: 78 },
    ]
    const slot = slots[index % slots.length]; const idle = Math.sin(this.tick * .055 + index * 1.37) * 2.5
    return { x: HERO.x + slot.x, y: HERO.y + slot.y + idle }
  }
  private spatialKey(cellX: number, cellY: number): number { return cellX * 64 + cellY }
  private rebuildEnemyGrid(): void {
    this.enemyGrid.clear()
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0) continue
      const minX = Math.floor((enemy.x - enemy.r) / COLLISION_CELL); const maxX = Math.floor((enemy.x + enemy.r) / COLLISION_CELL)
      const minY = Math.floor((enemy.y - enemy.r) / COLLISION_CELL); const maxY = Math.floor((enemy.y + enemy.r) / COLLISION_CELL)
      for (let cellX = minX; cellX <= maxX; cellX++) for (let cellY = minY; cellY <= maxY; cellY++) {
        const key = this.spatialKey(cellX, cellY); const bucket = this.enemyGrid.get(key)
        if (bucket) bucket.push(enemy); else this.enemyGrid.set(key, [enemy])
      }
    }
  }
  private nearbyEnemies(x: number, y: number, radius: number): Enemy[] {
    const result = this.enemyCandidates; result.length = 0; const stamp = ++this.spatialQueryStamp
    const minX = Math.floor((x - radius) / COLLISION_CELL); const maxX = Math.floor((x + radius) / COLLISION_CELL)
    const minY = Math.floor((y - radius) / COLLISION_CELL); const maxY = Math.floor((y + radius) / COLLISION_CELL)
    for (let cellX = minX; cellX <= maxX; cellX++) for (let cellY = minY; cellY <= maxY; cellY++) for (const enemy of this.enemyGrid.get(this.spatialKey(cellX, cellY)) ?? []) {
      if (enemy.queryStamp === stamp) continue; enemy.queryStamp = stamp; result.push(enemy)
    }
    return result
  }
  private rebuildBoltGrid(): void {
    this.boltGrid.clear()
    for (const bolt of this.bolts) {
      const minX = Math.floor((bolt.x - bolt.r) / COLLISION_CELL); const maxX = Math.floor((bolt.x + bolt.r) / COLLISION_CELL)
      const minY = Math.floor((bolt.y - bolt.r) / COLLISION_CELL); const maxY = Math.floor((bolt.y + bolt.r) / COLLISION_CELL)
      for (let cellX = minX; cellX <= maxX; cellX++) for (let cellY = minY; cellY <= maxY; cellY++) {
        const key = this.spatialKey(cellX, cellY); const bucket = this.boltGrid.get(key)
        if (bucket) bucket.push(bolt); else this.boltGrid.set(key, [bolt])
      }
    }
  }
  private nearbyBolts(x: number, y: number, radius: number): Bolt[] {
    const result = this.boltCandidates; result.length = 0; const stamp = ++this.spatialQueryStamp
    const minX = Math.floor((x - radius) / COLLISION_CELL); const maxX = Math.floor((x + radius) / COLLISION_CELL)
    const minY = Math.floor((y - radius) / COLLISION_CELL); const maxY = Math.floor((y + radius) / COLLISION_CELL)
    for (let cellX = minX; cellX <= maxX; cellX++) for (let cellY = minY; cellY <= maxY; cellY++) for (const bolt of this.boltGrid.get(this.spatialKey(cellX, cellY)) ?? []) {
      if (bolt.queryStamp === stamp) continue; bolt.queryStamp = stamp; result.push(bolt)
    }
    return result
  }
  private circlesOverlap(x1: number, y1: number, r1: number, x2: number, y2: number, r2: number): boolean { const dx = x1 - x2; const dy = y1 - y2; const radius = r1 + r2; return dx * dx + dy * dy < radius * radius }
  private withinRadius(x1: number, y1: number, x2: number, y2: number, radius: number): boolean { const dx = x1 - x2; const dy = y1 - y2; return dx * dx + dy * dy < radius * radius }
  private findTarget(x: number, y: number, range: number, excluded?: Set<number>): Enemy | null { let target: Enemy | null = null; let bestSq = range * range; for (const enemy of this.enemies) { const dx = enemy.x - x; const dy = enemy.y - y; const distanceSq = dx * dx + dy * dy; if (enemy.hp > 0 && !excluded?.has(enemy.uid) && distanceSq < bestSq) { bestSq = distanceSq; target = enemy } } return target }
  private currentGuardSources(): Enemy[] {
    if (this.guardSourceTick !== this.tick || this.guardSourceEnemies !== this.enemies || this.guardSourceLength !== this.enemies.length) {
      this.guardSourceTick = this.tick; this.guardSourceEnemies = this.enemies; this.guardSourceLength = this.enemies.length
      this.guardSources = this.enemies.filter((enemy) => enemy.hp > 0 && enemy.guardAura > 0)
    }
    return this.guardSources
  }
  private damageEnemy(enemy: Enemy, raw: number, color: string, control = true): void {
    if (enemy.phaseCycle && (this.tick + enemy.uid * 17) % 180 > 132) { this.burst(enemy.x, enemy.y, enemy.accent, 2); return }
    let nearbyGuard = 0
    for (const ally of this.currentGuardSources()) if (ally !== enemy && ally.hp > 0 && this.withinRadius(ally.x, ally.y, enemy.x, enemy.y, 145)) nearbyGuard = Math.max(nearbyGuard, ally.guardAura)
    const armor = Math.max(0, enemy.armor + nearbyGuard - (enemy.kind === 'boss' ? this.stats.bossArmorBreak : 0)); let damage = Math.max(1, raw * (enemy.kind === 'boss' ? this.stats.bossDamage : 1) - armor * 0.45) * enemy.damageTakenMul
    if (Math.random() < this.stats.critChance) damage *= this.stats.critDamage
    enemy.hp -= damage; enemy.hitFlash = 5
    if (this.lastHitSoundTick !== this.tick) { this.audio?.play('enemy_hit'); this.lastHitSoundTick = this.tick }
    if (this.stats.execute > 0 && enemy.hp / enemy.maxHp <= this.stats.execute) enemy.hp = 0
    if (control) {
      if (this.stats.burn > 0) enemy.burn = Math.max(enemy.burn, this.stats.burn)
      if (Math.random() < this.stats.slowChance) enemy.slow = Math.max(enemy.slow, Math.round(90 * (1 - enemy.resilience)))
      if (Math.random() < this.stats.stunChance) enemy.stun = Math.max(enemy.stun, Math.round(36 * (1 - enemy.resilience)))
    }
    if (enemy.thornDamage > 0 && this.tick % 4 === enemy.uid % 4) {
      const angle = Math.atan2(BASE.y - enemy.y, BASE.x - enemy.x)
      this.enemyBolts.push({ x: enemy.x, y: enemy.y, vx: Math.cos(angle) * 6.2, vy: Math.sin(angle) * 6.2, r: 3.5, dmg: enemy.thornDamage, age: 0, color: enemy.accent, ownerUid: enemy.uid })
    }
    this.burst(enemy.x, enemy.y, color, enemy.kind === 'boss' ? 8 : 3)
  }
  private splash(origin: Enemy, radius: number, damage: number, color: string): void { for (const enemy of this.enemies) if (enemy !== origin && enemy.hp > 0 && this.withinRadius(enemy.x, enemy.y, origin.x, origin.y, radius + enemy.r)) this.damageEnemy(enemy, damage, color, false) }
  private chainFrom(origin: Enemy, count: number, damage: number, color: string): void {
    let current = origin; const points = [{ x: current.x, y: current.y }]; const used = new Set([origin.uid])
    for (let i = 0; i < count; i++) { let target: Enemy | null = null; let bestSq = 190 * 190; for (const enemy of this.enemies) { const dx = enemy.x - current.x; const dy = enemy.y - current.y; const distanceSq = dx * dx + dy * dy; if (!used.has(enemy.uid) && enemy.hp > 0 && distanceSq < bestSq) { bestSq = distanceSq; target = enemy } } if (!target) break; used.add(target.uid); this.damageEnemy(target, damage, color, false); points.push({ x: target.x, y: target.y }); current = target }
    if (points.length > 1) this.pushTrace({ points, life: 0, max: 12, width: 4, color })
  }
  private resolveDeaths(): void {
    let hasDeaths = false
    for (const enemy of this.enemies) if (enemy.hp <= 0) { hasDeaths = true; break }
    if (!hasDeaths) return
    const alive: Enemy[] = []; const spawned: Enemy[] = []; let changed = false
    for (const enemy of this.enemies) {
      if (enemy.hp > 0) { alive.push(enemy); continue }
      if (enemy.hp <= -900) continue
      if (enemy.revives > 0) { enemy.revives--; enemy.hp = enemy.maxHp * .44; enemy.raging = true; alive.push(enemy); this.pushCallout(`${enemy.name} 复起`, enemy.accent); continue }
      spawned.push(...this.onKill(enemy)); changed = true
    }
    this.enemies = [...alive, ...spawned]
    if (changed) this.emit()
  }
  private makeClone(source: Enemy, hpFrac: number, offset = 0): Enemy {
    return { ...source, uid: ++this.enemyUid, name: `${source.name}·影`, x: source.x + 18 + offset, y: Math.max(20, Math.min(HEIGHT - 20, source.y + (offset || (source.uid % 2 ? 34 : -34)))),
      r: source.r * .72, hp: Math.max(1, source.maxHp * hpFrac), maxHp: Math.max(1, source.maxHp * hpFrac), speed: source.speed * 1.12,
      dmg: source.dmg * .62, score: Math.max(1, Math.round(source.score * .24)), scaleMul: source.scaleMul * .72, splits: 0, cloneCd: 0, clone: true,
      affixes: source.affixes.filter((affix) => affix !== 'mirror' && affix !== 'splitter' && affix !== 'legion' && affix !== 'multiplier'), queryStamp: 0 }
  }
  private onKill(enemy: Enemy): Enemy[] {
    this.kills++; this.score += Math.round(enemy.score * this.stats.scoreGain); this.gainXp(enemy.kind === 'boss' ? 105 + this.stage.id * 16 : 15 + Math.min(16, enemy.maxHp / 6)); this.audio?.play('enemy_death')
    if (this.stats.repairOnKill > 0) this.crystalHp = Math.min(this.crystalMax, this.crystalHp + this.stats.repairOnKill)
    this.burst(enemy.x, enemy.y, enemy.kind === 'boss' ? PAL.gold : PAL.danger, enemy.kind === 'boss' ? 40 : 15)
    if (enemy.deathBurst > 0 && this.withinRadius(enemy.x, enemy.y, BASE.x, BASE.y, 190)) {
      this.crystalHp = Math.max(0, this.crystalHp - enemy.deathBurst); this.burst(enemy.x, enemy.y, PAL.rageCore, 24)
      if (this.crystalHp <= 0) this.gameOver()
    }
    this.streak = this.playFrames - this.lastKillFrame < 120 ? this.streak + 1 : 1; this.lastKillFrame = this.playFrames
    if (this.streak === 5) this.pushCallout('五连斩', PAL.gold); if (this.streak === 10) this.pushCallout('十连斩', PAL.gold)
    return enemy.splits > 0 && !enemy.clone ? Array.from({ length: Math.min(4, enemy.splits) }, (_, index) => this.makeClone(enemy, .22, (index - enemy.splits / 2) * 24)) : []
  }

  private updateBarrier(): void {
    if (!this.barrierUnlocked) return
    if (this.barrierHp > 0) { this.barrierTimer--; this.barrierHp = Math.min(this.barrierMax, this.barrierHp + this.barrierRegen); if (this.barrierTimer <= 0) this.breakBarrier() }
    else if (--this.barrierCooldown <= 0) { this.barrierHp = this.barrierMax; this.barrierTimer = this.barrierDuration }
  }
  private hitBarrier(enemy: Enemy): boolean {
    if (!this.barrierUnlocked || this.barrierHp <= 0 || enemy.y + enemy.r < LANE_TOP + 18 || enemy.y - enemy.r > LANE_BOTTOM - 18 || enemy.x - enemy.r > BARRIER_X + 8 || enemy.x < BARRIER_X - 18) return false
    enemy.x = BARRIER_X + 8 + enemy.r; this.barrierHp -= Math.max(1.5, enemy.dmg * 0.22); this.damageEnemy(enemy, this.barrierThorns + enemy.dmg * 0.2, PAL.jade, false); if (this.barrierSlow > 0) enemy.slow = Math.max(enemy.slow, this.barrierSlow); if (this.barrierHp <= 0) this.breakBarrier(); return true
  }
  private breakBarrier(): void { this.barrierHp = 0; this.barrierCooldown = this.barrierCooldownBase; this.barrierTimer = 0; this.audio?.play('shield_break'); this.burst(BARRIER_X, BASE.y, PAL.jade, 34) }
  private gameOver(): void { this.status = 'gameover'; this.firing = false; this.clearCombatProjectiles(); this.burst(BASE.x, BASE.y, PAL.jade, 60); this.emit() }
  private win(): void { this.status = 'victory'; this.firing = false; this.clearCombatProjectiles(); this.score += 8000; this.pushCallout('却月长明', PAL.gold); this.emit() }

  private updateEffects(): void {
    let live = 0
    for (const particle of this.particles) { particle.vx *= .96; particle.vy *= .96; particle.x += particle.vx; particle.y += particle.vy; particle.life++; if (particle.life < particle.max) this.particles[live++] = particle } this.particles.length = live
    live = 0; for (const ring of this.rings) { ring.r += (ring.max - ring.r) * .18 + 2; ring.life++; if (ring.life < 30 && ring.r < ring.max) this.rings[live++] = ring } this.rings.length = live
    live = 0; for (const trace of this.traces) { trace.life++; if (trace.life < trace.max) this.traces[live++] = trace } this.traces.length = live
    live = 0; for (const callout of this.callouts) { callout.life++; if (callout.life < callout.max) this.callouts[live++] = callout } this.callouts.length = live
  }
  private burst(x: number, y: number, color: string, count: number): void {
    const emitted = Math.min(count, Math.max(0, MAX_PARTICLES - this.particles.length))
    for (let i = 0; i < emitted; i++) { const a = i / Math.max(1, emitted) * Math.PI * 2 + this.tick % 7; const speed = 1.5 + i % 5; this.particles.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 0, max: 18 + i % 14, size: 2 + i % 4, color }) }
  }
  private pushTrace(trace: Trace): void { if (this.traces.length >= MAX_TRACES) this.traces.splice(0, this.traces.length - MAX_TRACES + 1); this.traces.push(trace) }
  private pushRing(ring: Ring): void { if (this.rings.length >= MAX_RINGS) this.rings.splice(0, this.rings.length - MAX_RINGS + 1); this.rings.push(ring) }
  private pushCallout(text: string, color: string): void { this.callouts.push({ text, life: 0, max: 66, color }) }
  private attackColor(): string { return this.attackModes.get(this.stats.attackForm)?.color ?? this.hero.accentColor }
  private distanceToSegmentSq(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number { const dx = x2 - x1; const dy = y2 - y1; const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy || 1))); const offsetX = px - (x1 + t * dx); const offsetY = py - (y1 + t * dy); return offsetX * offsetX + offsetY * offsetY }

  private render(): void {
    this.drawArena(); this.drawBase(); this.drawBarrier(); this.drawHero(); this.drawWingmen()
    for (const enemy of this.enemies) this.drawEnemy(enemy)
    this.drawContinuousLaser()
    this.drawBolts(); this.drawEnemyBolts(); this.drawUltimateSwords(); this.drawTraces(); this.drawRings(); this.drawParticles(); if (this.status === 'playing') this.drawAim(); this.drawCallouts()
  }
  private drawContinuousLaser(): void {
    if (this.status !== 'playing' || !this.firing || this.stats.attackForm !== 8) return
    const angle = Math.atan2(this.aimY - HERO.y, this.aimX - HERO.x)
    const maxEnd = { x: HERO.x + Math.cos(angle) * 1200, y: HERO.y + Math.sin(angle) * 1200 }
    const width = (6 + Math.min(4, this.stats.multishot)) * this.stats.projectileScale
    const end = this.firstLaserCollision(maxEnd, width).end
    const pulse = .86 + Math.sin(this.tick * .42) * .08
    const c = this.ctx; c.save(); c.lineCap = 'round'
    c.globalAlpha = .16; c.strokeStyle = this.attackColor(); c.lineWidth = width + 12; c.beginPath(); c.moveTo(HERO.x + Math.cos(angle) * 18, HERO.y + Math.sin(angle) * 18); c.lineTo(end.x, end.y); c.stroke()
    c.globalAlpha = pulse; c.lineWidth = width; c.stroke()
    c.globalAlpha = .95; c.strokeStyle = PAL.paper; c.lineWidth = Math.max(1.8, width * .24); c.stroke()
    c.restore()
  }
  private drawArena(): void {
    const c = this.ctx
    if (imageReady(this.battlefieldImage)) {
      c.drawImage(this.battlefieldImage, 0, 0, WIDTH, HEIGHT)
      c.fillStyle = 'rgba(5,17,20,.08)'; c.fillRect(0, 0, WIDTH, HEIGHT)
      c.fillStyle = 'rgba(106,25,29,.18)'; c.fillRect(WIDTH - 14, 0, 14, HEIGHT)
      return
    }
    c.fillStyle = 'rgb(6,17,22)'; c.fillRect(0, 0, WIDTH, HEIGHT)
    c.fillStyle = 'rgb(12,31,37)'; c.beginPath(); c.moveTo(0, 410); c.lineTo(190, 235); c.lineTo(322, 352); c.lineTo(518, 178); c.lineTo(690, 336); c.lineTo(882, 220); c.lineTo(1080, 388); c.lineTo(WIDTH, 250); c.lineTo(WIDTH, HEIGHT); c.lineTo(0, HEIGHT); c.closePath(); c.fill()
    c.fillStyle = PAL.portal; c.fillRect(WIDTH - 12, 0, 12, HEIGHT)
  }
  private drawBase(): void {
    const c = this.ctx; const pulse = 0.5 + 0.5 * Math.sin(this.tick * 0.08); c.fillStyle = `rgba(89,188,170,${0.15 + pulse * 0.12})`; c.beginPath(); c.arc(BASE.x, BASE.y, BASE.r + 13 + pulse * 4, 0, Math.PI * 2); c.fill()
    c.save(); c.translate(BASE.x, BASE.y); c.rotate(Math.PI / 4); c.fillStyle = 'rgb(40,105,99)'; c.fillRect(-18, -18, 36, 36); c.fillStyle = PAL.jade; c.fillRect(-13, -13, 26, 26); c.fillStyle = PAL.paper; c.fillRect(-6, -6, 12, 12); c.restore()
  }
  private drawBarrier(): void { if (!this.barrierUnlocked || this.barrierHp <= 0) return; const c = this.ctx; c.fillStyle = 'rgba(89,188,170,0.42)'; this.roundRect(BARRIER_X - 8, LANE_TOP + 18, 16, LANE_BOTTOM - LANE_TOP - 36, 8); c.fill(); c.strokeStyle = PAL.jade; c.lineWidth = 3; this.roundRect(BARRIER_X - 12, LANE_TOP + 14, 24, LANE_BOTTOM - LANE_TOP - 28, 12); c.stroke() }
  private drawHero(): void {
    if (this.drawHeroSprite()) return
    const c = this.ctx; const aimAngle = Math.atan2(this.aimY - HERO.y, this.aimX - HERO.x); const facing: -1 | 1 = Math.cos(aimAngle) < 0 ? -1 : 1
    const battleScale = Math.max(.64, Math.min(.9, Number(this.hero.visualProfile.battle_scale ?? .78))); const scale = .86 * battleScale * HERO_SPRITE_SIZE_MULTIPLIER
    const silhouette = this.hero.visualProfile.silhouette; const actionAim = this.heroAttackFrames > 0 ? this.heroAttackAngle : aimAngle
    const localAim = Math.max(-.92, Math.min(.92, Math.atan2(Math.sin(actionAim), Math.abs(Math.cos(actionAim)))))
    const attackPose = heroAttackPose(this.hero.attackKind, this.heroAttackFrames)
    const swingProgress = attackPose.progress
    c.save(); c.translate(HERO.x + attackPose.offsetX * facing, HERO.y + attackPose.offsetY); c.rotate(attackPose.rotation * facing); c.scale(facing * scale * attackPose.scaleX, scale * attackPose.scaleY); c.lineCap = 'round'; c.lineJoin = 'round'
    c.fillStyle = 'rgba(0,0,0,.44)'; c.beginPath(); c.ellipse(0, 19, 18, 5, 0, 0, Math.PI * 2); c.fill()

    if (silhouette === 'swordsman') {
      c.fillStyle = 'rgba(214,229,228,.16)'; c.beginPath(); c.moveTo(-7, -7); c.quadraticCurveTo(-24, 1, -22, 22); c.lineTo(13, 17); c.lineTo(10, -7); c.closePath(); c.fill()
      c.strokeStyle = this.hero.accentColor; c.lineWidth = 2; c.beginPath(); c.moveTo(-18, 15); c.quadraticCurveTo(3, 23, 25, 10); c.stroke()
    } else if (silhouette === 'general') {
      c.fillStyle = 'rgb(142,42,39)'; c.beginPath(); c.moveTo(-5, -8); c.quadraticCurveTo(25, 0, 25, 22); c.lineTo(2, 14); c.closePath(); c.fill()
    } else {
      c.fillStyle = 'rgba(43,141,155,.34)'; c.beginPath(); c.moveTo(-8, -6); c.lineTo(-24, 18); c.lineTo(7, 14); c.closePath(); c.fill()
    }

    c.strokeStyle = PAL.ink; c.lineWidth = 8; c.beginPath(); c.moveTo(-6, 7); c.lineTo(-8, 20); c.moveTo(6, 7); c.lineTo(8, 20); c.stroke()
    c.strokeStyle = this.hero.accentColor; c.lineWidth = 3; c.beginPath(); c.moveTo(-6, 10); c.lineTo(-8, 20); c.moveTo(6, 10); c.lineTo(8, 20); c.stroke()
    c.fillStyle = PAL.ink; this.roundRect(-12, -9, 24, 20, 5); c.fill(); c.fillStyle = this.hero.primaryColor; this.roundRect(-9.5, -7, 19, 16, 3); c.fill()
    c.fillStyle = this.hero.accentColor; c.beginPath(); c.moveTo(-12, -8); c.lineTo(-21, -3); c.lineTo(-13, 5); c.lineTo(-8, 0); c.closePath(); c.fill(); c.beginPath(); c.moveTo(12, -8); c.lineTo(21, -3); c.lineTo(13, 5); c.lineTo(8, 0); c.closePath(); c.fill()
    c.fillStyle = PAL.paper; c.beginPath(); c.moveTo(0, -5); c.lineTo(5, 1); c.lineTo(0, 8); c.lineTo(-5, 1); c.closePath(); c.fill(); c.strokeStyle = PAL.gold; c.lineWidth = 1.5; c.stroke()

    c.fillStyle = 'rgb(224,183,140)'; c.beginPath(); c.arc(0, -16, 8, 0, Math.PI * 2); c.fill(); c.fillStyle = PAL.ink
    if (silhouette === 'swordsman') {
      c.beginPath(); c.arc(2, -20, 10, Math.PI, Math.PI * 2); c.fill(); c.beginPath(); c.moveTo(-7, -20); c.quadraticCurveTo(-18, -11, -16, 1); c.lineTo(-8, -8); c.closePath(); c.fill(); c.beginPath(); c.arc(8, -22, 4, 0, Math.PI * 2); c.fill()
    } else {
      c.beginPath(); c.arc(0, -20, 8, Math.PI, Math.PI * 2); c.fill(); c.beginPath(); c.arc(4, -26, silhouette === 'general' ? 6 : 4.5, 0, Math.PI * 2); c.fill()
      if (silhouette === 'general') { c.fillStyle = this.hero.accentColor; c.beginPath(); c.moveTo(-7, -25); c.lineTo(0, -34); c.lineTo(7, -25); c.lineTo(4, -20); c.lineTo(-4, -20); c.closePath(); c.fill() }
    }
    c.fillStyle = PAL.ink; c.fillRect(-5.5, -17, 3.5, 1.3); c.fillRect(2.2, -17, 3.5, 1.3); c.beginPath(); c.arc(-3.2, -15, .8, 0, Math.PI * 2); c.arc(3.2, -15, .8, 0, Math.PI * 2); c.fill()

    if (silhouette === 'swordsman') {
      const eased = 1 - Math.pow(1 - swingProgress, 3); const weaponAngle = this.heroAttackFrames > 0 ? localAim - 1.15 + eased * 2.35 : localAim - .16
      if (this.heroAttackFrames > 0) {
        c.globalAlpha = .17 + Math.sin(Math.PI * swingProgress) * .22; c.strokeStyle = this.hero.accentColor; c.lineWidth = 12; c.beginPath(); c.arc(4, -1, 43, localAim - 1.28, localAim + .98); c.stroke()
        c.globalAlpha = .82; c.strokeStyle = PAL.paper; c.lineWidth = 2; c.beginPath(); c.arc(4, -1, 43, localAim - 1.18, localAim + .88); c.stroke(); c.globalAlpha = 1
      }
      c.save(); c.translate(5, -2); c.rotate(weaponAngle); c.strokeStyle = PAL.ink; c.lineWidth = 8; c.beginPath(); c.moveTo(0, 0); c.lineTo(15, 0); c.stroke(); c.strokeStyle = this.hero.accentColor; c.lineWidth = 4; c.stroke()
      c.strokeStyle = PAL.gold; c.lineWidth = 3; c.beginPath(); c.moveTo(12, -6); c.lineTo(12, 6); c.stroke(); c.strokeStyle = PAL.paper; c.lineWidth = 4; c.beginPath(); c.moveTo(15, 0); c.lineTo(49, 0); c.stroke(); c.strokeStyle = this.hero.accentColor; c.lineWidth = 1.5; c.beginPath(); c.moveTo(20, 0); c.lineTo(50, 0); c.stroke(); c.fillStyle = PAL.paper; c.beginPath(); c.moveTo(54, 0); c.lineTo(47, -4); c.lineTo(47, 4); c.closePath(); c.fill(); c.restore()
    } else if (silhouette === 'engineer') {
      const recoil = this.heroAttackFrames > 0 ? Math.sin(Math.PI * swingProgress) * 5 : 0; c.strokeStyle = PAL.ink; c.lineWidth = 8; c.beginPath(); c.moveTo(7, -1); c.lineTo(24 - recoil, -5); c.stroke(); c.strokeStyle = this.hero.accentColor; c.lineWidth = 5; c.stroke(); c.fillStyle = PAL.ink; this.roundRect(16 - recoil, -10, 18, 11, 3); c.fill(); c.fillStyle = this.hero.accentColor; this.roundRect(19 - recoil, -8, 14, 7, 2); c.fill(); c.fillStyle = PAL.paper; c.fillRect(30 - recoil, -6, 6, 3)
    } else {
      c.strokeStyle = PAL.ink; c.lineWidth = 7; c.beginPath(); c.moveTo(-8, 1); c.lineTo(-29, -6); c.stroke(); c.strokeStyle = this.hero.accentColor; c.lineWidth = 3; c.stroke(); c.strokeStyle = PAL.paper; c.lineWidth = 2; c.beginPath(); c.moveTo(-28, -7); c.lineTo(-42, -11); c.stroke(); c.fillStyle = this.hero.accentColor; c.beginPath(); c.moveTo(-43, -11); c.lineTo(-36, -15); c.lineTo(-38, -7); c.closePath(); c.fill()
    }
    c.restore()
  }
  private drawHeroSprite(): boolean {
    if (!imageReady(this.heroAtlasImage)) return false
    const c = this.ctx
    const frame = HERO_SPRITE_FRAMES[this.hero.attackKind]
    const aimAngle = Math.atan2(this.aimY - HERO.y, this.aimX - HERO.x)
    const facing = Math.cos(aimAngle) < 0 ? -1 : 1
    const battleScale = Math.max(.64, Math.min(.9, Number(this.hero.visualProfile.battle_scale ?? .78)))
    const pose = heroAttackPose(this.hero.attackKind, this.heroAttackFrames)
    const targetHeight = HERO_SPRITE_BASE_HEIGHT * HERO_SPRITE_SIZE_MULTIPLIER * (battleScale / .78)
    const targetWidth = targetHeight * frame.width / frame.height

    c.save()
    c.translate(HERO.x, HERO.y)
    c.fillStyle = 'rgba(2,8,9,.5)'; c.beginPath(); c.ellipse(0, 14, 17, 4.5, 0, 0, Math.PI * 2); c.fill()
    c.globalAlpha = pose.active ? .12 + pose.trailAlpha * .16 : .08
    c.fillStyle = this.hero.accentColor; c.beginPath(); c.arc(0, -7, 25 + pose.trailAlpha * 5, 0, Math.PI * 2); c.fill()
    c.restore()

    c.save()
    c.translate(HERO.x + pose.offsetX * facing, HERO.y + pose.offsetY)
    c.scale(facing, 1)
    c.rotate(pose.rotation)
    c.scale(pose.scaleX, pose.scaleY)
    if (pose.trailAlpha > .08) {
      c.save()
      c.translate(-15 * pose.trailAlpha, 0)
      c.globalAlpha = .13 + pose.trailAlpha * .16
      c.shadowColor = this.hero.accentColor
      c.shadowBlur = 12
      c.drawImage(
        this.heroAtlasImage,
        frame.x, frame.y, frame.width, frame.height,
        -targetWidth / 2, 14 - targetHeight, targetWidth, targetHeight,
      )
      c.restore()
    }
    c.globalAlpha = 1
    c.drawImage(
      this.heroAtlasImage,
      frame.x, frame.y, frame.width, frame.height,
      -targetWidth / 2, 14 - targetHeight, targetWidth, targetHeight,
    )
    if (pose.active && this.hero.attackKind === 'sword') {
      c.globalAlpha = .28 + pose.trailAlpha * .58; c.strokeStyle = this.hero.accentColor; c.lineWidth = 7
      c.beginPath(); c.arc(4, -8, 39, -.98, .82); c.stroke()
      c.globalAlpha = .72 + pose.trailAlpha * .25; c.strokeStyle = PAL.paper; c.lineWidth = 1.7; c.stroke()
    } else if (pose.active && this.hero.attackKind === 'laser') {
      const muzzleX = targetWidth * .49
      c.globalAlpha = .28 + pose.trailAlpha * .66; c.fillStyle = this.hero.accentColor; c.beginPath(); c.arc(muzzleX, -10, 10 + pose.trailAlpha * 7, 0, Math.PI * 2); c.fill()
      c.globalAlpha = .95; c.fillStyle = PAL.paper; c.beginPath(); c.arc(muzzleX, -10, 3.5 + pose.trailAlpha * 3, 0, Math.PI * 2); c.fill()
      c.globalAlpha = .25 + pose.trailAlpha * .45; c.strokeStyle = this.hero.accentColor; c.lineWidth = 2
      c.beginPath(); c.moveTo(-targetWidth * .5, -2); c.lineTo(-targetWidth * .82, -7); c.moveTo(-targetWidth * .45, 4); c.lineTo(-targetWidth * .72, 8); c.stroke()
    } else if (pose.active) {
      c.globalAlpha = .24 + pose.trailAlpha * .58; c.strokeStyle = this.hero.accentColor; c.lineWidth = 8
      c.beginPath(); c.arc(11, -7, 34, -.92, .9); c.stroke()
      c.globalAlpha = .72 + pose.trailAlpha * .22; c.strokeStyle = PAL.paper; c.lineWidth = 1.6; c.stroke()
      c.globalAlpha = .22 + pose.trailAlpha * .48; c.strokeStyle = PAL.gold; c.lineWidth = 2
      c.beginPath(); c.moveTo(-16, -23); c.lineTo(-33, -30); c.moveTo(-19, -9); c.lineTo(-40, -10); c.stroke()
    }
    c.restore()
    return true
  }
  private drawEnemy(enemy: Enemy): void {
    if (this.drawEnemySprite(enemy)) {
      this.drawEnemyHp(enemy)
      this.drawEnemyBadges(enemy)
      return
    }
    const category = enemyVisualCategory(enemy.visualForm, enemy.kind)
    if (category === 'creature') {
      this.drawCreatureEnemy(enemy)
      this.drawEnemyHp(enemy)
      this.drawEnemyBadges(enemy)
      return
    }
    if (category === 'demon') {
      this.drawDemonEnemy(enemy)
      this.drawEnemyHp(enemy)
      this.drawEnemyBadges(enemy)
      return
    }
    const c = this.ctx; const role = getEnemyFigureRole(enemy.id, enemy.kind); const scale = (enemy.kind === 'boss' ? Math.max(1.45, enemy.r / 30) : Math.max(0.76, enemy.r / 21)) * enemy.scaleMul; c.save(); c.translate(enemy.x, enemy.y); c.scale(-scale, scale)
    if (enemy.raging) { c.fillStyle = 'rgba(245,45,48,.24)'; c.beginPath(); c.arc(0, -2, 25 + Math.sin(this.tick * .16) * 3, 0, Math.PI * 2); c.fill() }
    c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.ellipse(0, 15, 12, 4, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = PAL.ink; c.lineWidth = 6; c.beginPath(); c.moveTo(-4, 6); c.lineTo(-5, 15); c.moveTo(4, 6); c.lineTo(5, 15); c.stroke(); c.fillStyle = enemy.hitFlash ? PAL.white : enemy.raging ? PAL.rage : enemy.color; this.roundRect(-9, -7, 18, 17, 4); c.fill()
    c.fillStyle = enemy.hitFlash ? PAL.white : 'rgb(215,172,132)'; c.beginPath(); c.arc(0, -12, 7, 0, Math.PI * 2); c.fill(); c.fillStyle = PAL.ink; c.beginPath(); c.arc(0, -15, 7, Math.PI, Math.PI * 2); c.fill(); c.strokeStyle = enemy.raging ? PAL.rageCore : enemy.accent; c.lineWidth = 3
    if (role === 'shieldbearer') { c.fillStyle = enemy.accent; this.roundRect(-22, -4, 12, 19, 3); c.fill() }
    else if (role === 'archer') { c.beginPath(); c.arc(-17, 1, 9, Math.PI * .55, Math.PI * 1.45); c.stroke(); c.beginPath(); c.moveTo(-17, -8); c.lineTo(-17, 10); c.stroke() }
    else if (role === 'mystic') { c.lineWidth = 5; c.beginPath(); c.moveTo(-17, -12); c.lineTo(-17, 15); c.stroke(); c.beginPath(); c.arc(-17, -14, 4, 0, Math.PI * 2); c.stroke() }
    else { c.lineWidth = 4; c.beginPath(); c.moveTo(-27, -2); c.lineTo(17, 5); c.stroke() }
    if (role === 'warlord') { c.fillStyle = enemy.accent; c.beginPath(); c.moveTo(-8, -16); c.lineTo(0, -24); c.lineTo(8, -16); c.fill(); c.fillStyle = enemy.color; c.fillRect(10, -17, 19, 14) }
    c.restore(); this.drawEnemyHp(enemy); this.drawEnemyBadges(enemy)
  }
  private drawEnemySprite(enemy: Enemy): boolean {
    const generatedBossIndex = enemy.kind === 'boss' ? BOSS_SPRITE_INDEX.get(enemy.id) : undefined
    const image = generatedBossIndex === undefined ? this.monsterAtlasImage : this.bossAtlasImage
    if (!imageReady(image)) return false
    const c = this.ctx
    const frame = generatedBossIndex === undefined
      ? MONSTER_SPRITE_FRAMES[enemySpriteFrameIndex(enemy.id, enemy.visualForm, enemy.kind)]
      : BOSS_SPRITE_FRAMES[generatedBossIndex]
    const targetHeight = (enemy.kind === 'boss' ? Math.max(132, enemy.r * 3.65) : Math.max(62, enemy.r * 3.15)) * enemy.scaleMul
    const targetWidth = targetHeight * frame.width / frame.height
    const hovering = Math.sin(this.tick * .045 + enemy.motionPhase) * (enemy.behavior === 'teleport' ? 3 : 1.1)

    c.save()
    c.translate(enemy.x, enemy.y + hovering)
    c.fillStyle = 'rgba(2,7,8,.52)'; c.beginPath(); c.ellipse(0, enemy.kind === 'boss' ? 28 : 19, targetWidth * .28, enemy.kind === 'boss' ? 8 : 5, 0, 0, Math.PI * 2); c.fill()
    if (enemy.elite || enemy.raging || enemy.kind === 'boss') {
      c.globalAlpha = enemy.raging ? .3 : enemy.kind === 'boss' ? .19 : .13
      c.fillStyle = enemy.raging ? PAL.rage : enemy.accent
      c.beginPath(); c.arc(0, -targetHeight * .34, targetHeight * (enemy.kind === 'boss' ? .45 : .38) + Math.sin(this.tick * .16) * 3, 0, Math.PI * 2); c.fill()
      c.globalAlpha = 1
    }
    if (enemy.hitFlash > 0) {
      c.shadowColor = PAL.paper
      c.shadowBlur = 18
      c.globalAlpha = .92
    }
    c.drawImage(
      image,
      frame.x, frame.y, frame.width, frame.height,
      -targetWidth / 2, (enemy.kind === 'boss' ? 30 : 22) - targetHeight, targetWidth, targetHeight,
    )
    c.shadowBlur = 0
    c.globalAlpha = 1
    c.strokeStyle = enemy.raging ? PAL.rageCore : enemy.accent
    c.globalAlpha = enemy.elite || enemy.kind === 'boss' ? .72 : .34
    c.lineWidth = enemy.kind === 'boss' ? 3 : 2
    c.beginPath(); c.ellipse(0, enemy.kind === 'boss' ? 28 : 19, targetWidth * .25, enemy.kind === 'boss' ? 7 : 4, 0, 0, Math.PI * 2); c.stroke()
    c.restore()
    return true
  }
  private drawDemonEnemy(enemy: Enemy): void {
    const c = this.ctx
    const scale = (enemy.kind === 'boss' ? Math.max(1.48, enemy.r / 30) : Math.max(.78, enemy.r / 21)) * enemy.scaleMul
    const color = enemy.hitFlash ? PAL.white : enemy.raging ? PAL.rage : enemy.color
    const accent = enemy.hitFlash ? PAL.white : enemy.raging ? PAL.rageCore : enemy.accent
    const bulky = enemy.visualForm.includes('ogre')
    const crowned = enemy.visualForm.includes('queen')
    const oracle = enemy.visualForm.includes('archdemon')
    c.save(); c.translate(enemy.x, enemy.y); c.scale(-scale, scale); c.lineCap = 'round'; c.lineJoin = 'round'
    if (enemy.raging) { c.globalAlpha = .24; c.fillStyle = PAL.rage; c.beginPath(); c.arc(0, -2, 31 + Math.sin(this.tick * .16) * 4, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1 }
    c.fillStyle = 'rgba(0,0,0,.44)'; c.beginPath(); c.ellipse(0, 17, bulky ? 20 : 15, 5, 0, 0, Math.PI * 2); c.fill()
    c.strokeStyle = PAL.ink; c.lineWidth = bulky ? 9 : 7; c.beginPath(); c.moveTo(-7, 7); c.lineTo(-11, 19); c.moveTo(7, 7); c.lineTo(12, 19); c.stroke()
    c.fillStyle = color; c.beginPath(); c.moveTo(-15, 10); c.quadraticCurveTo(-18, -10, -9, -18); c.lineTo(9, -18); c.quadraticCurveTo(19, -8, 15, 11); c.closePath(); c.fill()
    c.fillStyle = accent; c.beginPath(); c.ellipse(0, -20, bulky ? 12 : 9, bulky ? 10 : 9, 0, 0, Math.PI * 2); c.fill()
    c.strokeStyle = accent; c.lineWidth = bulky ? 5 : 4
    c.beginPath(); c.moveTo(-6, -27); c.quadraticCurveTo(-18, -37, -23, -24); c.moveTo(6, -27); c.quadraticCurveTo(18, -37, 23, -24); c.stroke()
    c.fillStyle = PAL.ink; c.beginPath(); c.moveTo(-7, -21); c.lineTo(-2, -23); c.lineTo(-3, -19); c.closePath(); c.fill(); c.beginPath(); c.moveTo(7, -21); c.lineTo(2, -23); c.lineTo(3, -19); c.closePath(); c.fill()
    c.fillStyle = PAL.paper; c.beginPath(); c.arc(-4, -21, 1.4, 0, Math.PI * 2); c.arc(4, -21, 1.4, 0, Math.PI * 2); c.fill()
    c.strokeStyle = color; c.lineWidth = bulky ? 7 : 5; c.beginPath(); c.moveTo(13, 2); c.quadraticCurveTo(29, -2, 31, 14); c.quadraticCurveTo(35, 7, 41, 8); c.stroke()
    c.strokeStyle = accent; c.lineWidth = 4
    if (enemy.visualForm.includes('lancer')) { c.beginPath(); c.moveTo(-28, -8); c.lineTo(26, 8); c.stroke(); c.fillStyle = accent; c.beginPath(); c.moveTo(-31, -9); c.lineTo(-21, -15); c.lineTo(-23, -5); c.closePath(); c.fill() }
    else if (enemy.visualForm.includes('mirror')) { c.fillStyle = accent; c.beginPath(); c.moveTo(-29, -10); c.lineTo(-15, -15); c.lineTo(-12, 9); c.lineTo(-24, 16); c.lineTo(-33, 5); c.closePath(); c.fill(); c.strokeStyle = PAL.paper; c.lineWidth = 2; c.stroke() }
    else if (enemy.visualForm.includes('sunfire')) { c.beginPath(); c.arc(-20, 0, 12, Math.PI * .55, Math.PI * 1.45); c.stroke(); c.beginPath(); c.moveTo(-20, -11); c.lineTo(-20, 12); c.stroke() }
    else if (enemy.visualForm.includes('drum')) { c.fillStyle = accent; c.beginPath(); c.arc(-22, 0, 12, 0, Math.PI * 2); c.fill(); c.strokeStyle = PAL.ink; c.lineWidth = 3; c.stroke(); c.beginPath(); c.moveTo(-8, -5); c.lineTo(-29, -15); c.stroke() }
    else { c.beginPath(); c.moveTo(-20, -13); c.lineTo(-20, 14); c.stroke(); c.beginPath(); c.arc(-20, -15, 5, 0, Math.PI * 2); c.stroke() }
    if (crowned) { c.fillStyle = accent; c.beginPath(); c.moveTo(-11, -29); c.lineTo(-6, -42); c.lineTo(0, -33); c.lineTo(7, -43); c.lineTo(12, -28); c.closePath(); c.fill() }
    if (oracle) {
      c.strokeStyle = accent; c.lineWidth = 2.5
      for (let index = 0; index < 5; index++) {
        const angle = -Math.PI * .75 + index * Math.PI * .375
        c.beginPath(); c.arc(Math.cos(angle) * 24, -13 + Math.sin(angle) * 19, 3, 0, Math.PI * 2); c.stroke()
      }
    }
    c.restore()
  }
  private drawCreatureEnemy(enemy: Enemy): void {
    const c = this.ctx; const scale = (enemy.kind === 'boss' ? Math.max(1.42, enemy.r / 30) : Math.max(.74, enemy.r / 21)) * enemy.scaleMul; const color = enemy.hitFlash ? PAL.white : enemy.raging ? PAL.rage : enemy.color; const accent = enemy.hitFlash ? PAL.white : enemy.raging ? PAL.rageCore : enemy.accent
    c.save(); c.translate(enemy.x, enemy.y); c.scale(-scale, scale); c.lineCap = 'round'; c.lineJoin = 'round'; c.fillStyle = 'rgba(0,0,0,.42)'; c.beginPath(); c.ellipse(0, 15, 17, 4.5, 0, 0, Math.PI * 2); c.fill()
    if (enemy.visualForm === 'ember_sprite' || enemy.visualForm === 'frost_spirit' || enemy.visualForm === 'blade_wraith') {
      c.fillStyle = color; c.beginPath(); c.moveTo(-13, 9); c.quadraticCurveTo(-2, -22, 13, 5); c.quadraticCurveTo(5, 3, 8, 18); c.lineTo(0, 11); c.lineTo(-8, 18); c.closePath(); c.fill(); c.fillStyle = accent; c.beginPath(); c.moveTo(-5, 4); c.quadraticCurveTo(0, -10, 6, 4); c.lineTo(2, 11); c.closePath(); c.fill(); c.fillStyle = PAL.ink; c.fillRect(-5, -1, 3, 2); c.fillRect(3, -1, 3, 2)
      if (enemy.visualForm === 'blade_wraith') { c.strokeStyle = accent; c.lineWidth = 3; c.beginPath(); c.moveTo(-11, 3); c.lineTo(-25, -5); c.moveTo(10, 4); c.lineTo(24, -4); c.stroke() }
    } else if (enemy.visualForm === 'venom_scorpion' || enemy.visualForm === 'crystal_spider' || enemy.visualForm === 'void_beetle') {
      c.strokeStyle = accent; c.lineWidth = 3; for (const side of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-3 + i * 5, 3); c.lineTo(side * (15 + i * 2), 9 + i * 2); c.lineTo(side * (20 + i * 2), 14); c.stroke() }
      c.fillStyle = color; c.beginPath(); c.ellipse(0, 2, 13, 10, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = accent; c.beginPath(); c.ellipse(-11, 1, 7, 6, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = accent; c.lineWidth = 4
      if (enemy.visualForm === 'venom_scorpion') { c.beginPath(); c.moveTo(10, 0); c.bezierCurveTo(26, -6, 20, -22, 9, -18); c.stroke(); c.fillStyle = accent; c.beginPath(); c.moveTo(9, -18); c.lineTo(15, -24); c.lineTo(16, -15); c.fill() }
      else if (enemy.visualForm === 'void_beetle') { c.strokeStyle = PAL.ink; c.beginPath(); c.moveTo(0, -8); c.lineTo(0, 11); c.stroke(); c.beginPath(); c.moveTo(-12, -2); c.quadraticCurveTo(0, -14, 12, -2); c.stroke() }
    } else if (enemy.visualForm === 'thunder_bird') {
      c.fillStyle = color; c.beginPath(); c.moveTo(0, -4); c.lineTo(-28, -15); c.lineTo(-17, 3); c.lineTo(-31, 9); c.lineTo(-7, 12); c.lineTo(0, 7); c.closePath(); c.fill(); c.beginPath(); c.moveTo(0, -4); c.lineTo(28, -15); c.lineTo(17, 3); c.lineTo(31, 9); c.lineTo(7, 12); c.lineTo(0, 7); c.closePath(); c.fill(); c.fillStyle = accent; c.beginPath(); c.moveTo(-5, -3); c.lineTo(13, -8); c.lineTo(8, 2); c.closePath(); c.fill(); c.strokeStyle = accent; c.lineWidth = 2; c.beginPath(); c.moveTo(-22, -7); c.lineTo(-12, 1); c.moveTo(22, -7); c.lineTo(12, 1); c.stroke()
    } else if (enemy.visualForm === 'plague_rat' || enemy.visualForm === 'lava_hound' || enemy.visualForm === 'shadow_rider') {
      c.strokeStyle = PAL.ink; c.lineWidth = 6; c.beginPath(); c.moveTo(-8, 8); c.lineTo(-10, 17); c.moveTo(8, 8); c.lineTo(10, 17); c.stroke(); c.fillStyle = color; c.beginPath(); c.ellipse(0, 2, 18, 10, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.moveTo(-18, -1); c.lineTo(-29, -9); c.lineTo(-28, 7); c.closePath(); c.fill(); c.fillStyle = accent; c.beginPath(); c.moveTo(-28, -9); c.lineTo(-22, -15); c.lineTo(-18, -5); c.fill(); c.strokeStyle = accent; c.lineWidth = 3; c.beginPath(); c.moveTo(17, 2); c.bezierCurveTo(31, 3, 31, 14, 42, 10); c.stroke(); c.fillStyle = PAL.ink; c.fillRect(-25, -3, 3, 3)
      if (enemy.visualForm === 'shadow_rider') { c.fillStyle = accent; this.roundRect(-4, -19, 9, 16, 3); c.fill(); c.beginPath(); c.arc(0, -24, 5, 0, Math.PI * 2); c.fill() }
      if (enemy.visualForm === 'lava_hound') { c.strokeStyle = accent; c.lineWidth = 3; c.beginPath(); c.moveTo(-8, -7); c.lineTo(-3, 5); c.moveTo(3, -7); c.lineTo(8, 5); c.stroke() }
    } else if (enemy.visualForm === 'moon_beast') {
      c.strokeStyle = PAL.ink; c.lineWidth = 8; c.beginPath(); c.moveTo(-12, 7); c.lineTo(-15, 20); c.moveTo(9, 7); c.lineTo(13, 20); c.stroke()
      c.fillStyle = color; c.beginPath(); c.ellipse(2, 1, 22, 13, -.08, 0, Math.PI * 2); c.fill()
      c.beginPath(); c.moveTo(-17, -3); c.lineTo(-33, -13); c.lineTo(-31, 5); c.closePath(); c.fill()
      c.strokeStyle = accent; c.lineWidth = 4; c.beginPath(); c.arc(-29, -11, 12, Math.PI * .92, Math.PI * 1.72); c.stroke()
      c.beginPath(); c.arc(-20, -14, 10, Math.PI * 1.08, Math.PI * 1.82); c.stroke()
      c.strokeStyle = color; c.lineWidth = 6; c.beginPath(); c.moveTo(22, 0); c.quadraticCurveTo(38, -8, 43, 5); c.stroke()
      c.fillStyle = accent; c.beginPath(); c.arc(-27, -4, 2.5, 0, Math.PI * 2); c.fill()
      c.strokeStyle = accent; c.lineWidth = 3; c.beginPath(); c.moveTo(-17, 1); c.lineTo(-5, -5); c.lineTo(6, 2); c.lineTo(17, -4); c.stroke()
    } else if (enemy.visualForm === 'stone_golem' || enemy.visualForm === 'abyss_golem' || enemy.visualForm === 'storm_titan') {
      c.strokeStyle = PAL.ink; c.lineWidth = 8; c.beginPath(); c.moveTo(-8, 7); c.lineTo(-10, 20); c.moveTo(8, 7); c.lineTo(10, 20); c.stroke(); c.fillStyle = color; this.roundRect(-15, -9, 30, 24, 4); c.fill(); c.fillStyle = accent; this.roundRect(-10, -20, 20, 14, 3); c.fill(); c.strokeStyle = color; c.lineWidth = 9; c.beginPath(); c.moveTo(-14, -3); c.lineTo(-25, 9); c.moveTo(14, -3); c.lineTo(25, 9); c.stroke(); c.strokeStyle = accent; c.lineWidth = 2; c.beginPath(); c.moveTo(-9, 1); c.lineTo(1, 9); c.lineTo(10, -1); c.stroke(); c.fillStyle = PAL.ink; c.fillRect(-6, -15, 4, 3); c.fillRect(3, -15, 4, 3)
      if (enemy.visualForm === 'storm_titan') { c.strokeStyle = accent; c.lineWidth = 3; c.beginPath(); c.moveTo(-18, -12); c.lineTo(-8, -25); c.lineTo(0, -18); c.lineTo(9, -29); c.lineTo(18, -13); c.stroke() }
    } else if (enemy.visualForm === 'astral_dragon' || enemy.visualForm === 'moon_tyrant_dragon') {
      c.strokeStyle = color; c.lineWidth = 14; c.beginPath(); c.moveTo(30, 11); c.bezierCurveTo(12, -7, -8, 20, -25, 0); c.bezierCurveTo(-39, -15, -33, -26, -20, -23); c.stroke(); c.fillStyle = color; c.beginPath(); c.moveTo(-20, -31); c.lineTo(-38, -24); c.lineTo(-31, -10); c.lineTo(-14, -13); c.closePath(); c.fill(); c.fillStyle = accent; c.beginPath(); c.moveTo(-30, -25); c.lineTo(-40, -35); c.lineTo(-26, -30); c.fill(); c.beginPath(); c.moveTo(-18, -28); c.lineTo(-12, -39); c.lineTo(-12, -25); c.fill(); c.strokeStyle = accent; c.lineWidth = 3; for (let x = -8; x < 29; x += 9) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 4, -8); c.stroke() } c.fillStyle = PAL.paper; c.fillRect(-31, -24, 3, 3)
      if (enemy.visualForm === 'moon_tyrant_dragon') {
        c.strokeStyle = PAL.rageCore; c.lineWidth = 3; c.beginPath(); c.arc(-25, -25, 16, Math.PI * .18, Math.PI * 1.82); c.stroke()
        c.fillStyle = PAL.rage; c.beginPath(); c.moveTo(-12, -29); c.lineTo(-2, -45); c.lineTo(4, -27); c.closePath(); c.fill()
      }
    }
    c.restore()
  }
  private drawEnemyHp(enemy: Enemy): void {
    if (enemy.hp >= enemy.maxHp || enemy.hp <= 0) return
    const c = this.ctx; const width = enemy.r * (enemy.kind === 'boss' ? 2.6 : 2); c.fillStyle = 'rgba(5,12,11,.72)'; c.fillRect(enemy.x - width / 2, enemy.y - enemy.r - 15, width, 7); c.fillStyle = enemy.raging ? PAL.rage : enemy.kind === 'boss' ? PAL.gold : PAL.hp; c.fillRect(enemy.x - width / 2, enemy.y - enemy.r - 15, width * enemy.hp / enemy.maxHp, 7)
  }
  private drawEnemyBadges(enemy: Enemy): void {
    if (!enemy.elite && !enemy.raging) return
    const c = this.ctx; c.save(); c.textAlign = 'center'; c.font = 'bold 10px "PingFang SC", sans-serif'
    const labels = enemy.raging ? ['红怒', ...enemy.affixes.slice(0, 2).map((id) => ELITE_AFFIX_LABELS.get(id) ?? id)] : enemy.affixes.slice(0, 3).map((id) => ELITE_AFFIX_LABELS.get(id) ?? id)
    const text = labels.join(' · '); const y = enemy.y - enemy.r - 23; const width = Math.max(34, c.measureText(text).width + 12)
    c.fillStyle = enemy.raging ? 'rgba(116,13,20,.9)' : 'rgba(36,28,18,.88)'; this.roundRect(enemy.x - width / 2, y - 10, width, 15, 4); c.fill()
    c.fillStyle = enemy.raging ? PAL.rageCore : PAL.elite; c.fillText(text, enemy.x, y + 1); c.restore()
  }
  private drawWingmen(): void {
    this.wingmen.forEach((wing, index) => {
      const c = this.ctx; const p = this.wingPos(wing, index); const partner = wing.partner; const element = companionElement(partner); const attacking = wing.cd < 5
      if (imageReady(this.spiritGuardiansAtlasImage)) {
        const frame = SPIRIT_GUARDIAN_FRAMES[element]
        const targetHeight = 98
        const targetWidth = targetHeight * frame.width / frame.height
        const guardPulse = wing.guardCd > this.companionGuardCooldown(element) - 9
        const lean = attacking ? -.11 : Math.sin(this.tick * .045 + index) * .018
        const float = Math.sin(this.tick * .07 + index * 1.4) * 1.8
        c.save(); c.translate(p.x, p.y + float)
        c.fillStyle = 'rgba(2,8,9,.48)'; c.beginPath(); c.ellipse(0, 20, targetWidth * .27, 4.5, 0, 0, Math.PI * 2); c.fill()
        c.globalAlpha = attacking ? .2 : .1; c.fillStyle = partner.accent; c.beginPath(); c.arc(0, -9, attacking ? 29 : 24, 0, Math.PI * 2); c.fill()
        if (guardPulse) {
          c.globalAlpha = .78; c.strokeStyle = partner.accent; c.lineWidth = 2.5
          c.beginPath(); c.arc(0, -8, 30 + (this.tick % 8) * 1.4, 0, Math.PI * 2); c.stroke()
          c.globalAlpha = .92; c.fillStyle = PAL.paper; c.font = 'bold 10px "STKaiti", serif'; c.textAlign = 'center'; c.fillText(companionElementLabel(element), 0, -38)
        }
        c.globalAlpha = 1; c.rotate(lean)
        if (attacking) {
          c.save(); c.translate(-7, 0); c.globalAlpha = .18; c.shadowColor = partner.accent; c.shadowBlur = 14
          c.drawImage(this.spiritGuardiansAtlasImage!, frame.x, frame.y, frame.width, frame.height, -targetWidth / 2, 22 - targetHeight, targetWidth, targetHeight)
          c.restore()
        }
        c.drawImage(this.spiritGuardiansAtlasImage!, frame.x, frame.y, frame.width, frame.height, -targetWidth / 2, 22 - targetHeight, targetWidth, targetHeight)
        c.globalAlpha = attacking ? .9 : .42; c.strokeStyle = partner.accent; c.lineWidth = attacking ? 2.5 : 1.5
        c.beginPath(); c.ellipse(0, 20, targetWidth * .24, 3.6, 0, 0, Math.PI * 2); c.stroke()
        c.restore()
        return
      }

      const archetype = companionArchetype(partner)
      c.save(); c.translate(p.x, p.y); c.scale(.66, .66); c.lineCap = 'round'; c.lineJoin = 'round'
      c.fillStyle = 'rgba(0,0,0,.44)'; c.beginPath(); c.ellipse(0, 19, 15, 4, 0, 0, Math.PI * 2); c.fill()
      c.globalAlpha = attacking ? .28 : .11; c.fillStyle = partner.accent; c.beginPath(); c.arc(0, -2, attacking ? 27 : 21, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1
      c.fillStyle = partner.color; c.beginPath(); c.moveTo(-11, -6); c.quadraticCurveTo(-17, 7, -13, 19); c.lineTo(13, 19); c.quadraticCurveTo(17, 7, 11, -6); c.closePath(); c.fill()
      c.fillStyle = partner.accent; c.beginPath(); c.moveTo(-11, -7); c.lineTo(-20, 2); c.lineTo(-12, 8); c.lineTo(-6, 1); c.closePath(); c.fill()
      c.beginPath(); c.moveTo(11, -7); c.lineTo(20, 2); c.lineTo(12, 8); c.lineTo(6, 1); c.closePath(); c.fill()
      c.strokeStyle = PAL.ink; c.lineWidth = 7; c.beginPath(); c.moveTo(-5, 14); c.lineTo(-7, 23); c.moveTo(5, 14); c.lineTo(7, 23); c.stroke()
      c.fillStyle = PAL.paper; c.beginPath(); c.arc(0, -14, 8, 0, Math.PI * 2); c.fill(); c.fillStyle = PAL.ink; c.beginPath(); c.arc(0, -18, 8.5, Math.PI, Math.PI * 2); c.fill()
      c.strokeStyle = partner.accent; c.lineWidth = archetype === 'guardian' ? 6 : 4; c.beginPath(); c.moveTo(10, 4); c.lineTo(30, attacking ? -5 : 3); c.stroke()
      c.restore()
    })
  }
  private drawBolts(): void {
    const c = this.ctx; const skillColor = this.attackColor()
    for (const b of this.bolts) { const angle = Math.atan2(b.vy, b.vx); const color = b.kind === 'skill' ? skillColor : b.kind === 'wingman' ? PAL.wing : PAL.jade; const s = Math.max(.55, b.r / (b.form === 0 ? 11 : b.form === 2 ? 24 : b.form === 6 ? 8 : 4.5)); c.save(); c.translate(b.x, b.y); c.rotate(angle); c.scale(s, s); c.strokeStyle = color; c.fillStyle = color; c.lineWidth = 3
      if (b.form === 0) { c.globalAlpha = .65; c.beginPath(); c.ellipse(0, 0, 15, 7, 0, -1.1, 1.1); c.stroke(); c.globalAlpha = 1; c.lineWidth = 1.5; c.strokeStyle = PAL.paper; c.stroke() }
      else if (b.form === 2) {
        c.globalAlpha = .16; c.fillStyle = color; c.beginPath(); c.moveTo(-42, -8); c.quadraticCurveTo(2, -31, 51, 0); c.quadraticCurveTo(4, 15, -42, 8); c.quadraticCurveTo(-25, 0, -42, -8); c.fill()
        c.globalAlpha = .82; c.beginPath(); c.moveTo(-34, -4); c.quadraticCurveTo(6, -22, 47, 0); c.quadraticCurveTo(7, 9, -34, 4); c.quadraticCurveTo(-20, 0, -34, -4); c.fill()
        c.globalAlpha = 1; c.fillStyle = PAL.paper; c.beginPath(); c.moveTo(-27, -1.4); c.quadraticCurveTo(12, -8, 52, 0); c.quadraticCurveTo(10, 3.2, -27, 1.4); c.closePath(); c.fill()
        c.strokeStyle = color; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-29, -3); c.quadraticCurveTo(10, -17, 48, 0); c.stroke()
        c.globalAlpha = .35; c.lineWidth = 2; c.beginPath(); c.moveTo(-31, -9); c.lineTo(-57, -3); c.moveTo(-33, 8); c.lineTo(-52, 4); c.stroke(); c.globalAlpha = 1
      }
      else if (b.form === 3) { c.beginPath(); c.moveTo(7, 0); c.lineTo(-6, -3); c.lineTo(-3, 3); c.closePath(); c.fill() }
      else if (b.form === 4) { c.beginPath(); c.arc(0, 0, 5, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.moveTo(-8, 0); c.lineTo(8, 0); c.stroke() }
      else if (b.form === 5) { c.beginPath(); c.moveTo(-8, 3); c.lineTo(-3, -3); c.lineTo(1, 3); c.lineTo(5, -3); c.lineTo(9, 0); c.stroke() }
      else if (b.form === 6) { c.fillStyle = 'rgb(238,91,42)'; c.beginPath(); c.arc(0, 0, 7, 0, Math.PI * 2); c.fill(); c.fillStyle = 'rgb(255,210,92)'; c.beginPath(); c.arc(2, -2, 3, 0, Math.PI * 2); c.fill() }
      else if (b.form === 7) { c.fillStyle = 'rgb(151,224,245)'; c.beginPath(); c.moveTo(8, 0); c.lineTo(-5, -4); c.lineTo(-3, 0); c.lineTo(-5, 4); c.closePath(); c.fill() }
      else if (b.form === 9) { c.strokeStyle = PAL.paper; c.lineWidth = 3; c.beginPath(); c.moveTo(-8, 0); c.lineTo(7, 0); c.stroke(); c.fillStyle = color; c.beginPath(); c.moveTo(10, 0); c.lineTo(5, -3); c.lineTo(5, 3); c.fill() }
      else if (b.form === 10) { c.fillStyle = PAL.paper; c.beginPath(); c.moveTo(12, 0); c.lineTo(-7, -3); c.lineTo(-3, 0); c.lineTo(-7, 3); c.closePath(); c.fill(); c.strokeStyle = PAL.gold; c.lineWidth = 1.5; c.stroke() }
      else if (b.form === 11) { c.fillStyle = 'rgb(102,199,127)'; c.beginPath(); c.moveTo(10, 0); c.quadraticCurveTo(-1, -9, -10, 0); c.quadraticCurveTo(-1, 9, 10, 0); c.fill(); c.strokeStyle = PAL.paper; c.lineWidth = 1; c.beginPath(); c.moveTo(-7, 0); c.lineTo(8, 0); c.stroke() }
      else if (b.form === 12) { c.fillStyle = 'rgb(91,190,235)'; c.beginPath(); c.moveTo(8, 0); c.quadraticCurveTo(-3, -10, -9, 0); c.quadraticCurveTo(-3, 10, 8, 0); c.fill(); c.strokeStyle = PAL.paper; c.lineWidth = 1.5; c.stroke() }
      else if (b.form === 13) { c.fillStyle = 'rgb(244,92,43)'; c.beginPath(); c.moveTo(10, 0); c.lineTo(-5, -7); c.lineTo(-2, -1); c.lineTo(-9, 4); c.lineTo(1, 5); c.closePath(); c.fill(); c.fillStyle = PAL.gold; c.beginPath(); c.arc(3, 0, 3, 0, Math.PI * 2); c.fill() }
      else if (b.form === 14) { c.fillStyle = 'rgb(181,143,82)'; c.beginPath(); for (let side = 0; side < 6; side++) { const point = side * Math.PI / 3; const x = Math.cos(point) * 7; const y = Math.sin(point) * 7; side ? c.lineTo(x, y) : c.moveTo(x, y) } c.closePath(); c.fill(); c.strokeStyle = PAL.paper; c.lineWidth = 1.2; c.stroke() }
      else { c.globalAlpha = .45; c.beginPath(); c.arc(0, 0, b.r + 4, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; c.fillStyle = PAL.paper; c.beginPath(); c.arc(0, 0, b.r, 0, Math.PI * 2); c.fill() } c.restore() }
  }
  private drawEnemyBolts(): void {
    const c = this.ctx
    for (const bolt of this.enemyBolts) {
      const angle = Math.atan2(bolt.vy, bolt.vx); c.save(); c.translate(bolt.x, bolt.y); c.rotate(angle)
      if (bolt.form === 'sword_wave') {
        const length = bolt.r * 5.8; const height = bolt.r * 1.7
        c.globalAlpha = .2; c.fillStyle = bolt.color; c.beginPath(); c.moveTo(-length * .48, 0)
        c.quadraticCurveTo(0, -height * 1.65, length * .55, 0); c.quadraticCurveTo(0, height * .72, -length * .48, 0); c.fill()
        c.globalAlpha = .92; c.strokeStyle = bolt.color; c.lineWidth = Math.max(3, bolt.r * .32); c.beginPath(); c.moveTo(-length * .42, 0)
        c.quadraticCurveTo(0, -height, length * .52, 0); c.quadraticCurveTo(0, height * .36, -length * .42, 0); c.stroke()
        c.strokeStyle = PAL.paper; c.lineWidth = Math.max(1.5, bolt.r * .12); c.beginPath(); c.moveTo(-length * .34, -1)
        c.quadraticCurveTo(0, -height * .65, length * .47, 0); c.stroke()
      } else if (bolt.form === 'magic_wave') {
        const length = bolt.r * 4.8; const height = bolt.r * 2.15
        c.globalAlpha = .18; c.fillStyle = bolt.color; c.beginPath(); c.moveTo(-length * .55, -height * .25)
        c.quadraticCurveTo(-length * .06, -height * 1.2, length * .56, 0)
        c.quadraticCurveTo(-length * .08, height * 1.2, -length * .55, height * .25)
        c.quadraticCurveTo(-length * .2, 0, -length * .55, -height * .25); c.fill()
        c.globalAlpha = .9; c.strokeStyle = bolt.color; c.lineWidth = Math.max(3, bolt.r * .3); c.beginPath()
        c.moveTo(-length * .48, -height * .16); c.quadraticCurveTo(0, -height, length * .52, 0)
        c.quadraticCurveTo(0, height, -length * .48, height * .16); c.stroke()
        c.strokeStyle = PAL.rageCore; c.lineWidth = Math.max(1.5, bolt.r * .13); c.beginPath()
        c.arc(-length * .05, 0, bolt.r * .72, -.9, .9); c.stroke()
      } else {
        c.strokeStyle = bolt.color; c.globalAlpha = .24; c.lineWidth = Math.max(7, bolt.r + 5)
        c.beginPath(); c.moveTo(-bolt.r * 3.2, 0); c.lineTo(bolt.r, 0); c.stroke(); c.globalAlpha = 1; c.lineWidth = Math.max(2, bolt.r * .62); c.stroke(); c.fillStyle = PAL.rageCore
        c.beginPath(); c.arc(bolt.r * .35, 0, bolt.r * .62, 0, Math.PI * 2); c.fill()
      }
      const layers = Math.max(0, Math.floor(bolt.pierce ?? 0))
      if (layers > 0) {
        c.globalAlpha = .9; c.fillStyle = PAL.gold
        for (let index = 0; index < layers; index++) c.fillRect(-bolt.r * 1.4 + index * 6, bolt.r * 1.35, 4, 2)
      }
      c.restore()
    }
  }
  private drawUltimateSwords(): void {
    const c = this.ctx
    for (const sword of this.ultimateSwords) {
      const waiting = sword.age <= sword.delay; const alpha = waiting ? .38 + .28 * Math.sin((this.tick + sword.delay) * .2) : 1
      c.save(); c.translate(sword.x, sword.y); c.rotate(sword.angle); c.scale(sword.size, sword.size)
      drawUltimateVisual(c, sword.visual, sword, alpha, this.tick)
      c.restore()
    }
  }
  private drawTraces(): void { const c = this.ctx; for (const trace of this.traces) { const alpha = Math.max(0, 1 - trace.life / trace.max); c.globalAlpha = alpha * .22; c.strokeStyle = trace.color; c.lineWidth = trace.width + 8; c.beginPath(); trace.points.forEach((point, index) => index ? c.lineTo(point.x, point.y) : c.moveTo(point.x, point.y)); c.stroke(); c.globalAlpha = alpha; c.strokeStyle = trace.color; c.lineWidth = trace.width; c.stroke(); c.strokeStyle = PAL.paper; c.lineWidth = Math.max(2, trace.width * .28); c.stroke() } c.globalAlpha = 1 }
  private drawRings(): void { const c = this.ctx; c.lineWidth = 8; for (const ring of this.rings) { c.globalAlpha = Math.max(0, 1 - ring.life / 30); c.strokeStyle = ring.color; c.beginPath(); c.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2); c.stroke() } c.globalAlpha = 1 }
  private drawParticles(): void { const c = this.ctx; for (const p of this.particles) { c.globalAlpha = 1 - p.life / p.max; c.fillStyle = p.color; c.fillRect(p.x, p.y, Math.max(1, p.size * (1 - p.life / p.max)), Math.max(1, p.size * (1 - p.life / p.max))) } c.globalAlpha = 1 }
  private drawAim(): void { const c = this.ctx; c.strokeStyle = 'rgba(120,226,244,.25)'; c.lineWidth = 2; c.setLineDash([6, 10]); c.beginPath(); c.moveTo(HERO.x, HERO.y); c.lineTo(this.aimX, this.aimY); c.stroke(); c.setLineDash([]); c.strokeStyle = this.attackColor(); c.beginPath(); c.arc(this.aimX, this.aimY, 12, 0, Math.PI * 2); c.stroke() }
  private drawCallouts(): void { const c = this.ctx; for (const item of this.callouts) { const t = item.life / item.max; c.save(); c.globalAlpha = t < .8 ? 1 : 1 - (t - .8) / .2; c.fillStyle = item.color; c.font = 'bold 52px "PingFang SC", "Noto Sans SC", sans-serif'; c.textAlign = 'center'; c.shadowColor = 'rgba(0,0,0,.65)'; c.shadowBlur = 16; c.fillText(item.text, WIDTH / 2, HEIGHT * .3); c.restore() } }
  private roundRect(x: number, y: number, width: number, height: number, radius: number): void { const c = this.ctx; const r = Math.min(radius, width / 2, height / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + width, y, x + width, y + height, r); c.arcTo(x + width, y + height, x, y + height, r); c.arcTo(x, y + height, x, y, r); c.arcTo(x, y, x + width, y, r); c.closePath() }
}

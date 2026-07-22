/**
 * Advanced WangRong arena.
 *
 * Register: product game surface. Color strategy: full-palette because allies, enemies, bosses,
 * barrier, skills and UI each need a distinct role. Scene: a night battle map beside a single
 * command-lamp, with jade allies, cinnabar enemies and old-gold orders, which forces a dark scene.
 * Anti-slop check: no card grid, no hero metrics, no gradient text, no detail modal,
 * no decorative side borders, no decorative glass blur / radial blob background in this file.
 */

import {
  BOSS_TYPES,
  MINION_TYPES,
  SKILL_POOL,
  STAGES,
  type BossType,
  type MinionType,
  type SkillDef,
  type SkillEffectKey,
  type SkillTrack,
} from './content'

const WIDTH = 1280
const HEIGHT = 720
const CRYSTAL = { x: 116, y: 360, r: 46 }
const HERO = { x: 214, y: 360, r: 22 }
const LANE_TOP = 132
const LANE_BOTTOM = 588
const BARRIER_X = 178
const BASE_CRYSTAL_MAX_HP = 140
const BASE_BOLT_SPEED = 14
const BASE_FIRE_CD = 10
const BASE_AUTO_CD = 38
const BASE_ULT_CD = 480
const BASE_ULT_RADIUS = 215

export type Status = 'playing' | 'choosing' | 'gameover' | 'victory'
type StagePhase = 'break' | 'minions' | 'boss' | 'final'
type EnemyKind = 'minion' | 'boss'
type BoltKind = 'skill' | 'auto' | 'wingman'
export type EnemyFigureRole = 'spearman' | 'shieldbearer' | 'archer' | 'assassin' | 'mystic' | 'warlord'

export interface SkillChoiceView {
  id: string
  track: SkillTrack
  name: string
  desc: string
}

export interface GameSnapshot {
  wave: number
  stage: number
  stageName: string
  stagePhase: string
  level: number
  xp: number
  nextXp: number
  choices: SkillChoiceView[]
  score: number
  kills: number
  crystalHp: number
  crystalMax: number
  ultFrac: number
  status: Status
  seconds: number
  barrierHp: number
  barrierMax: number
  barrierActive: boolean
  wingmen: number
  bossAlive: number
}

export interface GameCallbacks {
  onState: (s: GameSnapshot) => void
}

interface Enemy {
  id: string
  name: string
  glyph: string
  kind: EnemyKind
  x: number
  y: number
  r: number
  hp: number
  maxHp: number
  speed: number
  dmg: number
  score: number
  armor: number
  color: string
  accent: string
  hitFlash: number
  slow: number
  stun: number
  burn: number
}

interface Bolt {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  dmg: number
  pierce: number
  chain: number
  splash: number
  knockback: number
  kind: BoltKind
}

interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string }
interface Nova { x: number; y: number; r: number; max: number }
interface Callout { text: string; life: number; max: number; color: string }
interface Wingman { angle: number; cd: number }

const PAL = {
  floor1: 'rgb(18, 31, 29)',
  floor2: 'rgb(11, 22, 21)',
  lane: 'rgb(30, 47, 42)',
  laneEdge: 'rgb(115, 98, 60)',
  grid: 'rgba(202, 178, 110, 0.09)',
  river: 'rgba(71, 124, 117, 0.17)',
  portal: 'rgb(184, 65, 50)',
  portalGlow: 'rgba(184, 65, 50, 0.34)',
  crystal: 'rgb(95, 176, 163)',
  crystalCore: 'rgb(220, 227, 194)',
  crystalDark: 'rgb(40, 104, 99)',
  hero: 'rgb(58, 137, 129)',
  heroDark: 'rgb(30, 83, 79)',
  heroGlow: 'rgba(95, 176, 163, 0.48)',
  gold: 'rgb(217, 177, 91)',
  skill: 'rgb(236, 193, 99)',
  skillCore: 'rgb(250, 232, 184)',
  auto: 'rgb(157, 201, 183)',
  wing: 'rgb(113, 185, 147)',
  barrier: 'rgb(88, 184, 166)',
  enemy: 'rgb(186, 74, 57)',
  boss: 'rgb(130, 38, 43)',
  white: 'rgb(236, 226, 197)',
  ink: 'rgb(16, 28, 27)',
  hpback: 'rgba(7, 15, 14, 0.72)',
  hpfill: 'rgb(112, 177, 109)',
} as const

const minionById = new Map(MINION_TYPES.map((m) => [m.id, m]))
const bossById = new Map(BOSS_TYPES.map((b) => [b.id, b]))

const SHIELD_FIGURES = new Set(['iron_guard', 'stone_bruiser', 'shield_gnoll', 'mirror_knight', 'abyss_colossus'])
const ARCHER_FIGURES = new Set(['storm_scout', 'sun_archer', 'war_drummer'])
const ASSASSIN_FIGURES = new Set(['shadow_runner', 'blade_wisp', 'void_tick', 'plague_rat', 'moon_assassin', 'crystal_spider'])
const MYSTIC_FIGURES = new Set(['venom_crawler', 'frostling', 'scarlet_mage'])

export function getEnemyFigureRole(id: string, kind: EnemyKind): EnemyFigureRole {
  if (kind === 'boss') return 'warlord'
  if (SHIELD_FIGURES.has(id)) return 'shieldbearer'
  if (ARCHER_FIGURES.has(id)) return 'archer'
  if (ASSASSIN_FIGURES.has(id)) return 'assassin'
  if (MYSTIC_FIGURES.has(id)) return 'mystic'
  return 'spearman'
}

export class WangRongGame {
  private ctx: CanvasRenderingContext2D
  private canvas: HTMLCanvasElement
  private cb: GameCallbacks
  private raf = 0

  private status: Status = 'playing'
  private score = 0
  private kills = 0
  private crystalMax = BASE_CRYSTAL_MAX_HP
  private crystalHp = BASE_CRYSTAL_MAX_HP
  private playFrames = 0
  private tick = 0

  private enemies: Enemy[] = []
  private bolts: Bolt[] = []
  private particles: Particle[] = []
  private novas: Nova[] = []
  private callouts: Callout[] = []
  private wingmen: Wingman[] = []

  private stageIndex = 0
  private stage = STAGES[0]
  private stagePhase: StagePhase = 'break'
  private stageTimer = 8
  private minionsLeft = 0
  private spawnTimer = 0
  private bossSpawned = false

  private level = 1
  private xp = 0
  private nextXp = 80
  private choices: SkillDef[] = []
  private acquired = new Set<string>()

  private firing = false
  private aimX = WIDTH / 2
  private aimY = HEIGHT / 2
  private fireTimer = 0
  private autoTimer = 0
  private ultTimer = 0

  private streak = 0
  private lastKillFrame = -999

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

  private stats = this.baseStats()

  constructor(canvas: HTMLCanvasElement, cb: GameCallbacks) {
    this.canvas = canvas
    canvas.width = WIDTH
    canvas.height = HEIGHT
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('2D canvas context unavailable')
    this.ctx = ctx
    this.cb = cb

    canvas.addEventListener('pointerdown', this.onDown)
    canvas.addEventListener('pointermove', this.onMove)
    window.addEventListener('pointerup', this.onUp)
    canvas.addEventListener('contextmenu', this.onContext)
    window.addEventListener('keydown', this.onKey)
  }

  start(): void {
    const loop = () => {
      this.update()
      this.render()
      this.raf = requestAnimationFrame(loop)
    }
    this.raf = requestAnimationFrame(loop)
    this.emit()
  }

  destroy(): void {
    cancelAnimationFrame(this.raf)
    this.canvas.removeEventListener('pointerdown', this.onDown)
    this.canvas.removeEventListener('pointermove', this.onMove)
    window.removeEventListener('pointerup', this.onUp)
    this.canvas.removeEventListener('contextmenu', this.onContext)
    window.removeEventListener('keydown', this.onKey)
  }

  restart(): void {
    this.status = 'playing'
    this.score = 0
    this.kills = 0
    this.crystalMax = BASE_CRYSTAL_MAX_HP
    this.crystalHp = BASE_CRYSTAL_MAX_HP
    this.playFrames = 0
    this.tick = 0
    this.enemies = []
    this.bolts = []
    this.particles = []
    this.novas = []
    this.callouts = []
    this.wingmen = []
    this.stageIndex = 0
    this.stage = STAGES[0]
    this.stagePhase = 'break'
    this.stageTimer = 8
    this.minionsLeft = 0
    this.spawnTimer = 0
    this.bossSpawned = false
    this.level = 1
    this.xp = 0
    this.nextXp = 80
    this.choices = []
    this.acquired.clear()
    this.firing = false
    this.fireTimer = 0
    this.autoTimer = 0
    this.ultTimer = 0
    this.streak = 0
    this.lastKillFrame = -999
    this.barrierUnlocked = false
    this.barrierHp = 0
    this.barrierMax = 0
    this.barrierTimer = 0
    this.barrierDuration = 900
    this.barrierCooldown = 0
    this.barrierCooldownBase = 540
    this.barrierThorns = 4
    this.barrierRegen = 0
    this.barrierSlow = 0
    this.stats = this.baseStats()
    this.emit()
  }

  snapshot(): GameSnapshot {
    return {
      wave: this.stage.id,
      stage: this.stage.id,
      stageName: this.stage.name,
      stagePhase: this.phaseText(),
      level: this.level,
      xp: Math.floor(this.xp),
      nextXp: this.nextXp,
      choices: this.choices.map(({ id, track, name, desc }) => ({ id, track, name, desc })),
      score: this.score,
      kills: this.kills,
      crystalHp: Math.max(0, Math.ceil(this.crystalHp)),
      crystalMax: this.crystalMax,
      ultFrac: Math.min(1, 1 - this.ultTimer / this.ultCd()),
      status: this.status,
      seconds: Math.floor(this.playFrames / 60),
      barrierHp: Math.max(0, Math.ceil(this.barrierHp)),
      barrierMax: Math.max(0, Math.ceil(this.barrierMax)),
      barrierActive: this.barrierHp > 0,
      wingmen: this.wingmen.length,
      bossAlive: this.enemies.filter((e) => e.kind === 'boss').length,
    }
  }

  castUltimate(): void {
    this.castUlt()
  }

  selectSkill(skillId: string): void {
    if (this.status !== 'choosing') return
    const skill = this.choices.find((s) => s.id === skillId)
    if (!skill) return
    this.acquired.add(skill.id)
    for (const effect of skill.effects) this.applyEffect(effect.key, effect.value)
    this.pushCallout(skill.name, PAL.gold)
    this.choices = []
    this.status = 'playing'
    if (this.xp >= this.nextXp) this.levelUp()
    this.emit()
  }

  private baseStats() {
    return {
      boltDamage: 4,
      fireCdMul: 1,
      boltPierce: 1,
      multishot: 1,
      boltSpeedMul: 1,
      splash: 0,
      chain: 0,
      burn: 0,
      autoDamage: 2,
      autoCdMul: 1,
      autoRange: 560,
      critChance: 0,
      critDamage: 1.75,
      ultDamage: 18,
      ultRadius: BASE_ULT_RADIUS,
      ultCdMul: 1,
      ultKnockback: 34,
      ultFreeze: 0,
      ultExecute: 0,
      wingmanDamage: 3,
      wingmanCdMul: 1,
      wingmanRange: 520,
      wingmanPierce: 0,
      wingmanSplash: 0,
      slowChance: 0,
      slowPower: 0.25,
      stunChance: 0,
      knockback: 0,
      damageReduction: 0,
      repairOnKill: 0,
      xpGain: 1,
      scoreGain: 1,
      choiceLuck: 0,
      nextXpMul: 1,
      bossDamage: 1,
      bossArmorBreak: 0,
      execute: 0,
    }
  }

  private emit(): void {
    this.cb.onState(this.snapshot())
  }

  private phaseText(): string {
    if (this.status === 'choosing') return '择术'
    if (this.status === 'victory') return '凯旋'
    if (this.stagePhase === 'break') return '整军'
    if (this.stagePhase === 'minions') return '迎敌'
    if (this.stagePhase === 'boss') return '破首'
    return '决阵'
  }

  private ultCd(): number {
    return Math.max(150, Math.round(BASE_ULT_CD * this.stats.ultCdMul))
  }

  private fireCd(): number {
    return Math.max(3, Math.round(BASE_FIRE_CD * this.stats.fireCdMul))
  }

  private autoCd(): number {
    return Math.max(8, Math.round(BASE_AUTO_CD * this.stats.autoCdMul))
  }

  private wingmanCd(): number {
    return Math.max(10, Math.round(42 * this.stats.wingmanCdMul))
  }

  private toWorld(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * HEIGHT,
    }
  }

  private onDown = (e: PointerEvent): void => {
    if (this.status !== 'playing') return
    const p = this.toWorld(e)
    this.aimX = p.x
    this.aimY = p.y
    if (e.button === 2) { this.castUlt(); return }
    this.firing = true
    this.canvas.setPointerCapture?.(e.pointerId)
  }

  private onMove = (e: PointerEvent): void => {
    const p = this.toWorld(e)
    this.aimX = p.x
    this.aimY = p.y
  }

  private onUp = (): void => { this.firing = false }
  private onContext = (e: Event): void => { e.preventDefault() }

  private onKey = (e: KeyboardEvent): void => {
    if (this.status !== 'playing') return
    if (e.code === 'Space' || e.code === 'KeyR') {
      e.preventDefault()
      this.castUlt()
    }
  }

  private startStage(index: number): void {
    this.stageIndex = index
    this.stage = STAGES[index]
    this.stagePhase = this.stage.final ? 'final' : 'minions'
    this.minionsLeft = this.stage.minionCount
    this.spawnTimer = 18
    this.bossSpawned = false
    if (this.stage.final) this.spawnStageBosses()
    this.pushCallout(this.stage.final ? '五王叩阵' : `第 ${this.stage.id} 阵`, this.stage.final ? PAL.gold : PAL.enemy)
    this.emit()
  }

  private updateStageFlow(): void {
    if (this.stagePhase === 'break') {
      this.stageTimer--
      if (this.stageTimer <= 0) this.startStage(this.stageIndex)
      return
    }

    if ((this.stagePhase === 'minions' || this.stagePhase === 'final') && this.minionsLeft > 0) {
      this.spawnTimer--
      if (this.spawnTimer <= 0) {
        const burst = this.stage.final ? 2 : this.stage.id >= 4 ? 2 : 1
        for (let i = 0; i < burst && this.minionsLeft > 0; i++) {
          this.spawnMinion()
          this.minionsLeft--
        }
        this.spawnTimer = Math.max(5, this.stage.spawnEvery - Math.floor(this.level / 4))
      }
    }

    if (this.stagePhase === 'minions' && this.minionsLeft <= 0 && this.enemies.length === 0) {
      this.stagePhase = 'boss'
      this.spawnStageBosses()
      this.emit()
    }

    if (this.stagePhase === 'boss' && this.bossSpawned && this.enemies.length === 0) this.clearStage()
    if (this.stagePhase === 'final' && this.minionsLeft <= 0 && this.enemies.length === 0) this.win()
  }

  private spawnMinion(): void {
    const ids = this.stage.minionIds
    const id = ids[(this.tick + this.minionsLeft * 7 + this.kills * 3) % ids.length]
    const template = minionById.get(id) ?? MINION_TYPES[0]
    this.enemies.push(this.makeEnemy(template))
  }

  private spawnStageBosses(): void {
    this.bossSpawned = true
    const bosses = this.stage.bossIds.map((id) => bossById.get(id)).filter(Boolean) as BossType[]
    bosses.forEach((boss, index) => {
      const y = bosses.length === 1 ? 360 : LANE_TOP + 70 + index * ((LANE_BOTTOM - LANE_TOP - 140) / Math.max(1, bosses.length - 1))
      this.enemies.push(this.makeEnemy(boss, y))
    })
    this.pushCallout(bosses.length > 1 ? '五王齐至' : bosses[0]?.name ?? '首领叩阵', PAL.boss)
  }

  private makeEnemy(template: MinionType | BossType, fixedY?: number): Enemy {
    const kind: EnemyKind = template.hp >= 200 ? 'boss' : 'minion'
    const scale = kind === 'boss' ? this.stage.hpScale * (this.stage.final ? 0.86 : 1) : this.stage.hpScale
    const y = fixedY ?? LANE_TOP + 32 + ((this.tick * 53 + this.enemies.length * 97) % (LANE_BOTTOM - LANE_TOP - 64))
    const jitter = kind === 'boss' ? 0 : (this.tick + this.kills) % 5
    const hp = Math.ceil(template.hp * scale + this.stage.id * 3 + jitter)
    return {
      id: template.id,
      name: template.name,
      glyph: template.glyph,
      kind,
      x: WIDTH + (kind === 'boss' ? 92 : 46),
      y,
      r: template.r,
      hp,
      maxHp: hp,
      speed: template.speed * this.stage.speedScale,
      dmg: template.dmg,
      score: Math.round(template.score * (kind === 'boss' ? this.stage.id : 1)),
      armor: template.armor,
      color: template.color,
      accent: template.accent,
      hitFlash: 0,
      slow: 0,
      stun: 0,
      burn: 0,
    }
  }

  private clearStage(): void {
    const bonus = this.stage.id * 650
    this.score += Math.round(bonus * this.stats.scoreGain)
    this.gainXp(80 + this.stage.id * 25)
    this.pushCallout(`守成 ${this.stage.name}  +${bonus}`, PAL.gold)
    const nextIndex = this.stageIndex + 1
    if (nextIndex >= STAGES.length) {
      this.win()
      return
    }
    this.stageIndex = nextIndex
    this.stage = STAGES[nextIndex]
    this.stagePhase = 'break'
    this.stageTimer = 180
    this.emit()
  }

  private gainXp(amount: number): void {
    this.xp += amount * this.stats.xpGain
    if (this.status === 'playing' && this.xp >= this.nextXp) this.levelUp()
  }

  private levelUp(): void {
    this.xp -= this.nextXp
    this.level++
    this.nextXp = Math.max(70, Math.round((90 + this.level * 32) * this.stats.nextXpMul))
    this.choices = this.rollChoices()
    this.status = 'choosing'
    this.firing = false
    this.pushCallout(`境界 ${this.level}`, PAL.gold)
    this.emit()
  }

  private rollChoices(): SkillDef[] {
    let pool = SKILL_POOL.filter((s) => !this.acquired.has(s.id))
    if (pool.length < 3) {
      this.acquired.clear()
      pool = SKILL_POOL.slice()
    }
    const choices: SkillDef[] = []
    const preferred = new Set<SkillTrack>(['barrier', 'wingman', 'ultimate'])
    while (choices.length < 3 && pool.length > 0) {
      const weighted = pool.map((skill) => ({ skill, weight: 1 + (preferred.has(skill.track) ? this.stats.choiceLuck * 0.35 : 0) }))
      const total = weighted.reduce((sum, item) => sum + item.weight, 0)
      let roll = Math.random() * total
      let picked = weighted[0].skill
      for (const item of weighted) {
        roll -= item.weight
        if (roll <= 0) { picked = item.skill; break }
      }
      choices.push(picked)
      pool = pool.filter((s) => s.id !== picked.id)
    }
    return choices
  }

  private applyEffect(key: SkillEffectKey, value: number): void {
    switch (key) {
      case 'boltDamage': this.stats.boltDamage = Math.max(1, this.stats.boltDamage + value); break
      case 'fireRate': this.stats.fireCdMul = Math.max(0.28, this.stats.fireCdMul * (1 - value)); break
      case 'boltPierce': this.stats.boltPierce += value; break
      case 'multishot': this.stats.multishot = Math.min(7, Math.max(1, this.stats.multishot + value)); break
      case 'boltSpeed': this.stats.boltSpeedMul += value; break
      case 'splash': this.stats.splash += value; break
      case 'chain': this.stats.chain += value; break
      case 'burn': this.stats.burn += value; break
      case 'autoDamage': this.stats.autoDamage += value; break
      case 'autoRate': this.stats.autoCdMul = Math.max(0.34, this.stats.autoCdMul * (1 - value)); break
      case 'critChance': this.stats.critChance = Math.min(0.75, this.stats.critChance + value); break
      case 'critDamage': this.stats.critDamage += value; break
      case 'ultDamage': this.stats.ultDamage += value; break
      case 'ultRadius': this.stats.ultRadius += value; break
      case 'ultCooldown': this.stats.ultCdMul = Math.max(0.35, this.stats.ultCdMul * (1 - value)); break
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

  private unlockBarrier(): void {
    if (!this.barrierUnlocked) {
      this.barrierUnlocked = true
      this.barrierMax = Math.max(this.barrierMax, 90)
      this.barrierHp = this.barrierMax
      this.barrierTimer = this.barrierDuration
      this.pushCallout('却月阵壁已成', PAL.barrier)
    } else {
      this.barrierHp = Math.min(this.barrierMax, this.barrierHp + 30)
      this.barrierTimer = Math.max(this.barrierTimer, this.barrierDuration * 0.5)
    }
  }

  private addWingmen(count: number): void {
    const target = Math.min(8, this.wingmen.length + count)
    while (this.wingmen.length < target) {
      this.wingmen.push({ angle: (this.wingmen.length / Math.max(1, target)) * Math.PI * 2, cd: 12 + this.wingmen.length * 6 })
    }
  }

  private castUlt(): void {
    if (this.status !== 'playing' || this.ultTimer > 0) return
    this.ultTimer = this.ultCd()
    this.novas.push({ x: HERO.x, y: HERO.y, r: 0, max: this.stats.ultRadius })
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - HERO.x, e.y - HERO.y)
      if (d < this.stats.ultRadius + e.r) {
        this.damageEnemy(e, this.stats.ultDamage, PAL.skill, false)
        if (e.hp / e.maxHp <= this.stats.ultExecute) e.hp = 0
        if (this.stats.ultFreeze > 0) e.stun = Math.max(e.stun, this.stats.ultFreeze)
        const a = Math.atan2(e.y - HERO.y, e.x - HERO.x)
        e.x += Math.cos(a) * this.stats.ultKnockback
        e.y += Math.sin(a) * this.stats.ultKnockback
      }
    }
    if (this.stats.ultDamage > 20) this.crystalHp = Math.min(this.crystalMax, this.crystalHp + 2)
    this.resolveDeaths()
    for (let i = 0; i < 38; i++) {
      const a = (i / 38) * Math.PI * 2
      this.particles.push({ x: HERO.x, y: HERO.y, vx: Math.cos(a) * 6.5, vy: Math.sin(a) * 6.5, life: 0, max: 28, size: 4, color: PAL.skill })
    }
    this.emit()
  }

  private fireBolt(): void {
    const count = this.stats.multishot
    const spread = count === 1 ? 0 : Math.min(0.48, 0.09 * (count - 1))
    const base = Math.atan2(this.aimY - HERO.y, this.aimX - HERO.x)
    for (let i = 0; i < count; i++) {
      const offset = count === 1 ? 0 : -spread / 2 + (spread * i) / (count - 1)
      this.spawnBolt(base + offset, HERO.x, HERO.y, this.stats.boltDamage, BASE_BOLT_SPEED * this.stats.boltSpeedMul, 7, this.stats.boltPierce, this.stats.chain, this.stats.splash, this.stats.knockback, 'skill')
    }
  }

  private autoAttack(): void {
    const target = this.findTarget(HERO.x, HERO.y, this.stats.autoRange)
    if (!target) return
    const angle = Math.atan2(target.y - HERO.y, target.x - HERO.x)
    this.spawnBolt(angle, HERO.x, HERO.y, this.stats.autoDamage, BASE_BOLT_SPEED - 3, 5, 0, 0, 0, 0, 'auto')
  }

  private spawnBolt(angle: number, x: number, y: number, dmg: number, speed: number, r: number, pierce: number, chain: number, splash: number, knockback: number, kind: BoltKind): void {
    this.bolts.push({ x: x + Math.cos(angle) * HERO.r, y: y + Math.sin(angle) * HERO.r, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r, dmg, pierce, chain, splash, knockback, kind })
  }

  private updateWingmen(): void {
    const total = this.wingmen.length
    this.wingmen.forEach((wing, index) => {
      wing.angle += 0.032 + index * 0.0008
      if (wing.cd > 0) wing.cd--
      const pos = this.wingPos(wing, index, total)
      const target = this.findTarget(pos.x, pos.y, this.stats.wingmanRange)
      if (target && wing.cd <= 0) {
        const angle = Math.atan2(target.y - pos.y, target.x - pos.x)
        this.bolts.push({ x: pos.x, y: pos.y, vx: Math.cos(angle) * 12.2, vy: Math.sin(angle) * 12.2, r: 5, dmg: this.stats.wingmanDamage, pierce: this.stats.wingmanPierce, chain: 0, splash: this.stats.wingmanSplash, knockback: 0, kind: 'wingman' })
        wing.cd = this.wingmanCd()
      }
    })
  }

  private wingPos(wing: Wingman, index: number, total: number): { x: number; y: number } {
    const radius = 44 + Math.floor(index / 4) * 18
    const angle = wing.angle + (index / Math.max(1, total)) * Math.PI * 2
    return { x: HERO.x + Math.cos(angle) * radius, y: HERO.y + Math.sin(angle) * radius }
  }

  private findTarget(x: number, y: number, range: number): Enemy | null {
    let target: Enemy | null = null
    let best = range
    for (const e of this.enemies) {
      if (e.hp <= 0) continue
      const d = Math.hypot(e.x - x, e.y - y)
      if (d < best) { best = d; target = e }
    }
    return target
  }

  private damageEnemy(e: Enemy, raw: number, color: string, applyControl = true): void {
    const bossMul = e.kind === 'boss' ? this.stats.bossDamage : 1
    const armor = Math.max(0, e.armor - (e.kind === 'boss' ? this.stats.bossArmorBreak : 0))
    let dmg = Math.max(1, raw * bossMul - armor * 0.45)
    if (Math.random() < this.stats.critChance) dmg *= this.stats.critDamage
    e.hp -= dmg
    e.hitFlash = 5
    if (this.stats.execute > 0 && e.hp / e.maxHp <= this.stats.execute) e.hp = 0
    if (applyControl) {
      if (this.stats.burn > 0) e.burn = Math.max(e.burn, this.stats.burn)
      if (this.stats.slowChance > 0 && Math.random() < this.stats.slowChance) e.slow = Math.max(e.slow, 90)
      if (this.stats.stunChance > 0 && Math.random() < this.stats.stunChance) e.stun = Math.max(e.stun, 36)
      if (this.stats.knockback > 0) e.x += this.stats.knockback
    }
    this.burst(e.x, e.y, color, e.kind === 'boss' ? 9 : 4)
  }

  private resolveDeaths(): void {
    const alive: Enemy[] = []
    for (const e of this.enemies) {
      if (e.hp <= 0) this.onKill(e)
      else alive.push(e)
    }
    this.enemies = alive
  }

  private onKill(e: Enemy): void {
    this.kills++
    this.score += Math.round(e.score * this.stats.scoreGain)
    this.gainXp(e.kind === 'boss' ? 135 + this.stage.id * 20 : 14 + Math.min(18, e.maxHp / 5))
    if (this.stats.repairOnKill > 0) this.crystalHp = Math.min(this.crystalMax, this.crystalHp + this.stats.repairOnKill)
    this.burst(e.x, e.y, e.kind === 'boss' ? PAL.boss : PAL.enemy, e.kind === 'boss' ? 42 : 16)
    if (this.playFrames - this.lastKillFrame < 120) this.streak++
    else this.streak = 1
    this.lastKillFrame = this.playFrames
    const word = this.streakWord(this.streak)
    if (word) this.pushCallout(word, PAL.gold)
    this.emit()
  }

  private streakWord(s: number): string | null {
    if (s === 2) return '连斩二敌'
    if (s === 3) return '连斩三敌'
    if (s === 4) return '势如破竹'
    if (s === 5) return '五斩成章'
    if (s === 6 || s === 7) return '所向披靡'
    if (s >= 8) return '一夫当关'
    return null
  }

  private update(): void {
    this.tick++
    this.updateEffects()
    if (this.status !== 'playing') return
    this.playFrames++
    if (this.ultTimer > 0) this.ultTimer--
    this.updateBarrier()
    this.updateStageFlow()
    if (this.fireTimer > 0) this.fireTimer--
    if (this.firing && this.fireTimer <= 0) { this.fireBolt(); this.fireTimer = this.fireCd() }
    this.autoTimer--
    if (this.autoTimer <= 0) { this.autoAttack(); this.autoTimer = this.autoCd() }
    this.updateWingmen()

    for (const e of this.enemies) {
      if (e.hitFlash > 0) e.hitFlash--
      if (e.slow > 0) e.slow--
      if (e.stun > 0) e.stun--
      if (e.burn > 0 && this.tick % 24 === 0) this.damageEnemy(e, e.burn, PAL.skill, false)
      if (e.hp <= 0) continue
      if (this.handleBarrierCollision(e)) continue
      if (e.stun > 0) continue
      const dx = CRYSTAL.x - e.x
      const dy = CRYSTAL.y - e.y
      const d = Math.hypot(dx, dy) || 1
      if (d < CRYSTAL.r + e.r) {
        const dmg = Math.max(1, e.dmg * (1 - this.stats.damageReduction))
        this.crystalHp -= dmg
        this.burst(e.x, e.y, PAL.crystal, 14)
        e.hp = -999
        if (this.crystalHp <= 0) { this.crystalHp = 0; this.gameOver() }
      } else {
        const slowMul = e.slow > 0 ? Math.max(0.25, 1 - this.stats.slowPower) : 1
        e.x += (dx / d) * e.speed * slowMul
        e.y += (dy / d) * e.speed * slowMul
      }
    }
    this.resolveDeaths()
    this.updateBolts()
    if (this.playFrames % 20 === 0) this.emit()
  }

  private updateBolts(): void {
    const liveBolts: Bolt[] = []
    for (const b of this.bolts) {
      b.x += b.vx
      b.y += b.vy
      if (b.x < -30 || b.x > WIDTH + 30 || b.y < -30 || b.y > HEIGHT + 30) continue
      let consumed = false
      for (const e of this.enemies) {
        if (e.hp <= 0) continue
        if (Math.hypot(b.x - e.x, b.y - e.y) < b.r + e.r) {
          const color = b.kind === 'wingman' ? PAL.wing : b.kind === 'skill' ? PAL.skill : PAL.auto
          this.damageEnemy(e, b.dmg, color)
          if (b.knockback > 0) e.x += b.knockback
          if (b.splash > 0) this.splash(e, b.splash, b.dmg * 0.45, color)
          if (b.chain > 0) this.chainFrom(e, b.chain, b.dmg * 0.62, color)
          if (b.pierce > 0) b.pierce--
          else { consumed = true; break }
        }
      }
      this.resolveDeaths()
      if (!consumed) liveBolts.push(b)
    }
    this.bolts = liveBolts
  }

  private splash(origin: Enemy, radius: number, dmg: number, color: string): void {
    for (const e of this.enemies) {
      if (e === origin || e.hp <= 0) continue
      if (Math.hypot(e.x - origin.x, e.y - origin.y) < origin.r + radius + e.r) this.damageEnemy(e, dmg, color, false)
    }
  }

  private chainFrom(origin: Enemy, count: number, dmg: number, color: string): void {
    let current = origin
    for (let i = 0; i < count; i++) {
      let target: Enemy | null = null
      let best = 180
      for (const e of this.enemies) {
        if (e === current || e.hp <= 0) continue
        const d = Math.hypot(e.x - current.x, e.y - current.y)
        if (d < best) { best = d; target = e }
      }
      if (!target) return
      this.damageEnemy(target, dmg, color, false)
      current = target
    }
  }

  private updateBarrier(): void {
    if (!this.barrierUnlocked) return
    if (this.barrierHp > 0) {
      this.barrierTimer--
      this.barrierHp = Math.min(this.barrierMax, this.barrierHp + this.barrierRegen)
      if (this.barrierTimer <= 0) this.breakBarrier('阵壁势尽')
    } else {
      this.barrierCooldown--
      if (this.barrierCooldown <= 0) {
        this.barrierHp = this.barrierMax
        this.barrierTimer = this.barrierDuration
        this.pushCallout('阵壁复成', PAL.barrier)
      }
    }
  }

  private handleBarrierCollision(e: Enemy): boolean {
    if (!this.barrierUnlocked || this.barrierHp <= 0) return false
    if (e.y + e.r < LANE_TOP + 18 || e.y - e.r > LANE_BOTTOM - 18) return false
    if (e.x - e.r > BARRIER_X + 8 || e.x < BARRIER_X - 18) return false
    e.x = BARRIER_X + 8 + e.r
    this.barrierHp -= Math.max(1.5, e.dmg * 0.22)
    this.damageEnemy(e, this.barrierThorns + e.dmg * 0.2, PAL.barrier, false)
    if (this.barrierSlow > 0) e.slow = Math.max(e.slow, this.barrierSlow)
    if (this.barrierHp <= 0) this.breakBarrier('阵壁已破')
    return true
  }

  private breakBarrier(text: string): void {
    if (this.barrierHp > 0) this.barrierHp = 0
    this.barrierCooldown = this.barrierCooldownBase
    this.barrierTimer = 0
    this.pushCallout(text, PAL.barrier)
    this.burst(BARRIER_X, CRYSTAL.y, PAL.barrier, 34)
  }

  private gameOver(): void {
    this.status = 'gameover'
    this.firing = false
    this.burst(CRYSTAL.x, CRYSTAL.y, PAL.crystal, 60)
    this.emit()
  }

  private win(): void {
    this.status = 'victory'
    this.firing = false
    this.score += 8000
    this.pushCallout('长明未熄', PAL.gold)
    this.emit()
  }

  private updateEffects(): void {
    for (const p of this.particles) { p.vx *= 0.96; p.vy *= 0.96; p.x += p.vx; p.y += p.vy; p.life++ }
    this.particles = this.particles.filter((p) => p.life < p.max)
    for (const n of this.novas) n.r += (n.max - n.r) * 0.18 + 2
    this.novas = this.novas.filter((n) => n.r < n.max - 2)
    for (const c of this.callouts) c.life++
    this.callouts = this.callouts.filter((c) => c.life < c.max)
  }

  private burst(x: number, y: number, color: string, n: number): void {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (this.tick % 7)
      const sp = 1.5 + (i % 5)
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: 18 + (i % 14), size: 2 + (i % 4), color })
    }
  }

  private pushCallout(text: string, color: string): void {
    this.callouts.push({ text, life: 0, max: 66, color })
  }

  private render(): void {
    const ctx = this.ctx
    this.drawArena(ctx)
    this.drawCrystal(ctx)
    this.drawBarrier(ctx)
    this.drawHero(ctx)
    this.drawWingmen(ctx)
    for (const e of this.enemies) this.drawEnemy(ctx, e)
    this.drawBolts(ctx)
    this.drawNovas(ctx)
    this.drawParticles(ctx)
    if (this.status === 'playing') this.drawAim(ctx)
    this.drawCallouts(ctx)
  }

  private drawArena(ctx: CanvasRenderingContext2D): void {
    const g = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT)
    g.addColorStop(0, PAL.floor1)
    g.addColorStop(1, PAL.floor2)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, WIDTH, HEIGHT)
    ctx.fillStyle = PAL.lane
    this.roundRect(ctx, 60, LANE_TOP, WIDTH - 80, LANE_BOTTOM - LANE_TOP, 40)
    ctx.fill()
    ctx.strokeStyle = PAL.laneEdge
    ctx.lineWidth = 3
    this.roundRect(ctx, 60, LANE_TOP, WIDTH - 80, LANE_BOTTOM - LANE_TOP, 40)
    ctx.stroke()
    ctx.strokeStyle = PAL.grid
    ctx.lineWidth = 1
    for (let x = 120; x < WIDTH; x += 80) { ctx.beginPath(); ctx.moveTo(x, LANE_TOP); ctx.lineTo(x, LANE_BOTTOM); ctx.stroke() }
    for (let y = LANE_TOP + 40; y < LANE_BOTTOM; y += 80) { ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(WIDTH - 20, y); ctx.stroke() }
    ctx.strokeStyle = PAL.river
    ctx.lineWidth = 26
    ctx.beginPath(); ctx.moveTo(WIDTH * 0.62, LANE_TOP); ctx.lineTo(WIDTH * 0.52, LANE_BOTTOM); ctx.stroke()
    const pulse = 0.5 + 0.5 * Math.sin(this.tick * 0.12)
    ctx.fillStyle = PAL.portalGlow
    ctx.beginPath(); ctx.ellipse(WIDTH - 28, 360, 22 + pulse * 8, (LANE_BOTTOM - LANE_TOP) / 2, 0, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = PAL.portal
    ctx.beginPath(); ctx.ellipse(WIDTH - 28, 360, 10, (LANE_BOTTOM - LANE_TOP) / 2 - 20, 0, 0, Math.PI * 2); ctx.fill()
  }

  private drawCrystal(ctx: CanvasRenderingContext2D): void {
    const { x, y, r } = CRYSTAL
    const pulse = 0.5 + 0.5 * Math.sin(this.tick * 0.08)
    ctx.fillStyle = `rgba(95, 176, 163, ${0.18 + pulse * 0.12})`
    ctx.beginPath(); ctx.arc(x, y, r + 26 + pulse * 8, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = PAL.crystalDark
    ctx.beginPath(); ctx.arc(x, y, r + 8, 0, Math.PI * 2); ctx.fill()
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(Math.PI / 4)
    ctx.fillStyle = PAL.crystal
    this.roundRect(ctx, -r * 0.72, -r * 0.72, r * 1.44, r * 1.44, 10)
    ctx.fill()
    ctx.fillStyle = PAL.crystalCore
    this.roundRect(ctx, -r * 0.34, -r * 0.34, r * 0.68, r * 0.68, 6)
    ctx.fill()
    ctx.restore()
    ctx.fillStyle = PAL.ink
    ctx.font = `bold ${Math.round(r * 0.7)}px "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('王', x, y + 1)
  }

  private drawBarrier(ctx: CanvasRenderingContext2D): void {
    if (!this.barrierUnlocked || this.barrierHp <= 0) return
    const alpha = 0.42 + Math.sin(this.tick * 0.12) * 0.1
    ctx.fillStyle = `rgba(88, 184, 166, ${alpha})`
    this.roundRect(ctx, BARRIER_X - 8, LANE_TOP + 18, 16, LANE_BOTTOM - LANE_TOP - 36, 8)
    ctx.fill()
    ctx.strokeStyle = PAL.barrier
    ctx.lineWidth = 3
    this.roundRect(ctx, BARRIER_X - 12, LANE_TOP + 14, 24, LANE_BOTTOM - LANE_TOP - 28, 12)
    ctx.stroke()
  }

  private drawHero(ctx: CanvasRenderingContext2D): void {
    const { x, y, r } = HERO
    const ang = Math.atan2(this.aimY - y, this.aimX - x)
    ctx.fillStyle = PAL.heroGlow
    ctx.beginPath(); ctx.ellipse(x, y + 9, r + 13, r * 0.62, 0, 0, Math.PI * 2); ctx.fill()
    this.drawHumanoid(ctx, x, y, 1.36, Math.cos(ang) < 0 ? -1 : 1, 'heroine', PAL.hero, PAL.gold, false)
  }

  private drawWingmen(ctx: CanvasRenderingContext2D): void {
    const total = this.wingmen.length
    this.wingmen.forEach((wing, index) => {
      const p = this.wingPos(wing, index, total)
      const angle = wing.angle + index * 0.7
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(angle)
      ctx.strokeStyle = PAL.ink
      ctx.lineWidth = 7
      ctx.lineCap = 'round'
      ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(8, 0); ctx.stroke()
      ctx.strokeStyle = PAL.wing
      ctx.lineWidth = 4
      ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(8, 0); ctx.stroke()
      ctx.fillStyle = PAL.skillCore
      ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(7, -4); ctx.lineTo(7, 4); ctx.closePath(); ctx.fill()
      ctx.restore()
    })
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy): void {
    const role = getEnemyFigureRole(e.id, e.kind)
    const scale = e.kind === 'boss' ? Math.max(1.72, e.r / 25) : Math.max(0.88, e.r / 17)
    this.drawHumanoid(ctx, e.x, e.y, scale, -1, role, e.color, e.accent, e.hitFlash > 0, e.glyph)
    if (e.hp < e.maxHp && e.hp > 0) {
      const w = e.r * (e.kind === 'boss' ? 2.4 : 2)
      const frac = Math.max(0, e.hp / e.maxHp)
      ctx.fillStyle = PAL.hpback
      this.roundRect(ctx, e.x - w / 2, e.y - e.r - 14, w, 7, 4); ctx.fill()
      ctx.fillStyle = e.kind === 'boss' ? PAL.gold : PAL.hpfill
      this.roundRect(ctx, e.x - w / 2, e.y - e.r - 14, w * frac, 7, 4); ctx.fill()
    }
  }

  private drawHumanoid(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale: number,
    facing: -1 | 1,
    role: EnemyFigureRole | 'heroine',
    primary: string,
    accent: string,
    hitFlash: boolean,
    glyph = '',
  ): void {
    const skin = hitFlash ? PAL.white : 'rgb(221, 181, 139)'
    const cloth = hitFlash ? PAL.white : primary
    const trim = hitFlash ? PAL.white : accent
    const step = Math.sin((this.tick + x * 0.17 + y * 0.11) * 0.16) * 1.4

    ctx.save()
    ctx.translate(x, y)
    ctx.scale(scale * facing, scale)
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'

    ctx.fillStyle = 'rgba(7, 15, 14, 0.46)'
    ctx.beginPath(); ctx.ellipse(0, 14, 12, 4.8, 0, 0, Math.PI * 2); ctx.fill()

    if (role === 'warlord') {
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3
      ctx.beginPath(); ctx.moveTo(10, -17); ctx.lineTo(10, 16); ctx.stroke()
      ctx.fillStyle = trim
      ctx.beginPath(); ctx.moveTo(10, -17); ctx.lineTo(28, -13); ctx.lineTo(27, 1); ctx.lineTo(10, -4); ctx.closePath(); ctx.fill()
      ctx.fillStyle = PAL.ink
      ctx.font = 'bold 9px "PingFang SC", "Noto Sans SC", sans-serif'
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(glyph, 19, -8)
    }

    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 6
    ctx.beginPath(); ctx.moveTo(-4, 7); ctx.lineTo(-5, 14 + step); ctx.moveTo(4, 7); ctx.lineTo(5, 14 - step); ctx.stroke()
    ctx.strokeStyle = trim; ctx.lineWidth = 3.2
    ctx.beginPath(); ctx.moveTo(-4, 7); ctx.lineTo(-5, 14 + step); ctx.moveTo(4, 7); ctx.lineTo(5, 14 - step); ctx.stroke()

    if (role === 'heroine' || role === 'warlord') {
      ctx.fillStyle = role === 'heroine' ? 'rgb(151, 49, 43)' : 'rgb(112, 34, 36)'
      ctx.beginPath(); ctx.moveTo(5, -5); ctx.lineTo(16, 7); ctx.lineTo(8, 13); ctx.lineTo(1, 4); ctx.closePath(); ctx.fill()
    }

    ctx.fillStyle = PAL.ink
    this.roundRect(ctx, -9, -7, 18, 17, 4); ctx.fill()
    ctx.fillStyle = cloth
    this.roundRect(ctx, -7.3, -5.7, 14.6, 14.2, 3); ctx.fill()
    ctx.fillStyle = trim
    ctx.beginPath(); ctx.moveTo(-6.8, -4); ctx.lineTo(6.8, -4); ctx.lineTo(4.8, 0); ctx.lineTo(-4.8, 0); ctx.closePath(); ctx.fill()
    ctx.strokeStyle = trim; ctx.lineWidth = 1.7
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 8); ctx.stroke()

    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 6
    ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(-13, 4); ctx.moveTo(6, -2); ctx.lineTo(11, 4); ctx.stroke()
    ctx.strokeStyle = cloth; ctx.lineWidth = 3.4
    ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(-13, 4); ctx.moveTo(6, -2); ctx.lineTo(11, 4); ctx.stroke()

    this.drawFigureEquipment(ctx, role, cloth, trim, glyph)

    ctx.fillStyle = PAL.ink
    ctx.beginPath(); ctx.arc(0, -11, 8.2, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = skin
    ctx.beginPath(); ctx.arc(-1.2, -10.4, 6.3, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = role === 'assassin' ? PAL.ink : cloth
    ctx.beginPath(); ctx.arc(0, -12.8, 7, Math.PI, Math.PI * 2); ctx.fill()
    if (role === 'assassin') {
      ctx.fillStyle = cloth
      ctx.beginPath(); ctx.moveTo(-7, -9); ctx.lineTo(7, -9); ctx.lineTo(5, -5); ctx.lineTo(-6, -5); ctx.closePath(); ctx.fill()
    }
    ctx.fillStyle = PAL.ink
    ctx.beginPath(); ctx.arc(-3.6, -9.8, 0.9, 0, Math.PI * 2); ctx.arc(1, -9.8, 0.9, 0, Math.PI * 2); ctx.fill()

    if (role === 'heroine') {
      ctx.fillStyle = PAL.ink
      ctx.beginPath(); ctx.arc(2, -17, 5, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = trim; ctx.lineWidth = 2
      ctx.beginPath(); ctx.moveTo(-5, -17); ctx.lineTo(-2, -21); ctx.lineTo(0, -18); ctx.lineTo(3, -22); ctx.lineTo(6, -17); ctx.stroke()
    } else {
      ctx.fillStyle = trim
      ctx.beginPath(); ctx.moveTo(-7, -14); ctx.lineTo(0, -20); ctx.lineTo(7, -14); ctx.lineTo(5, -10); ctx.lineTo(-5, -10); ctx.closePath(); ctx.fill()
    }

    if (role === 'warlord') {
      ctx.fillStyle = PAL.ink
      ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(0, 2); ctx.lineTo(5, -6); ctx.closePath(); ctx.fill()
      ctx.strokeStyle = trim; ctx.lineWidth = 3
      ctx.beginPath(); ctx.moveTo(-5, -18); ctx.lineTo(-10, -23); ctx.moveTo(5, -18); ctx.lineTo(10, -23); ctx.stroke()
    }
    ctx.restore()
  }

  private drawFigureEquipment(ctx: CanvasRenderingContext2D, role: EnemyFigureRole | 'heroine', cloth: string, trim: string, glyph: string): void {
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 4.8
    if (role === 'heroine' || role === 'assassin') {
      ctx.beginPath(); ctx.moveTo(-11, 3); ctx.lineTo(-25, -2); ctx.stroke()
      ctx.strokeStyle = role === 'heroine' ? PAL.skillCore : trim; ctx.lineWidth = 2.2
      ctx.beginPath(); ctx.moveTo(-11, 3); ctx.lineTo(-25, -2); ctx.stroke()
      ctx.fillStyle = trim
      ctx.beginPath(); ctx.moveTo(-29, -3); ctx.lineTo(-23, -6); ctx.lineTo(-24, 1); ctx.closePath(); ctx.fill()
      if (role === 'assassin') {
        ctx.strokeStyle = trim; ctx.lineWidth = 2.2
        ctx.beginPath(); ctx.moveTo(10, 4); ctx.lineTo(20, 11); ctx.stroke()
      }
      return
    }
    if (role === 'shieldbearer') {
      ctx.fillStyle = PAL.ink
      this.roundRect(ctx, -21, -5, 13, 19, 4); ctx.fill()
      ctx.fillStyle = cloth
      this.roundRect(ctx, -19.5, -3.5, 10, 16, 3); ctx.fill()
      ctx.strokeStyle = trim; ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.moveTo(-14.5, -2); ctx.lineTo(-14.5, 11); ctx.stroke()
      return
    }
    if (role === 'archer') {
      ctx.strokeStyle = trim; ctx.lineWidth = 2.4
      ctx.beginPath(); ctx.arc(-16, 2, 9, Math.PI * 0.55, Math.PI * 1.45); ctx.stroke()
      ctx.strokeStyle = PAL.white; ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(-17, -7); ctx.lineTo(-17, 11); ctx.stroke()
      ctx.fillStyle = trim
      ctx.beginPath(); ctx.moveTo(-26, 2); ctx.lineTo(-21, -1); ctx.lineTo(-21, 5); ctx.closePath(); ctx.fill()
      return
    }
    if (role === 'mystic') {
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 5
      ctx.beginPath(); ctx.moveTo(-17, -10); ctx.lineTo(-17, 14); ctx.stroke()
      ctx.strokeStyle = trim; ctx.lineWidth = 2.4
      ctx.beginPath(); ctx.moveTo(-17, -10); ctx.lineTo(-17, 14); ctx.stroke()
      ctx.fillStyle = trim
      ctx.beginPath(); ctx.moveTo(-22, -13); ctx.lineTo(-12, -13); ctx.lineTo(-17, -6); ctx.closePath(); ctx.fill()
      return
    }
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 5
    ctx.beginPath(); ctx.moveTo(-25, 0); ctx.lineTo(16, 5); ctx.stroke()
    ctx.strokeStyle = trim; ctx.lineWidth = 2.2
    ctx.beginPath(); ctx.moveTo(-25, 0); ctx.lineTo(16, 5); ctx.stroke()
    ctx.fillStyle = trim
    ctx.beginPath(); ctx.moveTo(-31, -1); ctx.lineTo(-24, -5); ctx.lineTo(-25, 4); ctx.closePath(); ctx.fill()
    if (role === 'warlord') {
      ctx.fillStyle = cloth
      ctx.beginPath(); ctx.moveTo(-31, -1); ctx.lineTo(-24, -10); ctx.lineTo(-20, -3); ctx.closePath(); ctx.fill()
      ctx.fillStyle = PAL.ink
      ctx.font = 'bold 7px "PingFang SC", "Noto Sans SC", sans-serif'
      ctx.fillText(glyph, -25, -4)
    }
  }

  private drawBolts(ctx: CanvasRenderingContext2D): void {
    for (const b of this.bolts) {
      const core = b.kind === 'skill' ? PAL.skillCore : b.kind === 'wingman' ? PAL.wing : PAL.auto
      const glow = b.kind === 'skill' ? PAL.skill : b.kind === 'wingman' ? PAL.wing : PAL.auto
      ctx.fillStyle = glow
      ctx.globalAlpha = 0.4
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 4, 0, Math.PI * 2); ctx.fill()
      ctx.globalAlpha = 1
      ctx.fillStyle = core
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill()
    }
  }

  private drawNovas(ctx: CanvasRenderingContext2D): void {
    for (const n of this.novas) {
      const a = 1 - n.r / n.max
      ctx.strokeStyle = `rgba(236, 193, 99, ${Math.max(0, a)})`
      ctx.lineWidth = 8
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.stroke()
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      const a = 1 - p.life / p.max
      ctx.globalAlpha = Math.max(0, a)
      ctx.fillStyle = p.color
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * a + 0.5, 0, Math.PI * 2); ctx.fill()
    }
    ctx.globalAlpha = 1
  }

  private drawAim(ctx: CanvasRenderingContext2D): void {
    ctx.strokeStyle = 'rgba(120, 226, 244, 0.25)'
    ctx.lineWidth = 2
    ctx.setLineDash([6, 10])
    ctx.beginPath(); ctx.moveTo(HERO.x, HERO.y); ctx.lineTo(this.aimX, this.aimY); ctx.stroke()
    ctx.setLineDash([])
    ctx.strokeStyle = PAL.skill
    ctx.lineWidth = 2
    ctx.beginPath(); ctx.arc(this.aimX, this.aimY, 12, 0, Math.PI * 2); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(this.aimX - 18, this.aimY); ctx.lineTo(this.aimX - 6, this.aimY); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(this.aimX + 6, this.aimY); ctx.lineTo(this.aimX + 18, this.aimY); ctx.stroke()
  }

  private drawCallouts(ctx: CanvasRenderingContext2D): void {
    for (const c of this.callouts) {
      const t = c.life / c.max
      const scale = t < 0.25 ? 0.6 + (t / 0.25) * 0.5 : 1.1 - (t - 0.25) * 0.12
      const alpha = t < 0.8 ? 1 : 1 - (t - 0.8) / 0.2
      ctx.save()
      ctx.globalAlpha = Math.max(0, alpha)
      ctx.translate(WIDTH / 2, HEIGHT * 0.3)
      ctx.scale(scale, scale)
      ctx.fillStyle = c.color
      ctx.font = 'bold 60px "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.shadowColor = 'rgba(0,0,0,0.6)'
      ctx.shadowBlur = 16
      ctx.fillText(c.text, 0, 0)
      ctx.restore()
    }
  }

  private roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    const rr = Math.min(r, w / 2, h / 2)
    ctx.beginPath()
    ctx.moveTo(x + rr, y)
    ctx.arcTo(x + w, y, x + w, y + h, rr)
    ctx.arcTo(x + w, y + h, x, y + h, rr)
    ctx.arcTo(x, y + h, x, y, rr)
    ctx.arcTo(x, y, x + w, y, rr)
    ctx.closePath()
  }
}

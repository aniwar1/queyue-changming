import type { GameAudio } from './audio'
import type { GameConfig, HeroDef, MonsterDef, PartnerDef, SkillDef, SkillEffectKey, SkillTrack, StageDef } from './runtimeConfig'

const WIDTH = 1280
const HEIGHT = 720
const HERO = { x: 220, y: 360, r: 19 }
const BASE = { x: 112, y: 360, r: 43 }
const LANE_TOP = 128
const LANE_BOTTOM = 592
const BARRIER_X = 180

export type Status = 'playing' | 'choosing' | 'gameover' | 'victory'
type StagePhase = 'break' | 'minions' | 'boss' | 'final'
type EnemyKind = 'minion' | 'boss'
type BoltKind = 'skill' | 'auto' | 'wingman'
export type EnemyFigureRole = 'spearman' | 'shieldbearer' | 'archer' | 'assassin' | 'mystic' | 'warlord'

export interface SkillChoiceView { id: string; track: SkillTrack; name: string; desc: string }
export interface GameSnapshot {
  wave: number; stage: number; stageName: string; stagePhase: string; level: number; xp: number; nextXp: number
  choices: SkillChoiceView[]; score: number; kills: number; crystalHp: number; crystalMax: number; ultFrac: number
  status: Status; seconds: number; barrierHp: number; barrierMax: number; barrierActive: boolean; wingmen: number; partnerNames: string[]; bossAlive: number
}
export interface GameCallbacks { onState: (snapshot: GameSnapshot) => void }
export interface GameOptions { config: GameConfig; hero: HeroDef; audio: GameAudio | null }

interface Enemy extends MonsterDef { uid: number; x: number; y: number; maxHp: number; hitFlash: number; slow: number; stun: number; burn: number }
interface Bolt {
  x: number; y: number; vx: number; vy: number; baseVx: number; baseVy: number; r: number; dmg: number; pierce: number
  chain: number; splash: number; knockback: number; kind: BoltKind; form: number; age: number; phase: number; hitIds: Set<number>
}
interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string }
interface Ring { x: number; y: number; r: number; max: number; life: number; color: string }
interface Trace { points: Array<{ x: number; y: number }>; life: number; max: number; width: number; color: string }
interface Callout { text: string; life: number; max: number; color: string }
interface Wingman { angle: number; cd: number; partner: PartnerDef }

const PAL = {
  floor1: 'rgb(17, 30, 29)', floor2: 'rgb(9, 19, 19)', lane: 'rgb(28, 45, 40)', edge: 'rgb(119, 99, 59)',
  grid: 'rgba(202, 178, 110, 0.09)', river: 'rgba(70, 126, 116, 0.16)', portal: 'rgb(177, 58, 47)',
  gold: 'rgb(222, 181, 91)', paper: 'rgb(247, 230, 183)', ink: 'rgb(13, 25, 24)', white: 'rgb(239, 230, 205)',
  jade: 'rgb(89, 188, 170)', wing: 'rgb(112, 194, 150)', danger: 'rgb(190, 72, 57)', hp: 'rgb(113, 181, 111)',
} as const

const SHIELD = new Set(['iron_guard', 'stone_bruiser', 'shield_gnoll', 'mirror_knight', 'abyss_colossus'])
const ARCHER = new Set(['storm_scout', 'sun_archer', 'war_drummer'])
const ASSASSIN = new Set(['shadow_runner', 'blade_wisp', 'void_tick', 'plague_rat', 'moon_assassin', 'crystal_spider'])
const MYSTIC = new Set(['venom_crawler', 'frostling', 'scarlet_mage'])

export function getEnemyFigureRole(id: string, kind: EnemyKind): EnemyFigureRole {
  if (kind === 'boss') return 'warlord'
  if (SHIELD.has(id)) return 'shieldbearer'
  if (ARCHER.has(id)) return 'archer'
  if (ASSASSIN.has(id)) return 'assassin'
  if (MYSTIC.has(id)) return 'mystic'
  return 'spearman'
}

export class WangRongGame {
  private ctx: CanvasRenderingContext2D
  private raf = 0
  private config: GameConfig
  private hero: HeroDef
  private audio: GameAudio | null
  private stage: StageDef
  private minions = new Map<string, MonsterDef>()
  private bosses = new Map<string, MonsterDef>()
  private status: Status = 'playing'
  private stagePhase: StagePhase = 'break'
  private stageIndex = 0
  private stageTimer = 8
  private minionsLeft = 0
  private spawnTimer = 0
  private bossSpawned = false
  private score = 0
  private kills = 0
  private crystalMax = 140
  private crystalHp = 140
  private playFrames = 0
  private tick = 0
  private enemyUid = 0
  private enemies: Enemy[] = []
  private bolts: Bolt[] = []
  private particles: Particle[] = []
  private rings: Ring[] = []
  private traces: Trace[] = []
  private callouts: Callout[] = []
  private wingmen: Wingman[] = []
  private level = 1
  private xp = 0
  private nextXp = 58
  private upgradeCount = 0
  private choices: SkillDef[] = []
  private acquired = new Set<string>()
  private affinity = new Map<SkillTrack, number>()
  private firing = false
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
    canvas.width = WIDTH
    canvas.height = HEIGHT
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('2D canvas context unavailable')
    this.ctx = ctx
    this.resetStats()
    canvas.addEventListener('pointerdown', this.onDown)
    canvas.addEventListener('pointermove', this.onMove)
    window.addEventListener('pointerup', this.onUp)
    window.addEventListener('keydown', this.onKey)
    canvas.addEventListener('contextmenu', this.onContext)
  }

  start(): void {
    const loop = () => { this.update(); this.render(); this.raf = requestAnimationFrame(loop) }
    this.raf = requestAnimationFrame(loop)
    this.emit()
  }
  destroy(): void {
    cancelAnimationFrame(this.raf)
    this.canvas.removeEventListener('pointerdown', this.onDown)
    this.canvas.removeEventListener('pointermove', this.onMove)
    window.removeEventListener('pointerup', this.onUp)
    window.removeEventListener('keydown', this.onKey)
    this.canvas.removeEventListener('contextmenu', this.onContext)
  }
  restart(): void {
    this.status = 'playing'; this.stagePhase = 'break'; this.stageIndex = 0; this.stage = this.config.stages[0]; this.stageTimer = 8
    this.minionsLeft = 0; this.spawnTimer = 0; this.bossSpawned = false; this.score = 0; this.kills = 0; this.playFrames = 0; this.tick = 0
    this.enemies = []; this.bolts = []; this.particles = []; this.rings = []; this.traces = []; this.callouts = []; this.wingmen = []
    this.level = 1; this.xp = 0; this.nextXp = 58; this.upgradeCount = 0; this.choices = []; this.acquired.clear(); this.affinity.clear()
    this.firing = false; this.fireTimer = 0; this.autoTimer = 0; this.ultTimer = 0; this.resetStats(); this.emit()
  }
  snapshot(): GameSnapshot {
    return {
      wave: this.stage.id, stage: this.stage.id, stageName: this.stage.name, stagePhase: this.phaseText(), level: this.level,
      xp: Math.floor(this.xp), nextXp: this.nextXp, choices: this.choices.map(({ id, track, name, desc }) => ({ id, track, name, desc })),
      score: this.score, kills: this.kills, crystalHp: Math.max(0, Math.ceil(this.crystalHp)), crystalMax: this.crystalMax,
      ultFrac: Math.min(1, 1 - this.ultTimer / this.ultCd()), status: this.status, seconds: Math.floor(this.playFrames / 60),
      barrierHp: Math.max(0, Math.ceil(this.barrierHp)), barrierMax: Math.max(0, Math.ceil(this.barrierMax)),
      barrierActive: this.barrierHp > 0, wingmen: this.wingmen.length, partnerNames: this.wingmen.map((wing) => wing.partner.name), bossAlive: this.enemies.filter((enemy) => enemy.kind === 'boss').length,
    }
  }
  castUltimate(): void { this.castUlt() }
  selectSkill(skillId: string): void {
    if (this.status !== 'choosing') return
    const skill = this.choices.find((choice) => choice.id === skillId)
    if (!skill) return
    this.acquired.add(skill.id)
    this.affinity.set(skill.track, (this.affinity.get(skill.track) ?? 0) + 1)
    for (const effect of skill.effects) this.applyEffect(effect.key, effect.value)
    this.pushCallout(skill.name, PAL.gold)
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
      xpGain: 1, scoreGain: 1, choiceLuck: 0, nextXpMul: 1, bossDamage: 1, bossArmorBreak: 0, execute: 0 }
  }
  private resetStats(): void {
    this.stats = this.makeStats()
    for (const [key, value] of Object.entries(this.hero.baseStats)) if (key in this.stats && Number.isFinite(value)) (this.stats as any)[key] = value
    this.crystalMax = 140 + Number(this.hero.baseStats.crystalBonus ?? 0)
    this.crystalHp = this.crystalMax
    this.barrierUnlocked = false; this.barrierHp = 0; this.barrierMax = 0; this.barrierTimer = 0; this.barrierDuration = 900
    this.barrierCooldown = 0; this.barrierCooldownBase = 540; this.barrierThorns = 4; this.barrierRegen = 0; this.barrierSlow = 0
  }
  private phaseText(): string {
    if (this.status === 'choosing') return '升级'; if (this.status === 'victory') return '通关'
    if (this.stagePhase === 'break') return '准备'; if (this.stagePhase === 'minions') return '敌群'; if (this.stagePhase === 'boss') return '首领'; return '最终战'
  }
  private emit(): void { this.cb.onState(this.snapshot()) }
  private fireCd(): number { return Math.max(3, Math.round(11 * this.stats.fireCdMul)) }
  private ultCd(): number { return Math.max(150, Math.round(480 * this.stats.ultCdMul)) }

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
    if (this.status === 'playing' && (event.code === 'Space' || event.code === 'KeyR')) { event.preventDefault(); this.castUlt() }
  }
  private worldPoint(event: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect()
    return { x: ((event.clientX - rect.left) / rect.width) * WIDTH, y: ((event.clientY - rect.top) / rect.height) * HEIGHT }
  }

  private startStage(index: number): void {
    this.stageIndex = index; this.stage = this.config.stages[index]; this.stagePhase = this.stage.final ? 'final' : 'minions'
    this.minionsLeft = this.stage.minionCount; this.spawnTimer = 20; this.bossSpawned = false
    if (this.stage.final) this.spawnBosses()
    this.pushCallout(this.stage.final ? '五首领齐至' : `第 ${this.stage.id} 关`, this.stage.final ? PAL.gold : PAL.danger)
    this.emit()
  }
  private updateStage(): void {
    if (this.stagePhase === 'break') { if (--this.stageTimer <= 0) this.startStage(this.stageIndex); return }
    if (this.minionsLeft > 0) {
      if (--this.spawnTimer <= 0) {
        const burst = this.stage.final || this.stage.id >= 5 ? 2 : 1
        for (let i = 0; i < burst && this.minionsLeft > 0; i++) { this.spawnMinion(); this.minionsLeft-- }
        this.spawnTimer = Math.max(9, this.stage.spawnEvery - Math.floor(this.level / 7))
      }
    }
    if (this.stagePhase === 'minions' && this.minionsLeft <= 0 && this.enemies.length === 0) { this.stagePhase = 'boss'; this.spawnBosses(); this.emit() }
    if (this.stagePhase === 'boss' && this.bossSpawned && this.enemies.length === 0) this.clearStage()
    if (this.stagePhase === 'final' && this.minionsLeft <= 0 && this.enemies.length === 0) this.win()
  }
  private spawnMinion(): void {
    const ids = this.stage.minionIds; const id = ids[(this.tick + this.minionsLeft * 7 + this.kills * 3) % ids.length]
    const template = this.minions.get(id) ?? this.config.monsters.find((monster) => monster.kind === 'minion')
    if (template) this.enemies.push(this.makeEnemy(template))
  }
  private spawnBosses(): void {
    this.bossSpawned = true; this.audio?.play('boss_spawn')
    const templates = this.stage.bossIds.map((id) => this.bosses.get(id)).filter(Boolean) as MonsterDef[]
    templates.forEach((template, index) => {
      const y = templates.length === 1 ? 360 : LANE_TOP + 66 + index * ((LANE_BOTTOM - LANE_TOP - 132) / Math.max(1, templates.length - 1))
      this.enemies.push(this.makeEnemy(template, y))
    })
    this.pushCallout(templates.length > 1 ? '五首领齐至' : templates[0]?.name ?? '首领', PAL.gold)
  }
  private makeEnemy(template: MonsterDef, fixedY?: number): Enemy {
    const scale = template.kind === 'boss' ? this.stage.hpScale * (this.stage.final ? 0.86 : 1) : this.stage.hpScale
    const hp = Math.ceil(template.hp * scale + this.stage.id * 2)
    return { ...template, uid: ++this.enemyUid, x: WIDTH + (template.kind === 'boss' ? 80 : 42),
      y: fixedY ?? LANE_TOP + 32 + ((this.tick * 53 + this.enemies.length * 97) % (LANE_BOTTOM - LANE_TOP - 64)),
      hp, maxHp: hp, speed: template.speed * this.stage.speedScale, hitFlash: 0, slow: 0, stun: 0, burn: 0 }
  }
  private clearStage(): void {
    this.score += Math.round(this.stage.id * 600 * this.stats.scoreGain); this.gainXp(64 + this.stage.id * 18)
    const next = this.stageIndex + 1
    if (next >= this.config.stages.length) { this.win(); return }
    this.stageIndex = next; this.stage = this.config.stages[next]; this.stagePhase = 'break'; this.stageTimer = 150; this.emit()
  }

  private gainXp(amount: number): void { this.xp += amount * this.stats.xpGain; if (this.status === 'playing' && this.xp >= this.nextXp) this.levelUp() }
  private levelUp(): void {
    this.xp -= this.nextXp; this.level++; this.upgradeCount++; this.nextXp = Math.max(58, Math.round((58 + this.level * 22) * this.stats.nextXpMul))
    this.choices = this.rollChoices(); this.status = 'choosing'; this.firing = false; this.audio?.play('level_up'); this.emit()
  }
  private rollChoices(): SkillDef[] {
    let pool = this.config.skills.filter((skill) => !this.acquired.has(skill.id))
    if (pool.length < 3) { this.acquired.clear(); pool = this.config.skills.slice() }
    if (this.upgradeCount > 0 && this.upgradeCount % 5 === 0) {
      return (['projectile', 'ultimate', 'wingman'] as SkillTrack[]).map((track) => this.pickWeighted(pool.filter((skill) => skill.track === track)))
    }
    const result: SkillDef[] = []
    while (result.length < 3 && pool.length) { const picked = this.pickWeighted(pool); result.push(picked); pool = pool.filter((skill) => skill.id !== picked.id) }
    return result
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
      case 'attackForm': this.stats.attackForm = Math.max(0, Math.min(9, value)); break
      case 'ultForm': this.stats.ultForm = Math.max(0, Math.min(7, value)); break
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
    if (!this.barrierUnlocked) { this.barrierUnlocked = true; this.barrierMax = Math.max(this.barrierMax, 90); this.barrierHp = this.barrierMax; this.barrierTimer = this.barrierDuration }
    else this.barrierHp = Math.min(this.barrierMax, this.barrierHp + 30)
  }
  private addWingmen(count: number): void {
    const target = Math.min(8, this.wingmen.length + count)
    while (this.wingmen.length < target) {
      const used = new Set(this.wingmen.map((wing) => wing.partner.id))
      const partner = this.config.partners.find((candidate) => !used.has(candidate.id)) ?? this.config.partners[this.wingmen.length % this.config.partners.length]
      if (!partner) return
      this.wingmen.push({ angle: (this.wingmen.length / Math.max(1, target)) * Math.PI * 2, cd: 12 + this.wingmen.length * 6, partner })
      this.pushCallout(`结识 ${partner.name}`, partner.accent)
    }
  }

  private fireAttack(): void {
    const form = this.stats.attackForm
    const angle = Math.atan2(this.aimY - HERO.y, this.aimX - HERO.x)
    const mode = this.config.attackModes.find((item) => item.id === form)
    this.audio?.play(mode?.soundCue ?? (form === 8 ? 'laser_fire' : form === 2 || form === 9 ? 'sword_fire' : 'wave_fire'))
    if (form === 8) { this.fireLaser(angle); return }
    const baseCount = form === 3 || form === 7 ? 5 : form === 4 ? 2 : form === 9 ? 4 : this.stats.multishot
    const count = Math.max(baseCount, this.stats.multishot)
    const spread = form === 3 || form === 7 ? 0.62 : count === 1 ? 0 : Math.min(0.42, 0.08 * (count - 1))
    for (let index = 0; index < count; index++) {
      const offset = count === 1 ? 0 : -spread / 2 + (spread * index) / (count - 1)
      const damageMul = form === 3 ? 0.72 : form === 9 ? 0.68 : 1
      const baseRadius = form === 0 ? 11 : form === 6 ? 8 : form === 7 ? 5 : form === 9 ? 5 : 4.5
      const radius = baseRadius * this.stats.projectileScale
      const speed = (form === 6 ? 9 : form === 0 ? 11 : 14) * this.stats.boltSpeedMul
      this.spawnBolt(angle + offset, HERO.x, HERO.y, this.stats.boltDamage * damageMul, speed, radius,
        form === 0 ? Math.max(4, this.stats.boltPierce) : this.stats.boltPierce,
        form === 5 ? Math.max(3, this.stats.chain) : this.stats.chain,
        form === 6 ? Math.max(92, this.stats.splash) : this.stats.splash, this.stats.knockback, 'skill', form, index)
    }
  }
  private fireLaser(angle: number): void {
    const end = { x: HERO.x + Math.cos(angle) * 1200, y: HERO.y + Math.sin(angle) * 1200 }
    const width = (6 + Math.min(4, this.stats.multishot)) * this.stats.projectileScale
    this.traces.push({ points: [{ x: HERO.x + 18, y: HERO.y }, end], life: 0, max: 9, width, color: this.attackColor() })
    for (const enemy of this.enemies) if (this.distanceToSegment(enemy.x, enemy.y, HERO.x, HERO.y, end.x, end.y) <= enemy.r + width) this.damageEnemy(enemy, this.stats.boltDamage, this.attackColor())
    this.resolveDeaths()
  }
  private spawnBolt(angle: number, x: number, y: number, dmg: number, speed: number, r: number, pierce: number, chain: number, splash: number, knockback: number, kind: BoltKind, form = -1, phase = 0): void {
    const vx = Math.cos(angle) * speed; const vy = Math.sin(angle) * speed
    this.bolts.push({ x: x + Math.cos(angle) * HERO.r, y: y + Math.sin(angle) * HERO.r, vx, vy, baseVx: vx, baseVy: vy, r, dmg, pierce, chain, splash, knockback, kind, form, age: 0, phase, hitIds: new Set() })
  }
  private castUlt(): void {
    if (this.status !== 'playing' || this.ultTimer > 0) return
    this.ultTimer = this.ultCd(); this.audio?.play('ultimate')
    const form = this.config.ultimateForms.find((item) => item.id === this.stats.ultForm)
    const color = form?.color ?? PAL.gold
    this.rings.push({ x: HERO.x, y: HERO.y, r: 0, max: this.stats.ultRadius, life: 0, color })
    for (const enemy of this.enemies) {
      const d = Math.hypot(enemy.x - HERO.x, enemy.y - HERO.y)
      if (d > this.stats.ultRadius + enemy.r) continue
      this.damageEnemy(enemy, this.stats.ultDamage, color, false)
      if (enemy.hp / enemy.maxHp <= this.stats.ultExecute) enemy.hp = 0
      if (this.stats.ultFreeze > 0) enemy.stun = Math.max(enemy.stun, this.stats.ultFreeze)
      const angle = Math.atan2(enemy.y - HERO.y, enemy.x - HERO.x); enemy.x += Math.cos(angle) * this.stats.ultKnockback; enemy.y += Math.sin(angle) * this.stats.ultKnockback
    }
    this.resolveDeaths(); this.burst(HERO.x, HERO.y, color, 42); this.emit()
  }

  private update(): void {
    this.tick++; this.updateEffects()
    if (this.status !== 'playing') return
    this.playFrames++; if (this.ultTimer > 0) this.ultTimer--; this.updateBarrier(); this.updateStage()
    if (this.fireTimer > 0) this.fireTimer--
    if (this.firing && this.fireTimer <= 0) { this.fireAttack(); this.fireTimer = this.fireCd() }
    if (--this.autoTimer <= 0) { this.autoAttack(); this.autoTimer = Math.max(9, Math.round(40 * this.stats.autoCdMul)) }
    this.updateWingmen()
    for (const enemy of this.enemies) {
      if (enemy.hitFlash > 0) enemy.hitFlash--; if (enemy.slow > 0) enemy.slow--; if (enemy.stun > 0) enemy.stun--
      if (enemy.burn > 0 && this.tick % 24 === 0) { this.damageEnemy(enemy, enemy.burn, 'rgb(239, 111, 48)', false); this.audio?.play('flame_burn') }
      if (enemy.hp <= 0 || this.hitBarrier(enemy) || enemy.stun > 0) continue
      const dx = BASE.x - enemy.x; const dy = BASE.y - enemy.y; const distance = Math.hypot(dx, dy) || 1
      if (distance < BASE.r + enemy.r) {
        this.crystalHp -= Math.max(1, enemy.dmg * (1 - this.stats.damageReduction)); enemy.hp = -999; this.burst(enemy.x, enemy.y, PAL.danger, 12)
        if (this.crystalHp <= 0) { this.crystalHp = 0; this.gameOver() }
      } else {
        const slow = enemy.slow > 0 ? Math.max(0.25, 1 - this.stats.slowPower) : 1; enemy.x += (dx / distance) * enemy.speed * slow; enemy.y += (dy / distance) * enemy.speed * slow
      }
    }
    this.resolveDeaths(); this.updateBolts(); if (this.playFrames % 20 === 0) this.emit()
  }
  private updateBolts(): void {
    const live: Bolt[] = []
    for (const bolt of this.bolts) {
      bolt.age++
      if (bolt.form === 1 || bolt.form === 9) this.steerBolt(bolt, bolt.form === 9 ? 0.2 : 0.12)
      if (bolt.form === 2 && bolt.age === 32) { const a = Math.atan2(HERO.y - bolt.y, HERO.x - bolt.x); const speed = Math.hypot(bolt.vx, bolt.vy); bolt.vx = Math.cos(a) * speed; bolt.vy = Math.sin(a) * speed; bolt.hitIds.clear() }
      if (bolt.form === 4) { const wave = Math.sin(bolt.age * 0.36 + bolt.phase * Math.PI) * 2.8; const len = Math.hypot(bolt.baseVx, bolt.baseVy) || 1; bolt.x += bolt.vx + (-bolt.baseVy / len) * wave; bolt.y += bolt.vy + (bolt.baseVx / len) * wave } else { bolt.x += bolt.vx; bolt.y += bolt.vy }
      if (bolt.age > 96 || bolt.x < -60 || bolt.x > WIDTH + 60 || bolt.y < -60 || bolt.y > HEIGHT + 60) continue
      let consumed = false
      for (const enemy of this.enemies) {
        if (enemy.hp <= 0 || bolt.hitIds.has(enemy.uid) || Math.hypot(bolt.x - enemy.x, bolt.y - enemy.y) >= bolt.r + enemy.r) continue
        bolt.hitIds.add(enemy.uid); const color = bolt.kind === 'skill' ? this.attackColor() : bolt.kind === 'wingman' ? PAL.wing : PAL.jade
        this.damageEnemy(enemy, bolt.dmg, color)
        if (bolt.form === 7) enemy.slow = Math.max(enemy.slow, 120)
        if (bolt.knockback > 0) enemy.x += bolt.knockback
        if (bolt.splash > 0) { this.splash(enemy, bolt.splash, bolt.dmg * 0.55, color); if (bolt.form === 6) { this.audio?.play('explosion'); this.rings.push({ x: enemy.x, y: enemy.y, r: 0, max: bolt.splash, life: 0, color }) } }
        if (bolt.chain > 0) { this.chainFrom(enemy, bolt.chain, bolt.dmg * 0.64, color); this.audio?.play('chain_lightning') }
        if (bolt.pierce > 0) bolt.pierce--; else { consumed = true; break }
      }
      this.resolveDeaths(); if (!consumed) live.push(bolt)
    }
    this.bolts = live
  }
  private steerBolt(bolt: Bolt, amount: number): void {
    const target = this.findTarget(bolt.x, bolt.y, 620); if (!target) return
    const speed = Math.hypot(bolt.vx, bolt.vy); const angle = Math.atan2(target.y - bolt.y, target.x - bolt.x)
    bolt.vx = bolt.vx * (1 - amount) + Math.cos(angle) * speed * amount; bolt.vy = bolt.vy * (1 - amount) + Math.sin(angle) * speed * amount
  }
  private autoAttack(): void { const target = this.findTarget(HERO.x, HERO.y, this.stats.autoRange); if (target) this.spawnBolt(Math.atan2(target.y - HERO.y, target.x - HERO.x), HERO.x, HERO.y, this.stats.autoDamage, 11, 3.5, 0, 0, 0, 0, 'auto') }
  private updateWingmen(): void {
    this.wingmen.forEach((wing, index) => {
      wing.angle += 0.032; if (wing.cd > 0) wing.cd--; const p = this.wingPos(wing, index)
      const target = this.findTarget(p.x, p.y, this.stats.wingmanRange)
      if (target && wing.cd <= 0) {
        const damage = this.stats.wingmanDamage * wing.partner.damageMul
        this.spawnBolt(Math.atan2(target.y - p.y, target.x - p.x), p.x, p.y, damage, 12, 3.5, this.stats.wingmanPierce, wing.partner.attackStyle === 'chain' ? 1 : 0, this.stats.wingmanSplash, 0, 'wingman')
        wing.cd = Math.max(10, Math.round(42 * this.stats.wingmanCdMul / Math.max(.5, wing.partner.cadenceMul)))
      }
    })
  }
  private wingPos(wing: Wingman, index: number): { x: number; y: number } { const a = wing.angle + index / Math.max(1, this.wingmen.length) * Math.PI * 2; return { x: HERO.x + Math.cos(a) * (58 + Math.floor(index / 4) * 20), y: HERO.y + Math.sin(a) * (58 + Math.floor(index / 4) * 20) } }
  private findTarget(x: number, y: number, range: number): Enemy | null { let target: Enemy | null = null; let best = range; for (const enemy of this.enemies) { const d = Math.hypot(enemy.x - x, enemy.y - y); if (enemy.hp > 0 && d < best) { best = d; target = enemy } } return target }
  private damageEnemy(enemy: Enemy, raw: number, color: string, control = true): void {
    const armor = Math.max(0, enemy.armor - (enemy.kind === 'boss' ? this.stats.bossArmorBreak : 0)); let damage = Math.max(1, raw * (enemy.kind === 'boss' ? this.stats.bossDamage : 1) - armor * 0.45)
    if (Math.random() < this.stats.critChance) damage *= this.stats.critDamage
    enemy.hp -= damage; enemy.hitFlash = 5; this.audio?.play('enemy_hit')
    if (this.stats.execute > 0 && enemy.hp / enemy.maxHp <= this.stats.execute) enemy.hp = 0
    if (control) { if (this.stats.burn > 0) enemy.burn = Math.max(enemy.burn, this.stats.burn); if (Math.random() < this.stats.slowChance) enemy.slow = Math.max(enemy.slow, 90); if (Math.random() < this.stats.stunChance) enemy.stun = Math.max(enemy.stun, 36) }
    this.burst(enemy.x, enemy.y, color, enemy.kind === 'boss' ? 8 : 3)
  }
  private splash(origin: Enemy, radius: number, damage: number, color: string): void { for (const enemy of this.enemies) if (enemy !== origin && enemy.hp > 0 && Math.hypot(enemy.x - origin.x, enemy.y - origin.y) < radius + enemy.r) this.damageEnemy(enemy, damage, color, false) }
  private chainFrom(origin: Enemy, count: number, damage: number, color: string): void {
    let current = origin; const points = [{ x: current.x, y: current.y }]; const used = new Set([origin.uid])
    for (let i = 0; i < count; i++) { let target: Enemy | null = null; let best = 190; for (const enemy of this.enemies) { const d = Math.hypot(enemy.x - current.x, enemy.y - current.y); if (!used.has(enemy.uid) && enemy.hp > 0 && d < best) { best = d; target = enemy } } if (!target) break; used.add(target.uid); this.damageEnemy(target, damage, color, false); points.push({ x: target.x, y: target.y }); current = target }
    if (points.length > 1) this.traces.push({ points, life: 0, max: 12, width: 4, color })
  }
  private resolveDeaths(): void { const alive: Enemy[] = []; for (const enemy of this.enemies) { if (enemy.hp <= 0) this.onKill(enemy); else alive.push(enemy) } this.enemies = alive }
  private onKill(enemy: Enemy): void {
    this.kills++; this.score += Math.round(enemy.score * this.stats.scoreGain); this.gainXp(enemy.kind === 'boss' ? 105 + this.stage.id * 16 : 15 + Math.min(16, enemy.maxHp / 6)); this.audio?.play('enemy_death')
    if (this.stats.repairOnKill > 0) this.crystalHp = Math.min(this.crystalMax, this.crystalHp + this.stats.repairOnKill)
    this.burst(enemy.x, enemy.y, enemy.kind === 'boss' ? PAL.gold : PAL.danger, enemy.kind === 'boss' ? 40 : 15)
    this.streak = this.playFrames - this.lastKillFrame < 120 ? this.streak + 1 : 1; this.lastKillFrame = this.playFrames
    if (this.streak === 5) this.pushCallout('五连斩', PAL.gold); if (this.streak === 10) this.pushCallout('十连斩', PAL.gold); this.emit()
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
  private gameOver(): void { this.status = 'gameover'; this.firing = false; this.burst(BASE.x, BASE.y, PAL.jade, 60); this.emit() }
  private win(): void { this.status = 'victory'; this.firing = false; this.score += 8000; this.pushCallout('却月长明', PAL.gold); this.emit() }

  private updateEffects(): void {
    for (const p of this.particles) { p.vx *= 0.96; p.vy *= 0.96; p.x += p.vx; p.y += p.vy; p.life++ } this.particles = this.particles.filter((p) => p.life < p.max)
    for (const ring of this.rings) { ring.r += (ring.max - ring.r) * 0.18 + 2; ring.life++ } this.rings = this.rings.filter((ring) => ring.life < 30 && ring.r < ring.max)
    for (const trace of this.traces) trace.life++; this.traces = this.traces.filter((trace) => trace.life < trace.max)
    for (const callout of this.callouts) callout.life++; this.callouts = this.callouts.filter((callout) => callout.life < callout.max)
  }
  private burst(x: number, y: number, color: string, count: number): void { for (let i = 0; i < count; i++) { const a = i / count * Math.PI * 2 + this.tick % 7; const speed = 1.5 + i % 5; this.particles.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 0, max: 18 + i % 14, size: 2 + i % 4, color }) } }
  private pushCallout(text: string, color: string): void { this.callouts.push({ text, life: 0, max: 66, color }) }
  private attackColor(): string { return this.config.attackModes.find((mode) => mode.id === this.stats.attackForm)?.color ?? this.hero.accentColor }
  private distanceToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number { const dx = x2 - x1; const dy = y2 - y1; const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy)) }

  private render(): void {
    this.drawArena(); this.drawBase(); this.drawBarrier(); this.drawHero(); this.drawWingmen()
    for (const enemy of this.enemies) this.drawEnemy(enemy)
    this.drawBolts(); this.drawTraces(); this.drawRings(); this.drawParticles(); if (this.status === 'playing') this.drawAim(); this.drawCallouts()
  }
  private drawArena(): void {
    const c = this.ctx; const gradient = c.createLinearGradient(0, 0, WIDTH, HEIGHT); gradient.addColorStop(0, PAL.floor1); gradient.addColorStop(1, PAL.floor2); c.fillStyle = gradient; c.fillRect(0, 0, WIDTH, HEIGHT)
    c.fillStyle = PAL.lane; this.roundRect(58, LANE_TOP, WIDTH - 76, LANE_BOTTOM - LANE_TOP, 40); c.fill(); c.strokeStyle = PAL.edge; c.lineWidth = 3; this.roundRect(58, LANE_TOP, WIDTH - 76, LANE_BOTTOM - LANE_TOP, 40); c.stroke()
    c.strokeStyle = PAL.grid; c.lineWidth = 1; for (let x = 120; x < WIDTH; x += 80) { c.beginPath(); c.moveTo(x, LANE_TOP); c.lineTo(x, LANE_BOTTOM); c.stroke() } for (let y = LANE_TOP + 40; y < LANE_BOTTOM; y += 80) { c.beginPath(); c.moveTo(58, y); c.lineTo(WIDTH - 18, y); c.stroke() }
    c.strokeStyle = PAL.river; c.lineWidth = 26; c.beginPath(); c.moveTo(WIDTH * 0.64, LANE_TOP); c.lineTo(WIDTH * 0.54, LANE_BOTTOM); c.stroke(); c.fillStyle = PAL.portal; c.fillRect(WIDTH - 18, LANE_TOP + 24, 12, LANE_BOTTOM - LANE_TOP - 48)
  }
  private drawBase(): void {
    const c = this.ctx; const pulse = 0.5 + 0.5 * Math.sin(this.tick * 0.08); c.fillStyle = `rgba(89,188,170,${0.15 + pulse * 0.12})`; c.beginPath(); c.arc(BASE.x, BASE.y, BASE.r + 26 + pulse * 8, 0, Math.PI * 2); c.fill()
    c.save(); c.translate(BASE.x, BASE.y); c.rotate(Math.PI / 4); c.fillStyle = 'rgb(40,105,99)'; c.fillRect(-35, -35, 70, 70); c.fillStyle = PAL.jade; c.fillRect(-25, -25, 50, 50); c.fillStyle = PAL.paper; c.fillRect(-11, -11, 22, 22); c.restore()
  }
  private drawBarrier(): void { if (!this.barrierUnlocked || this.barrierHp <= 0) return; const c = this.ctx; c.fillStyle = 'rgba(89,188,170,0.42)'; this.roundRect(BARRIER_X - 8, LANE_TOP + 18, 16, LANE_BOTTOM - LANE_TOP - 36, 8); c.fill(); c.strokeStyle = PAL.jade; c.lineWidth = 3; this.roundRect(BARRIER_X - 12, LANE_TOP + 14, 24, LANE_BOTTOM - LANE_TOP - 28, 12); c.stroke() }
  private drawHero(): void {
    const c = this.ctx; const facing: -1 | 1 = Math.cos(Math.atan2(this.aimY - HERO.y, this.aimX - HERO.x)) < 0 ? -1 : 1
    const battleScale = Math.max(.64, Math.min(.9, Number(this.hero.visualProfile.battle_scale ?? .78)))
    const scale = 1.55 * battleScale; c.save(); c.translate(HERO.x, HERO.y); c.scale(facing * scale, scale)
    c.fillStyle = 'rgba(0,0,0,0.42)'; c.beginPath(); c.ellipse(0, 17, 14, 5, 0, 0, Math.PI * 2); c.fill(); const silhouette = this.hero.visualProfile.silhouette
    if (silhouette === 'general') { c.fillStyle = 'rgb(145,45,40)'; c.beginPath(); c.moveTo(4, -5); c.quadraticCurveTo(24, 2, 20, 18); c.lineTo(8, 14); c.lineTo(-2, 4); c.fill() }
    if (silhouette === 'swordsman') { c.fillStyle = 'rgb(224,225,217)'; c.beginPath(); c.moveTo(-8, -4); c.quadraticCurveTo(-18, 6, -15, 18); c.lineTo(14, 16); c.lineTo(8, -4); c.fill(); c.strokeStyle = this.hero.accentColor; c.lineWidth = 2; c.beginPath(); c.moveTo(8, 5); c.quadraticCurveTo(24, 15, 31, 7); c.stroke() }
    c.strokeStyle = PAL.ink; c.lineWidth = 7; c.beginPath(); c.moveTo(-5, 7); c.lineTo(-7, 18); c.moveTo(5, 7); c.lineTo(7, 18); c.stroke(); c.strokeStyle = this.hero.accentColor; c.lineWidth = 3; c.stroke()
    c.fillStyle = PAL.ink; this.roundRect(-10, -8, 20, 18, 4); c.fill(); c.fillStyle = this.hero.primaryColor; this.roundRect(-8, -6, 16, 14, 3); c.fill(); c.fillStyle = this.hero.accentColor; c.fillRect(-7, -4, 14, 4)
    c.fillStyle = this.hero.accentColor; c.beginPath(); c.moveTo(-9, -7); c.lineTo(-17, -3); c.lineTo(-11, 4); c.lineTo(-7, 0); c.fill(); c.beginPath(); c.moveTo(9, -7); c.lineTo(17, -3); c.lineTo(11, 4); c.lineTo(7, 0); c.fill(); c.fillStyle = PAL.paper; c.beginPath(); c.moveTo(0, -4); c.lineTo(4, 1); c.lineTo(0, 7); c.lineTo(-4, 1); c.closePath(); c.fill()
    c.fillStyle = 'rgb(224,183,140)'; c.beginPath(); c.arc(0, -14, 7, 0, Math.PI * 2); c.fill(); c.fillStyle = PAL.ink
    if (silhouette === 'swordsman') { c.beginPath(); c.arc(1, -17, 8, Math.PI, Math.PI * 2); c.fill(); c.beginPath(); c.moveTo(-6, -16); c.lineTo(-14, -5); c.lineTo(-6, -9); c.fill() }
    else { c.beginPath(); c.arc(0, -17, 7, Math.PI, Math.PI * 2); c.fill(); c.beginPath(); c.arc(3, -22, silhouette === 'general' ? 5 : 4, 0, Math.PI * 2); c.fill(); if (silhouette === 'general') { c.fillStyle = this.hero.accentColor; c.beginPath(); c.moveTo(-6, -21); c.lineTo(0, -29); c.lineTo(6, -21); c.fill() } }
    c.fillStyle = PAL.ink; c.fillRect(-5, -14, 3, 1); c.fillRect(2, -14, 3, 1); c.beginPath(); c.arc(-2.8, -12.8, 0.7, 0, Math.PI * 2); c.arc(2.5, -12.8, 0.7, 0, Math.PI * 2); c.fill(); c.strokeStyle = PAL.ink; c.lineWidth = 5
    if (silhouette === 'engineer') { c.beginPath(); c.moveTo(7, -1); c.lineTo(21, -4); c.stroke(); c.strokeStyle = this.hero.accentColor; c.lineWidth = 5; c.beginPath(); c.moveTo(12, -3); c.lineTo(21, -4); c.stroke(); c.fillStyle = this.hero.accentColor; c.fillRect(-6, -14, 13, 2); c.strokeStyle = PAL.ink; c.lineWidth = 2; c.strokeRect(11, -7, 10, 7) }
    else { c.beginPath(); c.moveTo(-9, 1); c.lineTo(-28, -5); c.stroke(); c.strokeStyle = this.hero.accentColor; c.lineWidth = 2; c.beginPath(); c.moveTo(-9, 1); c.lineTo(-30, -6); c.stroke(); if (silhouette === 'swordsman') { c.beginPath(); c.moveTo(-30, -6); c.lineTo(-36, -8); c.stroke() } }
    c.restore()
  }
  private drawEnemy(enemy: Enemy): void {
    const creatureForms = new Set(['ember_sprite', 'shadow_rider', 'venom_scorpion', 'frost_spirit', 'stone_golem', 'blade_wraith', 'thunder_bird', 'void_beetle', 'plague_rat', 'lava_hound', 'crystal_spider', 'abyss_golem', 'storm_titan', 'astral_dragon'])
    if (creatureForms.has(enemy.visualForm)) {
      this.drawCreatureEnemy(enemy)
      this.drawEnemyHp(enemy)
      return
    }
    const c = this.ctx; const role = getEnemyFigureRole(enemy.id, enemy.kind); const scale = enemy.kind === 'boss' ? Math.max(1.45, enemy.r / 30) : Math.max(0.76, enemy.r / 21); c.save(); c.translate(enemy.x, enemy.y); c.scale(-scale, scale)
    c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.ellipse(0, 15, 12, 4, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = PAL.ink; c.lineWidth = 6; c.beginPath(); c.moveTo(-4, 6); c.lineTo(-5, 15); c.moveTo(4, 6); c.lineTo(5, 15); c.stroke(); c.fillStyle = enemy.hitFlash ? PAL.white : enemy.color; this.roundRect(-9, -7, 18, 17, 4); c.fill()
    c.fillStyle = enemy.hitFlash ? PAL.white : 'rgb(215,172,132)'; c.beginPath(); c.arc(0, -12, 7, 0, Math.PI * 2); c.fill(); c.fillStyle = PAL.ink; c.beginPath(); c.arc(0, -15, 7, Math.PI, Math.PI * 2); c.fill(); c.strokeStyle = enemy.accent; c.lineWidth = 3
    if (role === 'shieldbearer') { c.fillStyle = enemy.accent; this.roundRect(-22, -4, 12, 19, 3); c.fill() }
    else if (role === 'archer') { c.beginPath(); c.arc(-17, 1, 9, Math.PI * .55, Math.PI * 1.45); c.stroke(); c.beginPath(); c.moveTo(-17, -8); c.lineTo(-17, 10); c.stroke() }
    else if (role === 'mystic') { c.lineWidth = 5; c.beginPath(); c.moveTo(-17, -12); c.lineTo(-17, 15); c.stroke(); c.beginPath(); c.arc(-17, -14, 4, 0, Math.PI * 2); c.stroke() }
    else { c.lineWidth = 4; c.beginPath(); c.moveTo(-27, -2); c.lineTo(17, 5); c.stroke() }
    if (role === 'warlord') { c.fillStyle = enemy.accent; c.beginPath(); c.moveTo(-8, -16); c.lineTo(0, -24); c.lineTo(8, -16); c.fill(); c.fillStyle = enemy.color; c.fillRect(10, -17, 19, 14) }
    c.restore(); this.drawEnemyHp(enemy)
  }
  private drawCreatureEnemy(enemy: Enemy): void {
    const c = this.ctx; const scale = enemy.kind === 'boss' ? Math.max(1.42, enemy.r / 30) : Math.max(.74, enemy.r / 21); const color = enemy.hitFlash ? PAL.white : enemy.color; const accent = enemy.hitFlash ? PAL.white : enemy.accent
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
    } else if (enemy.visualForm === 'stone_golem' || enemy.visualForm === 'abyss_golem' || enemy.visualForm === 'storm_titan') {
      c.strokeStyle = PAL.ink; c.lineWidth = 8; c.beginPath(); c.moveTo(-8, 7); c.lineTo(-10, 20); c.moveTo(8, 7); c.lineTo(10, 20); c.stroke(); c.fillStyle = color; this.roundRect(-15, -9, 30, 24, 4); c.fill(); c.fillStyle = accent; this.roundRect(-10, -20, 20, 14, 3); c.fill(); c.strokeStyle = color; c.lineWidth = 9; c.beginPath(); c.moveTo(-14, -3); c.lineTo(-25, 9); c.moveTo(14, -3); c.lineTo(25, 9); c.stroke(); c.strokeStyle = accent; c.lineWidth = 2; c.beginPath(); c.moveTo(-9, 1); c.lineTo(1, 9); c.lineTo(10, -1); c.stroke(); c.fillStyle = PAL.ink; c.fillRect(-6, -15, 4, 3); c.fillRect(3, -15, 4, 3)
      if (enemy.visualForm === 'storm_titan') { c.strokeStyle = accent; c.lineWidth = 3; c.beginPath(); c.moveTo(-18, -12); c.lineTo(-8, -25); c.lineTo(0, -18); c.lineTo(9, -29); c.lineTo(18, -13); c.stroke() }
    } else if (enemy.visualForm === 'astral_dragon') {
      c.strokeStyle = color; c.lineWidth = 14; c.beginPath(); c.moveTo(30, 11); c.bezierCurveTo(12, -7, -8, 20, -25, 0); c.bezierCurveTo(-39, -15, -33, -26, -20, -23); c.stroke(); c.fillStyle = color; c.beginPath(); c.moveTo(-20, -31); c.lineTo(-38, -24); c.lineTo(-31, -10); c.lineTo(-14, -13); c.closePath(); c.fill(); c.fillStyle = accent; c.beginPath(); c.moveTo(-30, -25); c.lineTo(-40, -35); c.lineTo(-26, -30); c.fill(); c.beginPath(); c.moveTo(-18, -28); c.lineTo(-12, -39); c.lineTo(-12, -25); c.fill(); c.strokeStyle = accent; c.lineWidth = 3; for (let x = -8; x < 29; x += 9) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 4, -8); c.stroke() } c.fillStyle = PAL.paper; c.fillRect(-31, -24, 3, 3)
    }
    c.restore()
  }
  private drawEnemyHp(enemy: Enemy): void {
    if (enemy.hp >= enemy.maxHp || enemy.hp <= 0) return
    const c = this.ctx; const width = enemy.r * (enemy.kind === 'boss' ? 2.4 : 2); c.fillStyle = 'rgba(5,12,11,.72)'; c.fillRect(enemy.x - width / 2, enemy.y - enemy.r - 15, width, 7); c.fillStyle = enemy.kind === 'boss' ? PAL.gold : PAL.hp; c.fillRect(enemy.x - width / 2, enemy.y - enemy.r - 15, width * enemy.hp / enemy.maxHp, 7)
  }
  private drawWingmen(): void {
    this.wingmen.forEach((wing, index) => {
      const c = this.ctx; const p = this.wingPos(wing, index); const partner = wing.partner; const role = partner.role
      c.save(); c.translate(p.x, p.y); c.scale(.72, .72); c.lineCap = 'round'; c.lineJoin = 'round'
      c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(0, 17, 13, 4, 0, 0, Math.PI * 2); c.fill()
      c.strokeStyle = PAL.ink; c.lineWidth = 7; c.beginPath(); c.moveTo(-5, 8); c.lineTo(-7, 18); c.moveTo(5, 8); c.lineTo(7, 18); c.stroke()
      c.fillStyle = partner.color; c.beginPath(); c.moveTo(-10, -7); c.lineTo(10, -7); c.lineTo(13, 13); c.lineTo(0, 9); c.lineTo(-13, 13); c.closePath(); c.fill()
      c.fillStyle = partner.accent; c.fillRect(-9, -3, 18, 4); c.fillStyle = PAL.paper; c.beginPath(); c.moveTo(0, -3); c.lineTo(4, 2); c.lineTo(0, 7); c.lineTo(-4, 2); c.closePath(); c.fill()
      c.fillStyle = 'rgb(224,183,140)'; c.beginPath(); c.arc(0, -14, 7, 0, Math.PI * 2); c.fill(); c.fillStyle = PAL.ink; c.beginPath(); c.arc(0, -18, 7.5, Math.PI, Math.PI * 2); c.fill(); c.beginPath(); c.moveTo(-6, -18); c.lineTo(-11, -7); c.lineTo(-4, -11); c.fill()
      c.fillStyle = PAL.ink; c.fillRect(-4, -14, 2, 1); c.fillRect(2, -14, 2, 1)
      c.strokeStyle = partner.accent; c.fillStyle = partner.accent; c.lineWidth = 3
      if (role.includes('射') || role.includes('弓')) { c.beginPath(); c.arc(17, 0, 10, -1.35, 1.35); c.stroke(); c.beginPath(); c.moveTo(19, -10); c.lineTo(19, 10); c.stroke() }
      else if (role.includes('法') || role.includes('辅')) { c.beginPath(); c.moveTo(13, 9); c.lineTo(18, -14); c.stroke(); c.beginPath(); c.arc(19, -17, 4, 0, Math.PI * 2); c.fill() }
      else if (role.includes('坦')) { this.roundRect(12, -7, 12, 20, 4); c.fill(); c.strokeStyle = PAL.paper; c.lineWidth = 1.5; c.stroke() }
      else { c.beginPath(); c.moveTo(8, 3); c.lineTo(27, -8); c.stroke(); c.fillStyle = PAL.paper; c.beginPath(); c.moveTo(30, -10); c.lineTo(24, -9); c.lineTo(27, -4); c.fill() }
      c.font = 'bold 11px "PingFang SC", sans-serif'; c.textAlign = 'center'; c.fillStyle = PAL.paper; c.shadowColor = PAL.ink; c.shadowBlur = 4; c.fillText(partner.name, 0, -30); c.restore()
    })
  }
  private drawBolts(): void {
    const c = this.ctx
    for (const b of this.bolts) { const angle = Math.atan2(b.vy, b.vx); const color = b.kind === 'skill' ? this.attackColor() : b.kind === 'wingman' ? PAL.wing : PAL.jade; const s = Math.max(.55, b.r / (b.form === 0 ? 11 : b.form === 6 ? 8 : 4.5)); c.save(); c.translate(b.x, b.y); c.rotate(angle); c.scale(s, s); c.strokeStyle = color; c.fillStyle = color; c.lineWidth = 3
      if (b.form === 0) { c.globalAlpha = .65; c.beginPath(); c.ellipse(0, 0, 15, 7, 0, -1.1, 1.1); c.stroke(); c.globalAlpha = 1; c.lineWidth = 1.5; c.strokeStyle = PAL.paper; c.stroke() }
      else if (b.form === 2) { c.beginPath(); c.arc(0, 0, 10, -.9, .9); c.stroke(); c.strokeStyle = PAL.paper; c.lineWidth = 1.5; c.stroke(); }
      else if (b.form === 3) { c.beginPath(); c.moveTo(7, 0); c.lineTo(-6, -3); c.lineTo(-3, 3); c.closePath(); c.fill() }
      else if (b.form === 4) { c.beginPath(); c.arc(0, 0, 5, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.moveTo(-8, 0); c.lineTo(8, 0); c.stroke() }
      else if (b.form === 5) { c.beginPath(); c.moveTo(-8, 3); c.lineTo(-3, -3); c.lineTo(1, 3); c.lineTo(5, -3); c.lineTo(9, 0); c.stroke() }
      else if (b.form === 6) { c.fillStyle = 'rgb(238,91,42)'; c.beginPath(); c.arc(0, 0, 7, 0, Math.PI * 2); c.fill(); c.fillStyle = 'rgb(255,210,92)'; c.beginPath(); c.arc(2, -2, 3, 0, Math.PI * 2); c.fill() }
      else if (b.form === 7) { c.fillStyle = 'rgb(151,224,245)'; c.beginPath(); c.moveTo(8, 0); c.lineTo(-5, -4); c.lineTo(-3, 0); c.lineTo(-5, 4); c.closePath(); c.fill() }
      else if (b.form === 9) { c.strokeStyle = PAL.paper; c.lineWidth = 3; c.beginPath(); c.moveTo(-8, 0); c.lineTo(7, 0); c.stroke(); c.fillStyle = color; c.beginPath(); c.moveTo(10, 0); c.lineTo(5, -3); c.lineTo(5, 3); c.fill() }
      else { c.globalAlpha = .45; c.beginPath(); c.arc(0, 0, b.r + 4, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; c.fillStyle = PAL.paper; c.beginPath(); c.arc(0, 0, b.r, 0, Math.PI * 2); c.fill() } c.restore() }
  }
  private drawTraces(): void { const c = this.ctx; for (const trace of this.traces) { c.save(); c.globalAlpha = Math.max(0, 1 - trace.life / trace.max); c.strokeStyle = trace.color; c.lineWidth = trace.width; c.shadowColor = trace.color; c.shadowBlur = 18; c.beginPath(); trace.points.forEach((point, index) => index ? c.lineTo(point.x, point.y) : c.moveTo(point.x, point.y)); c.stroke(); c.strokeStyle = PAL.paper; c.lineWidth = Math.max(2, trace.width * .28); c.stroke(); c.restore() } }
  private drawRings(): void { const c = this.ctx; for (const ring of this.rings) { c.save(); c.globalAlpha = Math.max(0, 1 - ring.life / 30); c.strokeStyle = ring.color; c.lineWidth = 8; c.beginPath(); c.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2); c.stroke(); c.restore() } }
  private drawParticles(): void { const c = this.ctx; for (const p of this.particles) { c.save(); c.globalAlpha = 1 - p.life / p.max; c.fillStyle = p.color; c.fillRect(p.x, p.y, Math.max(1, p.size * (1 - p.life / p.max)), Math.max(1, p.size * (1 - p.life / p.max))); c.restore() } }
  private drawAim(): void { const c = this.ctx; c.strokeStyle = 'rgba(120,226,244,.25)'; c.lineWidth = 2; c.setLineDash([6, 10]); c.beginPath(); c.moveTo(HERO.x, HERO.y); c.lineTo(this.aimX, this.aimY); c.stroke(); c.setLineDash([]); c.strokeStyle = this.attackColor(); c.beginPath(); c.arc(this.aimX, this.aimY, 12, 0, Math.PI * 2); c.stroke() }
  private drawCallouts(): void { const c = this.ctx; for (const item of this.callouts) { const t = item.life / item.max; c.save(); c.globalAlpha = t < .8 ? 1 : 1 - (t - .8) / .2; c.fillStyle = item.color; c.font = 'bold 52px "PingFang SC", "Noto Sans SC", sans-serif'; c.textAlign = 'center'; c.shadowColor = 'rgba(0,0,0,.65)'; c.shadowBlur = 16; c.fillText(item.text, WIDTH / 2, HEIGHT * .3); c.restore() } }
  private roundRect(x: number, y: number, width: number, height: number, radius: number): void { const c = this.ctx; const r = Math.min(radius, width / 2, height / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + width, y, x + width, y + height, r); c.arcTo(x + width, y + height, x, y + height, r); c.arcTo(x, y + height, x, y, r); c.arcTo(x, y, x + width, y, r); c.closePath() }
}

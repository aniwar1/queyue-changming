/**
 * 王荣荣耀 — a 王者荣耀-flavored crystal-defense arena, drawn on a 2D canvas.
 *
 * Framework-free: React mounts it, hands it a canvas, and subscribes to snapshots. The engine owns
 * its requestAnimationFrame loop, input (aim + hold-to-fire, ultimate), and rendering.
 *
 * You are the hero 王荣荣, guarding the base crystal at the left. Enemies stream in from the right
 * in escalating waves and march at the crystal; aim with the mouse and hold to fire skill bolts,
 * trigger the ultimate (Space / right-click) for an area nova. Kills score points and rack up
 * kill-streak callouts. The match ends when the crystal falls.
 */

const WIDTH = 1280
const HEIGHT = 720

const CRYSTAL = { x: 116, y: 360, r: 46 }
const HERO = { x: 214, y: 360, r: 22 }
const CRYSTAL_MAX_HP = 100

const LANE_TOP = 132
const LANE_BOTTOM = 588

const BOLT_SPEED = 14
const BOLT_R = 7
const BOLT_DMG = 3
const BOLT_PIERCE = 2
const FIRE_CD = 10          // frames between held shots (~6/s)

const AUTO_CD = 38          // hero auto-attack interval (frames)
const AUTO_DMG = 2
const AUTO_RANGE = 540

const ULT_CD = 480          // ultimate cooldown (frames, ~8s)
const ULT_RADIUS = 200
const ULT_DMG = 9

export type Status = 'playing' | 'gameover'

export interface GameSnapshot {
  wave: number
  score: number
  kills: number
  crystalHp: number
  crystalMax: number
  ultFrac: number   // 0..1, 1 = ready
  status: Status
  seconds: number
}

export interface GameCallbacks {
  onState: (s: GameSnapshot) => void
}

type EnemyKind = 'minion' | 'hero' | 'boss'
interface Enemy { x: number; y: number; r: number; hp: number; maxHp: number; speed: number; dmg: number; score: number; kind: EnemyKind; hitFlash: number }
interface Bolt { x: number; y: number; vx: number; vy: number; r: number; dmg: number; pierce: number; kind: 'skill' | 'auto' }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string }
interface Nova { x: number; y: number; r: number; max: number }
interface Callout { text: string; life: number; max: number; color: string }

const PAL = {
  floor1: 'rgb(28, 24, 46)',
  floor2: 'rgb(22, 19, 38)',
  lane: 'rgb(40, 34, 64)',
  laneEdge: 'rgb(58, 50, 92)',
  grid: 'rgba(120, 110, 180, 0.10)',
  river: 'rgba(90, 150, 210, 0.16)',
  portal: 'rgb(220, 74, 70)',
  portalGlow: 'rgba(220, 74, 70, 0.35)',
  crystal: 'rgb(120, 180, 246)',
  crystalCore: 'rgb(206, 230, 255)',
  crystalDark: 'rgb(70, 116, 200)',
  hero: 'rgb(96, 162, 240)',
  heroDark: 'rgb(58, 112, 196)',
  heroGlow: 'rgba(120, 180, 246, 0.5)',
  gold: 'rgb(240, 198, 92)',
  enemy: 'rgb(224, 86, 78)',
  enemyDark: 'rgb(170, 52, 48)',
  enemyHero: 'rgb(236, 110, 96)',
  boss: 'rgb(150, 44, 64)',
  bossDark: 'rgb(108, 28, 46)',
  skill: 'rgb(120, 226, 244)',
  skillCore: 'rgb(228, 252, 255)',
  auto: 'rgb(150, 190, 250)',
  white: 'rgb(244, 248, 252)',
  ink: 'rgb(26, 22, 40)',
  hpback: 'rgba(10, 8, 20, 0.7)',
  hpfill: 'rgb(120, 220, 120)',
} as const

export class WangRongGame {
  private ctx: CanvasRenderingContext2D
  private canvas: HTMLCanvasElement
  private cb: GameCallbacks
  private raf = 0

  private status: Status = 'playing'
  private score = 0
  private kills = 0
  private crystalHp = CRYSTAL_MAX_HP
  private playFrames = 0
  private tick = 0

  private enemies: Enemy[] = []
  private bolts: Bolt[] = []
  private particles: Particle[] = []
  private novas: Nova[] = []
  private callouts: Callout[] = []

  private wave = 0
  private waveState: 'spawning' | 'break' = 'break'
  private spawnQueue: EnemyKind[] = []
  private spawnTimer = 60
  private breakTimer = 90

  private firing = false
  private aimX = WIDTH / 2
  private aimY = HEIGHT / 2
  private fireTimer = 0
  private autoTimer = 0
  private ultTimer = 0

  private streak = 0
  private lastKillFrame = -999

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
    this.crystalHp = CRYSTAL_MAX_HP
    this.playFrames = 0
    this.enemies = []
    this.bolts = []
    this.particles = []
    this.novas = []
    this.callouts = []
    this.wave = 0
    this.waveState = 'break'
    this.spawnQueue = []
    this.breakTimer = 90
    this.firing = false
    this.fireTimer = 0
    this.autoTimer = 0
    this.ultTimer = 0
    this.streak = 0
    this.lastKillFrame = -999
    this.emit()
  }

  snapshot(): GameSnapshot {
    return {
      wave: Math.max(1, this.wave),
      score: this.score,
      kills: this.kills,
      crystalHp: Math.max(0, Math.ceil(this.crystalHp)),
      crystalMax: CRYSTAL_MAX_HP,
      ultFrac: Math.min(1, 1 - this.ultTimer / ULT_CD),
      status: this.status,
      seconds: Math.floor(this.playFrames / 60),
    }
  }

  private emit(): void {
    this.cb.onState(this.snapshot())
  }

  // ---- input ----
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
    if (e.code === 'Space') { e.preventDefault(); this.castUlt() }
  }

  // ---- waves ----
  private buildWave(n: number): EnemyKind[] {
    const list: EnemyKind[] = []
    const minions = 5 + n * 2
    const heroes = Math.floor(n / 2)
    for (let i = 0; i < minions; i++) list.push('minion')
    for (let i = 0; i < heroes; i++) list.push('hero')
    if (n % 5 === 0) list.push('boss')
    // interleave heroes/boss through the minion stream (index-based, no RNG)
    const out: EnemyKind[] = []
    const specials = list.filter((k) => k !== 'minion')
    const mins = list.filter((k) => k === 'minion')
    const gap = Math.max(1, Math.floor(mins.length / (specials.length + 1)))
    let si = 0
    for (let i = 0; i < mins.length; i++) {
      out.push(mins[i])
      if ((i + 1) % gap === 0 && si < specials.length) out.push(specials[si++])
    }
    while (si < specials.length) out.push(specials[si++])
    return out
  }

  private startWave(n: number): void {
    this.wave = n
    this.spawnQueue = this.buildWave(n)
    this.waveState = 'spawning'
    this.spawnTimer = 30
    this.pushCallout(`第 ${n} 波来袭`, PAL.enemy)
    this.emit()
  }

  private spawnEnemy(kind: EnemyKind): void {
    const n = this.wave
    const scale = 1 + n * 0.045
    const y = LANE_TOP + 30 + ((this.tick * 53 + this.enemies.length * 97) % (LANE_BOTTOM - LANE_TOP - 60))
    let e: Enemy
    if (kind === 'minion') {
      e = { x: WIDTH + 40, y, r: 16, hp: 2 + Math.floor(n / 4), maxHp: 0, speed: 0.95 * scale, dmg: 6, score: 100, kind, hitFlash: 0 }
    } else if (kind === 'hero') {
      e = { x: WIDTH + 50, y, r: 23, hp: 7 + Math.floor(n / 2), maxHp: 0, speed: 1.15 * scale, dmg: 14, score: 300, kind, hitFlash: 0 }
    } else {
      e = { x: WIDTH + 70, y: 360, r: 42, hp: 50 + n * 6, maxHp: 0, speed: 0.5 * scale, dmg: 45, score: 1500, kind, hitFlash: 0 }
    }
    e.maxHp = e.hp
    this.enemies.push(e)
  }

  private updateWaves(): void {
    if (this.waveState === 'break') {
      this.breakTimer--
      if (this.breakTimer <= 0) this.startWave(this.wave + 1)
      return
    }
    // spawning
    if (this.spawnQueue.length > 0) {
      this.spawnTimer--
      if (this.spawnTimer <= 0) {
        this.spawnEnemy(this.spawnQueue.shift()!)
        this.spawnTimer = Math.max(16, 50 - this.wave * 2)
      }
    } else if (this.enemies.length === 0) {
      // wave cleared
      const bonus = this.wave * 200
      this.score += bonus
      this.pushCallout(`击退第 ${this.wave} 波  +${bonus}`, PAL.gold)
      this.waveState = 'break'
      this.breakTimer = 150
      this.emit()
    }
  }

  // ---- combat ----
  private castUlt(): void {
    if (this.ultTimer > 0) return
    this.ultTimer = ULT_CD
    this.novas.push({ x: HERO.x, y: HERO.y, r: 0, max: ULT_RADIUS })
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - HERO.x, e.y - HERO.y)
      if (d < ULT_RADIUS + e.r) {
        e.hp -= ULT_DMG
        e.hitFlash = 6
        const a = Math.atan2(e.y - HERO.y, e.x - HERO.x)
        e.x += Math.cos(a) * 26
        e.y += Math.sin(a) * 26
      }
    }
    this.resolveDeaths()
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2
      this.particles.push({ x: HERO.x, y: HERO.y, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6, life: 0, max: 26, size: 4, color: PAL.skill })
    }
    this.emit()
  }

  private fireBolt(): void {
    let dx = this.aimX - HERO.x
    let dy = this.aimY - HERO.y
    const d = Math.hypot(dx, dy) || 1
    dx /= d; dy /= d
    this.bolts.push({ x: HERO.x + dx * HERO.r, y: HERO.y + dy * HERO.r, vx: dx * BOLT_SPEED, vy: dy * BOLT_SPEED, r: BOLT_R, dmg: BOLT_DMG, pierce: BOLT_PIERCE, kind: 'skill' })
  }

  private autoAttack(): void {
    let target: Enemy | null = null
    let best = AUTO_RANGE
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - HERO.x, e.y - HERO.y)
      if (d < best) { best = d; target = e }
    }
    if (!target) return
    let dx = target.x - HERO.x
    let dy = target.y - HERO.y
    const d = Math.hypot(dx, dy) || 1
    dx /= d; dy /= d
    this.bolts.push({ x: HERO.x + dx * HERO.r, y: HERO.y + dy * HERO.r, vx: dx * (BOLT_SPEED - 3), vy: dy * (BOLT_SPEED - 3), r: 5, dmg: AUTO_DMG, pierce: 0, kind: 'auto' })
  }

  private resolveDeaths(): void {
    const alive: Enemy[] = []
    for (const e of this.enemies) {
      if (e.hp <= 0) {
        this.onKill(e)
      } else {
        alive.push(e)
      }
    }
    this.enemies = alive
  }

  private onKill(e: Enemy): void {
    this.kills++
    this.score += e.score
    this.burst(e.x, e.y, e.kind === 'boss' ? PAL.boss : PAL.enemy, e.kind === 'boss' ? 40 : 16)
    // kill streak
    if (this.playFrames - this.lastKillFrame < 120) this.streak++
    else this.streak = 1
    this.lastKillFrame = this.playFrames
    const word = this.streakWord(this.streak)
    if (word) this.pushCallout(word, PAL.gold)
    this.emit()
  }

  private streakWord(s: number): string | null {
    if (s === 2) return '双杀'
    if (s === 3) return '三杀'
    if (s === 4) return '四杀'
    if (s === 5) return '五杀'
    if (s === 6 || s === 7) return '大杀特杀'
    if (s >= 8) return '超神'
    return null
  }

  // ---- main update ----
  private update(): void {
    this.tick++
    this.updateEffects()
    if (this.status !== 'playing') return
    this.playFrames++

    if (this.ultTimer > 0) this.ultTimer--
    this.updateWaves()

    // firing (held)
    if (this.fireTimer > 0) this.fireTimer--
    if (this.firing && this.fireTimer <= 0) { this.fireBolt(); this.fireTimer = FIRE_CD }

    // auto attack
    this.autoTimer--
    if (this.autoTimer <= 0) { this.autoAttack(); this.autoTimer = AUTO_CD }

    // move enemies toward the crystal
    for (const e of this.enemies) {
      if (e.hitFlash > 0) e.hitFlash--
      let dx = CRYSTAL.x - e.x
      let dy = CRYSTAL.y - e.y
      const d = Math.hypot(dx, dy) || 1
      if (d < CRYSTAL.r + e.r) {
        // reached the crystal -> damage it and perish
        this.crystalHp -= e.dmg
        this.burst(e.x, e.y, PAL.crystal, 14)
        e.hp = -999
        if (this.crystalHp <= 0) { this.crystalHp = 0; this.gameOver() }
      } else {
        e.x += (dx / d) * e.speed
        e.y += (dy / d) * e.speed
      }
    }
    this.resolveDeaths()

    // move bolts + collide
    const liveBolts: Bolt[] = []
    for (const b of this.bolts) {
      b.x += b.vx
      b.y += b.vy
      if (b.x < -20 || b.x > WIDTH + 20 || b.y < -20 || b.y > HEIGHT + 20) continue
      let consumed = false
      for (const e of this.enemies) {
        if (e.hp <= 0) continue
        if (Math.hypot(b.x - e.x, b.y - e.y) < b.r + e.r) {
          e.hp -= b.dmg
          e.hitFlash = 5
          this.burst(b.x, b.y, b.kind === 'skill' ? PAL.skill : PAL.auto, 4)
          if (b.pierce > 0) { b.pierce--; } else { consumed = true; break }
        }
      }
      this.resolveDeaths()
      if (!consumed) liveBolts.push(b)
    }
    this.bolts = liveBolts

    // periodic HUD refresh (seconds tick) without spamming every frame
    if (this.playFrames % 30 === 0) this.emit()
  }

  private gameOver(): void {
    this.status = 'gameover'
    this.firing = false
    this.burst(CRYSTAL.x, CRYSTAL.y, PAL.crystal, 60)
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

  // ---- render ----
  private render(): void {
    const ctx = this.ctx
    this.drawArena(ctx)
    this.drawCrystal(ctx)
    this.drawHero(ctx)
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

    // lane band
    ctx.fillStyle = PAL.lane
    this.roundRect(ctx, 60, LANE_TOP, WIDTH - 80, LANE_BOTTOM - LANE_TOP, 40)
    ctx.fill()
    ctx.strokeStyle = PAL.laneEdge
    ctx.lineWidth = 3
    this.roundRect(ctx, 60, LANE_TOP, WIDTH - 80, LANE_BOTTOM - LANE_TOP, 40)
    ctx.stroke()

    // grid
    ctx.strokeStyle = PAL.grid
    ctx.lineWidth = 1
    for (let x = 120; x < WIDTH; x += 80) { ctx.beginPath(); ctx.moveTo(x, LANE_TOP); ctx.lineTo(x, LANE_BOTTOM); ctx.stroke() }
    for (let y = LANE_TOP + 40; y < LANE_BOTTOM; y += 80) { ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(WIDTH - 20, y); ctx.stroke() }

    // diagonal "river" accent
    ctx.strokeStyle = PAL.river
    ctx.lineWidth = 26
    ctx.beginPath(); ctx.moveTo(WIDTH * 0.62, LANE_TOP); ctx.lineTo(WIDTH * 0.52, LANE_BOTTOM); ctx.stroke()

    // enemy spawn portal at the right
    const pulse = 0.5 + 0.5 * Math.sin(this.tick * 0.12)
    ctx.fillStyle = PAL.portalGlow
    ctx.beginPath(); ctx.ellipse(WIDTH - 28, 360, 22 + pulse * 8, (LANE_BOTTOM - LANE_TOP) / 2, 0, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = PAL.portal
    ctx.beginPath(); ctx.ellipse(WIDTH - 28, 360, 10, (LANE_BOTTOM - LANE_TOP) / 2 - 20, 0, 0, Math.PI * 2); ctx.fill()
  }

  private drawCrystal(ctx: CanvasRenderingContext2D): void {
    const { x, y, r } = CRYSTAL
    const pulse = 0.5 + 0.5 * Math.sin(this.tick * 0.08)
    // glow
    ctx.fillStyle = `rgba(120, 180, 246, ${0.18 + pulse * 0.12})`
    ctx.beginPath(); ctx.arc(x, y, r + 26 + pulse * 8, 0, Math.PI * 2); ctx.fill()
    // base ring
    ctx.fillStyle = PAL.crystalDark
    ctx.beginPath(); ctx.arc(x, y, r + 8, 0, Math.PI * 2); ctx.fill()
    // diamond crystal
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
    // 王 mark
    ctx.fillStyle = PAL.ink
    ctx.font = `bold ${Math.round(r * 0.7)}px "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('王', x, y + 1)
  }

  private drawHero(ctx: CanvasRenderingContext2D): void {
    const { x, y, r } = HERO
    // aim facing
    const ang = Math.atan2(this.aimY - y, this.aimX - x)
    ctx.fillStyle = PAL.heroGlow
    ctx.beginPath(); ctx.arc(x, y, r + 10, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = PAL.hero
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = PAL.heroDark
    ctx.beginPath(); ctx.arc(x, y, r, Math.PI * 0.25, Math.PI * 0.9); ctx.fill()
    // staff pointing at the aim
    ctx.strokeStyle = PAL.gold
    ctx.lineWidth = 5
    ctx.lineCap = 'round'
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang) * (r + 16), y + Math.sin(ang) * (r + 16)); ctx.stroke()
    ctx.fillStyle = PAL.skill
    ctx.beginPath(); ctx.arc(x + Math.cos(ang) * (r + 18), y + Math.sin(ang) * (r + 18), 5, 0, Math.PI * 2); ctx.fill()
    // crown
    ctx.fillStyle = PAL.gold
    ctx.beginPath()
    ctx.moveTo(x - r * 0.7, y - r * 0.75)
    ctx.lineTo(x - r * 0.7, y - r * 1.2)
    ctx.lineTo(x - r * 0.32, y - r * 0.85)
    ctx.lineTo(x, y - r * 1.35)
    ctx.lineTo(x + r * 0.32, y - r * 0.85)
    ctx.lineTo(x + r * 0.7, y - r * 1.2)
    ctx.lineTo(x + r * 0.7, y - r * 0.75)
    ctx.closePath(); ctx.fill()
    // 荣 mark
    ctx.fillStyle = PAL.white
    ctx.font = `bold ${Math.round(r * 0.82)}px "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('荣', x, y + 1)
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy): void {
    const flash = e.hitFlash > 0
    if (e.kind === 'minion') {
      ctx.fillStyle = flash ? PAL.white : PAL.enemy
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = PAL.enemyDark
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, Math.PI * 0.15, Math.PI * 0.85); ctx.fill()
      ctx.fillStyle = PAL.ink
      ctx.beginPath(); ctx.arc(e.x - 5, e.y - 3, 2.4, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.arc(e.x + 5, e.y - 3, 2.4, 0, Math.PI * 2); ctx.fill()
    } else if (e.kind === 'hero') {
      ctx.fillStyle = flash ? PAL.white : PAL.enemyHero
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = PAL.enemyDark
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, Math.PI, Math.PI * 2); ctx.fill() // helmet
      ctx.fillStyle = PAL.ink
      ctx.beginPath(); ctx.arc(e.x - 6, e.y + 2, 3, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.arc(e.x + 6, e.y + 2, 3, 0, Math.PI * 2); ctx.fill()
    } else {
      ctx.fillStyle = flash ? PAL.white : PAL.boss
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = PAL.bossDark
      // horns
      ctx.beginPath(); ctx.moveTo(e.x - e.r * 0.7, e.y - e.r * 0.6); ctx.lineTo(e.x - e.r * 1.1, e.y - e.r * 1.2); ctx.lineTo(e.x - e.r * 0.3, e.y - e.r * 0.85); ctx.closePath(); ctx.fill()
      ctx.beginPath(); ctx.moveTo(e.x + e.r * 0.7, e.y - e.r * 0.6); ctx.lineTo(e.x + e.r * 1.1, e.y - e.r * 1.2); ctx.lineTo(e.x + e.r * 0.3, e.y - e.r * 0.85); ctx.closePath(); ctx.fill()
      ctx.fillStyle = PAL.gold
      ctx.beginPath(); ctx.arc(e.x - e.r * 0.32, e.y - e.r * 0.1, 5, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.arc(e.x + e.r * 0.32, e.y - e.r * 0.1, 5, 0, Math.PI * 2); ctx.fill()
    }
    // hp bar when damaged
    if (e.hp < e.maxHp && e.hp > 0) {
      const w = e.r * 2
      const frac = Math.max(0, e.hp / e.maxHp)
      ctx.fillStyle = PAL.hpback
      this.roundRect(ctx, e.x - w / 2, e.y - e.r - 12, w, 6, 3); ctx.fill()
      ctx.fillStyle = PAL.hpfill
      this.roundRect(ctx, e.x - w / 2, e.y - e.r - 12, w * frac, 6, 3); ctx.fill()
    }
  }

  private drawBolts(ctx: CanvasRenderingContext2D): void {
    for (const b of this.bolts) {
      const core = b.kind === 'skill' ? PAL.skillCore : PAL.auto
      const glow = b.kind === 'skill' ? PAL.skill : PAL.auto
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
      ctx.strokeStyle = `rgba(120, 226, 244, ${Math.max(0, a)})`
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
    // faint line from hero + reticle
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

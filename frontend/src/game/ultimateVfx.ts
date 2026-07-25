export type UltimateVisual = 'sword' | 'meteor' | 'wave' | 'lightning' | 'frost' | 'phoenix' | 'void' | 'blade' | 'dragon' | 'army'

export interface UltimateVfxSprite {
  color: string
  age: number
  delay: number
}

export const ULTIMATE_VISUAL_MOTIFS: Record<UltimateVisual, readonly string[]> = {
  sword: ['剑锋', '剑格', '符文'],
  meteor: ['陨核', '裂纹', '焰尾'],
  wave: ['山脊', '江裂', '剑锋'],
  lightning: ['雷矛', '电枝', '雷印'],
  frost: ['弦月', '冰晶', '霜轮'],
  phoenix: ['凤首', '双翼', '尾羽'],
  void: ['黑核', '星环', '碎片'],
  blade: ['魂刃', '符带', '灵眼'],
  dragon: ['龙首', '龙身', '鳞脊', '龙爪', '日轮'],
  army: ['战将', '长枪', '军旗'],
}

export const DRAGON_BODY_PLATES: ReadonlyArray<readonly [number, number]> = [[-50, 0], [-18, 3], [14, -1]]

const PAPER = 'oklch(95% 0.025 90)'
const GOLD = 'oklch(80% 0.13 85)'
const CINNABAR = 'oklch(62% 0.2 35)'
const INK = 'oklch(17% 0.035 258)'
const ICE = 'oklch(88% 0.085 220)'
const VOID = 'oklch(15% 0.07 302)'

function strokePath(
  ctx: CanvasRenderingContext2D,
  points: ReadonlyArray<readonly [number, number]>,
  close = false,
): void {
  ctx.beginPath()
  points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
  if (close) ctx.closePath()
}

function drawSword(ctx: CanvasRenderingContext2D, sprite: UltimateVfxSprite, alpha: number): void {
  ctx.globalAlpha = alpha * .18
  ctx.strokeStyle = sprite.color
  ctx.lineWidth = 10
  ctx.beginPath()
  ctx.moveTo(-28, 0)
  ctx.lineTo(32, 0)
  ctx.stroke()

  ctx.globalAlpha = alpha
  ctx.fillStyle = PAPER
  strokePath(ctx, [[-19, -3], [19, -3], [32, 0], [19, 3], [-19, 3]], true)
  ctx.fill()
  ctx.strokeStyle = sprite.color
  ctx.lineWidth = 1.5
  ctx.stroke()

  ctx.fillStyle = GOLD
  strokePath(ctx, [[-18, -8], [-13, -4], [-13, 4], [-18, 8], [-21, 5], [-18, 0], [-21, -5]], true)
  ctx.fill()
  ctx.fillRect(-29, -2, 11, 4)
  ctx.beginPath()
  ctx.arc(-31, 0, 3, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = sprite.color
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(-8, 0)
  ctx.lineTo(16, 0)
  ctx.moveTo(0, -2)
  ctx.lineTo(5, 0)
  ctx.lineTo(0, 2)
  ctx.stroke()
}

function drawMeteor(ctx: CanvasRenderingContext2D, sprite: UltimateVfxSprite, alpha: number): void {
  ctx.lineCap = 'round'
  ctx.globalAlpha = alpha * .22
  ctx.strokeStyle = sprite.color
  ctx.lineWidth = 15
  ctx.beginPath()
  ctx.moveTo(-58, 0)
  ctx.lineTo(-4, 0)
  ctx.stroke()

  ctx.globalAlpha = alpha * .86
  ctx.fillStyle = CINNABAR
  strokePath(ctx, [[-50, 0], [-30, -9], [-16, -5], [-3, -12], [6, 0], [-3, 12], [-16, 5], [-31, 10]], true)
  ctx.fill()
  ctx.fillStyle = GOLD
  strokePath(ctx, [[-38, 0], [-19, -5], [-5, 0], [-19, 5]], true)
  ctx.fill()

  ctx.globalAlpha = alpha
  ctx.fillStyle = INK
  strokePath(ctx, [[2, -9], [10, -13], [20, -7], [25, 2], [17, 12], [6, 10], [-1, 3]], true)
  ctx.fill()
  ctx.strokeStyle = sprite.color
  ctx.lineWidth = 2.5
  ctx.stroke()

  ctx.strokeStyle = GOLD
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(7, -7)
  ctx.lineTo(12, -1)
  ctx.lineTo(8, 5)
  ctx.moveTo(12, -1)
  ctx.lineTo(19, 2)
  ctx.stroke()
}

function drawMountainRiver(ctx: CanvasRenderingContext2D, sprite: UltimateVfxSprite, alpha: number, tick: number): void {
  const pulse = .86 + Math.sin((tick + sprite.delay) * .18) * .1
  ctx.globalAlpha = alpha * .16
  ctx.fillStyle = sprite.color
  strokePath(ctx, [[-62, 1], [-44, -11], [-30, -7], [-13, -28], [4, -10], [21, -23], [38, -8], [61, 0], [36, 19], [14, 11], [-8, 27], [-30, 10], [-46, 17]], true)
  ctx.fill()

  ctx.globalAlpha = alpha * .46
  ctx.strokeStyle = sprite.color
  ctx.lineWidth = 11
  ctx.beginPath()
  ctx.moveTo(-66, 8)
  ctx.bezierCurveTo(-27, -9, 10, 17, 65, -3)
  ctx.stroke()

  ctx.globalAlpha = alpha * pulse
  ctx.strokeStyle = PAPER
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.moveTo(-66, 2)
  ctx.bezierCurveTo(-23, -14, 18, 10, 68, -6)
  ctx.stroke()

  ctx.globalAlpha = alpha * .78
  ctx.strokeStyle = GOLD
  ctx.lineWidth = 1.5
  strokePath(ctx, [[-53, -5], [-39, -20], [-27, -9], [-11, -31], [5, -12], [21, -25], [39, -7], [52, -10]])
  ctx.stroke()

  ctx.globalAlpha = alpha * .28
  ctx.strokeStyle = PAPER
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(-58, 18)
  ctx.quadraticCurveTo(-8, 33, 56, 10)
  ctx.moveTo(-51, 25)
  ctx.quadraticCurveTo(4, 37, 51, 17)
  ctx.stroke()

  ctx.globalAlpha = alpha
  ctx.fillStyle = PAPER
  strokePath(ctx, [[74, -5], [57, -12], [63, -3], [53, 6], [71, 3]], true)
  ctx.fill()
  ctx.strokeStyle = GOLD
  ctx.lineWidth = 1.4
  ctx.stroke()
}

function drawLightning(ctx: CanvasRenderingContext2D, sprite: UltimateVfxSprite, alpha: number, tick: number): void {
  const pulse = 1 + Math.sin((tick + sprite.delay) * .35) * .08
  ctx.globalAlpha = alpha * .2
  ctx.strokeStyle = sprite.color
  ctx.lineWidth = 13
  ctx.beginPath()
  ctx.moveTo(-31, 0)
  ctx.lineTo(30, 0)
  ctx.stroke()

  ctx.globalAlpha = alpha
  ctx.fillStyle = PAPER
  strokePath(ctx, [[-22, -3], [17, -3], [31, 0], [17, 3], [-22, 3]], true)
  ctx.fill()
  ctx.fillStyle = GOLD
  strokePath(ctx, [[-28, -7], [-20, -4], [-20, 4], [-28, 7], [-23, 0]], true)
  ctx.fill()

  ctx.strokeStyle = sprite.color
  ctx.lineWidth = 3 * pulse
  ctx.beginPath()
  ctx.moveTo(-12, 0)
  ctx.lineTo(-20, -12)
  ctx.lineTo(-6, -8)
  ctx.lineTo(0, -19)
  ctx.moveTo(3, 0)
  ctx.lineTo(10, 12)
  ctx.lineTo(17, 7)
  ctx.lineTo(24, 16)
  ctx.stroke()

  ctx.strokeStyle = GOLD
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(-25, 0, 10 * pulse, -.7, .7)
  ctx.stroke()
}

function drawFrost(ctx: CanvasRenderingContext2D, sprite: UltimateVfxSprite, alpha: number, tick: number): void {
  const spin = (tick + sprite.delay) * .035
  ctx.rotate(spin)
  ctx.globalAlpha = alpha * .2
  ctx.strokeStyle = sprite.color
  ctx.lineWidth = 11
  ctx.beginPath()
  ctx.arc(0, 0, 16, 0, Math.PI * 2)
  ctx.stroke()

  ctx.globalAlpha = alpha
  ctx.strokeStyle = ICE
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(0, 0, 13, .48, Math.PI * 1.52)
  ctx.stroke()
  ctx.strokeStyle = sprite.color
  ctx.beginPath()
  ctx.arc(0, 0, 17, -Math.PI * .45, Math.PI * .45)
  ctx.stroke()

  for (let arm = 0; arm < 6; arm++) {
    ctx.save()
    ctx.rotate(arm * Math.PI / 3)
    ctx.strokeStyle = PAPER
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(7, 0)
    ctx.lineTo(25, 0)
    ctx.moveTo(17, 0)
    ctx.lineTo(13, -5)
    ctx.moveTo(17, 0)
    ctx.lineTo(13, 5)
    ctx.stroke()
    ctx.fillStyle = ICE
    strokePath(ctx, [[27, 0], [22, -4], [18, 0], [22, 4]], true)
    ctx.fill()
    ctx.restore()
  }
  ctx.fillStyle = GOLD
  ctx.beginPath()
  ctx.arc(0, 0, 3.2, 0, Math.PI * 2)
  ctx.fill()
}

function drawPhoenix(ctx: CanvasRenderingContext2D, sprite: UltimateVfxSprite, alpha: number, tick: number): void {
  const wing = Math.sin((tick + sprite.delay) * .18) * 3
  ctx.globalAlpha = alpha * .18
  ctx.strokeStyle = sprite.color
  ctx.lineWidth = 15
  ctx.beginPath()
  ctx.moveTo(-48, 0)
  ctx.lineTo(31, 0)
  ctx.stroke()

  ctx.globalAlpha = alpha
  ctx.fillStyle = sprite.color
  strokePath(ctx, [[-8, -4], [-20, -14 - wing], [-48, -25], [-37, -8], [-57, -11], [-34, 1], [-57, 11], [-37, 8], [-48, 25], [-20, 14 + wing], [-8, 4], [25, 4], [34, 0], [25, -4]], true)
  ctx.fill()

  ctx.fillStyle = GOLD
  strokePath(ctx, [[-5, -2], [-24, -10 - wing * .5], [-39, -17], [-29, -3], [-44, 0], [-27, 3], [-39, 17], [-24, 10 + wing * .5], [-5, 2], [25, 2], [31, 0], [25, -2]], true)
  ctx.fill()

  ctx.fillStyle = PAPER
  ctx.beginPath()
  ctx.ellipse(24, 0, 11, 7, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = CINNABAR
  strokePath(ctx, [[31, -5], [38, -10], [36, -2], [44, 0], [36, 3], [31, 6]], true)
  ctx.fill()
  ctx.fillStyle = INK
  ctx.beginPath()
  ctx.arc(29, -2, 1.5, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = CINNABAR
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(-35, -2)
  ctx.quadraticCurveTo(-53, -5, -65, -17)
  ctx.moveTo(-35, 0)
  ctx.quadraticCurveTo(-56, 0, -68, 0)
  ctx.moveTo(-35, 2)
  ctx.quadraticCurveTo(-53, 5, -65, 17)
  ctx.stroke()
}

function drawVoid(ctx: CanvasRenderingContext2D, sprite: UltimateVfxSprite, alpha: number, tick: number): void {
  const pulse = 1 + Math.sin((tick + sprite.delay) * .18) * .12
  ctx.globalAlpha = alpha * .22
  ctx.strokeStyle = sprite.color
  ctx.lineWidth = 11
  ctx.beginPath()
  ctx.arc(0, 0, 22 * pulse, 0, Math.PI * 2)
  ctx.stroke()

  ctx.globalAlpha = alpha
  ctx.fillStyle = VOID
  ctx.beginPath()
  ctx.arc(0, 0, 13, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = sprite.color
  ctx.lineWidth = 3.5
  ctx.stroke()

  ctx.save()
  ctx.rotate((tick + sprite.delay) * .055)
  ctx.strokeStyle = PAPER
  ctx.globalAlpha = alpha * .7
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.ellipse(0, 0, 28 * pulse, 10, 0, .2, Math.PI * 1.85)
  ctx.stroke()
  ctx.strokeStyle = GOLD
  ctx.beginPath()
  ctx.ellipse(0, 0, 20, 31 * pulse, 0, 1.1, Math.PI * 1.9)
  ctx.stroke()
  for (let shard = 0; shard < 4; shard++) {
    ctx.rotate(Math.PI / 2)
    ctx.fillStyle = shard % 2 ? PAPER : sprite.color
    strokePath(ctx, [[32, 0], [25, -3], [22, 2]], true)
    ctx.fill()
  }
  ctx.restore()
}

function drawBlade(ctx: CanvasRenderingContext2D, sprite: UltimateVfxSprite, alpha: number, tick: number): void {
  const flutter = Math.sin((tick + sprite.delay) * .22) * 2
  ctx.globalAlpha = alpha * .2
  ctx.strokeStyle = sprite.color
  ctx.lineWidth = 8
  ctx.beginPath()
  ctx.moveTo(-22, 0)
  ctx.lineTo(25, 0)
  ctx.stroke()

  ctx.globalAlpha = alpha
  ctx.fillStyle = PAPER
  strokePath(ctx, [[-15, -3], [13, -5], [28, 0], [13, 5], [-15, 3], [-21, 0]], true)
  ctx.fill()
  ctx.strokeStyle = sprite.color
  ctx.lineWidth = 1.4
  ctx.stroke()

  ctx.fillStyle = sprite.color
  strokePath(ctx, [[-22, -7], [-15, -3], [-15, 3], [-22, 7], [-18, 0]], true)
  ctx.fill()
  ctx.strokeStyle = GOLD
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(-24, 0)
  ctx.quadraticCurveTo(-34, -9 - flutter, -43, -3)
  ctx.moveTo(-24, 1)
  ctx.quadraticCurveTo(-35, 10 + flutter, -46, 5)
  ctx.stroke()

  ctx.fillStyle = INK
  ctx.beginPath()
  ctx.ellipse(2, 0, 5, 2.5, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = GOLD
  ctx.beginPath()
  ctx.arc(3, 0, 1.3, 0, Math.PI * 2)
  ctx.fill()
}

function drawDragon(ctx: CanvasRenderingContext2D, sprite: UltimateVfxSprite, alpha: number, tick: number): void {
  const breathe = Math.sin((tick + sprite.delay) * .16) * 1.8
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  ctx.globalAlpha = alpha * .18
  ctx.strokeStyle = sprite.color
  ctx.lineWidth = 18
  ctx.beginPath()
  ctx.moveTo(-79, 0)
  ctx.bezierCurveTo(-61, -14, -43, 13, -26, -1)
  ctx.bezierCurveTo(-9, -15, 7, 11, 27, -2)
  ctx.bezierCurveTo(38, -9, 44, -6, 48, -2)
  ctx.stroke()

  ctx.globalAlpha = alpha
  ctx.fillStyle = sprite.color
  ctx.beginPath()
  ctx.moveTo(-78, 0)
  ctx.bezierCurveTo(-63, -10, -47, 9, -31, -2)
  ctx.bezierCurveTo(-15, -14, 2, 10, 19, -3)
  ctx.bezierCurveTo(28, -10, 36, -9, 44, -5)
  ctx.lineTo(48, 4)
  ctx.bezierCurveTo(36, 0, 31, 2, 23, 8)
  ctx.bezierCurveTo(5, 20, -12, -4, -27, 8)
  ctx.bezierCurveTo(-45, 21, -61, -3, -78, 7)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = PAPER
  ctx.globalAlpha = alpha * .8
  ctx.beginPath()
  ctx.moveTo(-69, 2)
  ctx.bezierCurveTo(-56, -3, -44, 14, -30, 3)
  ctx.bezierCurveTo(-13, -10, 2, 14, 20, 1)
  ctx.lineTo(25, 5)
  ctx.bezierCurveTo(5, 21, -13, -1, -29, 12)
  ctx.bezierCurveTo(-47, 24, -59, 3, -73, 9)
  ctx.closePath()
  ctx.fill()

  ctx.globalAlpha = alpha
  ctx.fillStyle = sprite.color
  strokePath(ctx, [[38, -8], [46, -17], [57, -15], [66, -8], [72, -6], [67, 0], [72, 7], [60, 11], [47, 9], [39, 4], [31, 0]], true)
  ctx.fill()
  ctx.strokeStyle = GOLD
  ctx.lineWidth = 1.5
  ctx.stroke()

  ctx.strokeStyle = GOLD
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.moveTo(47, -13)
  ctx.quadraticCurveTo(48, -24, 41, -30)
  ctx.moveTo(56, -12)
  ctx.quadraticCurveTo(60, -22, 68, -25)
  ctx.moveTo(63, -4)
  ctx.quadraticCurveTo(81, -15 - breathe, 89, -8)
  ctx.moveTo(63, 4)
  ctx.quadraticCurveTo(82, 13 + breathe, 91, 7)
  ctx.stroke()

  ctx.fillStyle = GOLD
  ctx.beginPath()
  ctx.arc(59, -6, 2, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = INK
  ctx.beginPath()
  ctx.arc(59.5, -6, .8, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = GOLD
  strokePath(ctx, [[67, 0], [76, -2], [72, 2]], true)
  ctx.fill()
  ctx.fillStyle = PAPER
  strokePath(ctx, [[64, 7], [68, 3], [70, 8], [73, 4], [72, 9]], true)
  ctx.fill()

  ctx.fillStyle = GOLD
  const spines: ReadonlyArray<readonly [number, number, number]> = [[-57, -7, -14], [-42, -4, -13], [-25, -8, -17], [-8, -6, -15], [10, -5, -14], [27, -6, -13]]
  for (const [x, y, tip] of spines) {
    strokePath(ctx, [[x - 5, y + 2], [x, tip], [x + 5, y + 1]], true)
    ctx.fill()
  }

  ctx.strokeStyle = sprite.color
  ctx.lineWidth = 4
  for (const [x, y, flip] of [[-18, 8, 1], [17, 5, -1]] as const) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + 4, y + 11 * flip, x + 14, y + 13 * flip)
    ctx.lineTo(x + 20, y + 9 * flip)
    ctx.moveTo(x + 14, y + 13 * flip)
    ctx.lineTo(x + 21, y + 14 * flip)
    ctx.moveTo(x + 14, y + 13 * flip)
    ctx.lineTo(x + 18, y + 19 * flip)
    ctx.stroke()
  }

  ctx.strokeStyle = GOLD
  ctx.lineWidth = 1.25
  for (const [scale, offset] of DRAGON_BODY_PLATES) {
    ctx.beginPath()
    ctx.arc(scale, 6 + offset, 6, -.72, .72)
    ctx.stroke()
  }

  ctx.fillStyle = sprite.color
  strokePath(ctx, [[-77, 0], [-90, -11], [-86, 0], [-92, 10], [-77, 7]], true)
  ctx.fill()

  ctx.globalAlpha = alpha * .28
  ctx.strokeStyle = GOLD
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.arc(91, 0, 13 + breathe, 0, Math.PI * 2)
  ctx.stroke()
  ctx.globalAlpha = alpha
  ctx.fillStyle = GOLD
  ctx.beginPath()
  ctx.arc(91, 0, 6, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = PAPER
  ctx.lineWidth = 1.3
  for (let ray = 0; ray < 8; ray++) {
    const angle = ray * Math.PI / 4
    ctx.beginPath()
    ctx.moveTo(91 + Math.cos(angle) * 10, Math.sin(angle) * 10)
    ctx.lineTo(91 + Math.cos(angle) * 17, Math.sin(angle) * 17)
    ctx.stroke()
  }
}

function drawArmy(ctx: CanvasRenderingContext2D, sprite: UltimateVfxSprite, alpha: number, tick: number): void {
  const banner = Math.sin((tick + sprite.delay) * .16) * 2
  ctx.globalAlpha = alpha * .18
  ctx.strokeStyle = sprite.color
  ctx.lineWidth = 12
  ctx.beginPath()
  ctx.moveTo(-18, 0)
  ctx.lineTo(35, 0)
  ctx.stroke()

  ctx.globalAlpha = alpha
  ctx.strokeStyle = GOLD
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(-11, -24)
  ctx.lineTo(-11, 17)
  ctx.stroke()
  ctx.fillStyle = sprite.color
  strokePath(ctx, [[-10, -23], [12 + banner, -19], [6 + banner, -8], [-10, -11]], true)
  ctx.fill()
  ctx.fillStyle = PAPER
  ctx.beginPath()
  ctx.arc(-1 + banner * .3, -15, 2.2, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = sprite.color
  strokePath(ctx, [[-5, -5], [7, -6], [13, 7], [8, 20], [-7, 20], [-12, 7]], true)
  ctx.fill()
  ctx.fillStyle = GOLD
  strokePath(ctx, [[-7, -7], [-2, -14], [7, -13], [11, -7], [6, -3], [-2, -3]], true)
  ctx.fill()
  ctx.fillStyle = PAPER
  ctx.beginPath()
  ctx.arc(2, -8, 5, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = INK
  ctx.fillRect(0, -10, 7, 2)

  ctx.strokeStyle = PAPER
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(4, 2)
  ctx.lineTo(32, 0)
  ctx.stroke()
  ctx.fillStyle = GOLD
  strokePath(ctx, [[38, 0], [29, -5], [31, 0], [29, 5]], true)
  ctx.fill()

  ctx.strokeStyle = sprite.color
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(-3, 19)
  ctx.lineTo(-7, 28)
  ctx.moveTo(6, 19)
  ctx.lineTo(10, 28)
  ctx.stroke()
}

export function drawUltimateVisual(
  ctx: CanvasRenderingContext2D,
  visual: UltimateVisual,
  sprite: UltimateVfxSprite,
  alpha: number,
  tick: number,
): void {
  switch (visual) {
    case 'sword': drawSword(ctx, sprite, alpha); break
    case 'meteor': drawMeteor(ctx, sprite, alpha); break
    case 'wave': drawMountainRiver(ctx, sprite, alpha, tick); break
    case 'lightning': drawLightning(ctx, sprite, alpha, tick); break
    case 'frost': drawFrost(ctx, sprite, alpha, tick); break
    case 'phoenix': drawPhoenix(ctx, sprite, alpha, tick); break
    case 'void': drawVoid(ctx, sprite, alpha, tick); break
    case 'blade': drawBlade(ctx, sprite, alpha, tick); break
    case 'dragon': drawDragon(ctx, sprite, alpha, tick); break
    case 'army': drawArmy(ctx, sprite, alpha, tick); break
  }
}

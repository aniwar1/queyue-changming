import { describe, expect, it, vi } from 'vitest'
import { WangRongGame } from './engineRuntime'
import { gameConfigFixture, heroFixture } from '../test/gameConfigFixture'
import type { GameConfig } from './runtimeConfig'

const config: GameConfig = {
  ...gameConfigFixture,
  stages: [{ id: 1, name: '测试关', minionIds: [], bossIds: [], minionCount: 0, spawnEvery: 30, hpScale: 1, speedScale: 1, final: true }],
  attackModes: Array.from({ length: 10 }, (_, id) => ({ id, name: `形态${id}`, description: '', mechanic: '', color: 'rgb(120, 226, 244)', accent: 'rgb(240, 250, 255)', soundCue: id === 8 ? 'laser_fire' : 'wave_fire', visualProfile: {} })),
  partners: [
    ...gameConfigFixture.partners,
    { ...gameConfigFixture.partners[0], id: 'moon_archer', name: '苏月弦', role: '射手', attackStyle: 'pierce' },
  ],
}

function createGame(): WangRongGame {
  const canvas = document.createElement('canvas')
  vi.spyOn(canvas, 'getContext').mockReturnValue({} as CanvasRenderingContext2D)
  return new WangRongGame(canvas, { onState: vi.fn() }, { config, hero: heroFixture, audio: null })
}

describe('data-driven attack forms', () => {
  it('creates distinct runtime behavior for every attack form', () => {
    const game = createGame() as any
    for (let form = 0; form <= 9; form++) {
      game.bolts = []
      game.traces = []
      game.stats.attackForm = form
      game.fireAttack()
      if (form === 8) {
        expect(game.traces).toHaveLength(1)
        expect(game.bolts).toHaveLength(0)
      } else {
        expect(game.bolts.length).toBeGreaterThan(0)
        expect(game.bolts.every((bolt: { form: number }) => bolt.form === form)).toBe(true)
      }
    }
    game.stats.attackForm = 0
    game.bolts = []
    game.fireAttack()
    expect(game.bolts[0].pierce).toBeGreaterThanOrEqual(4)
    game.stats.attackForm = 6
    game.bolts = []
    game.fireAttack()
    expect(game.bolts[0].splash).toBeGreaterThanOrEqual(92)
  })

  it('prevents a piercing projectile from damaging one enemy every frame', () => {
    const game = createGame() as any
    const enemy = { uid: 1, id: 'target', name: '目标', glyph: '', visualForm: 'armored_guard', kind: 'minion', x: 300, y: 360, r: 18, hp: 100, maxHp: 100, speed: 0, dmg: 0, score: 0, armor: 0, color: 'rgb(1,1,1)', accent: 'rgb(2,2,2)', hitFlash: 0, slow: 0, stun: 0, burn: 0 }
    game.enemies = [enemy]
    game.bolts = [{ x: 300, y: 360, vx: 0, vy: 0, baseVx: 0, baseVy: 0, r: 10, dmg: 10, pierce: 5, chain: 0, splash: 0, knockback: 0, kind: 'skill', form: 0, age: 0, phase: 0, hitIds: new Set() }]
    game.updateBolts()
    const afterFirstHit = enemy.hp
    game.updateBolts()
    expect(enemy.hp).toBe(afterFirstHit)
  })

  it('starts with small projectiles and grows them after a size upgrade', () => {
    const game = createGame() as any
    game.stats.attackForm = 2
    game.fireAttack()
    expect(game.bolts[0].r).toBe(4.5)
    game.applyEffect('projectileSize', .5)
    game.bolts = []
    game.fireAttack()
    expect(game.bolts[0].r).toBeCloseTo(6.75)
  })

  it('adds distinct named people as companions', () => {
    const game = createGame() as any
    game.addWingmen(2)
    expect(game.snapshot().partnerNames).toEqual(['曜承锋', '苏月弦'])
    expect(game.wingmen.map((wing: any) => wing.partner.role)).toEqual(['战士', '射手'])
  })
})

import { describe, expect, it } from 'vitest'
import {
  DRAGON_BODY_PLATES,
  drawUltimateVisual,
  ULTIMATE_VISUAL_MOTIFS,
  type UltimateVisual,
} from './ultimateVfx'

const VISUALS = Object.keys(ULTIMATE_VISUAL_MOTIFS) as UltimateVisual[]

function recordingContext() {
  const calls = new Map<string, number>()
  const context = new Proxy({} as CanvasRenderingContext2D, {
    get(_target, property) {
      return (..._args: unknown[]) => calls.set(String(property), (calls.get(String(property)) ?? 0) + 1)
    },
    set() {
      return true
    },
  })
  return { context, calls }
}

describe('ultimate visual language', () => {
  it('renders all ten ultimate silhouettes without falling back to a shared generic shape', () => {
    expect(VISUALS).toHaveLength(10)
    expect(new Set(VISUALS.map((visual) => ULTIMATE_VISUAL_MOTIFS[visual].join('·'))).size).toBe(10)

    for (const visual of VISUALS) {
      const { context, calls } = recordingContext()
      expect(() => drawUltimateVisual(context, visual, { color: 'rgb(220,180,90)', age: 24, delay: 0 }, 1, 90)).not.toThrow()
      expect(calls.get('beginPath')).toBeGreaterThan(2)
      expect((calls.get('fill') ?? 0) + (calls.get('stroke') ?? 0)).toBeGreaterThan(3)
    }
  })

  it('draws 苍龙贯日 as a dragon with head, body, spines, claws and sun, using only sparse belly plates', () => {
    expect(ULTIMATE_VISUAL_MOTIFS.dragon).toEqual(['龙首', '龙身', '鳞脊', '龙爪', '日轮'])
    expect(DRAGON_BODY_PLATES).toHaveLength(3)

    const { context, calls } = recordingContext()
    drawUltimateVisual(context, 'dragon', { color: 'rgb(80,180,160)', age: 24, delay: 0 }, 1, 90)
    expect(calls.get('bezierCurveTo')).toBeGreaterThanOrEqual(10)
    expect(calls.get('quadraticCurveTo')).toBeGreaterThanOrEqual(6)
    expect(calls.get('arc')).toBeGreaterThanOrEqual(7)
  })
})

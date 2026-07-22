import { describe, expect, it } from 'vitest'
import { assertCompleteGameConfig } from '../../src/services/game-config.service.js'

describe('game config completeness', () => {
  it('rejects a catalog that loses one of the three starting heroes', () => {
    expect(() => assertCompleteGameConfig({ skills: 100, stages: 6, minions: 20, bosses: 5, attackModes: 10, ultimateForms: 8, heroes: 2, partners: 120, audioCues: 13 })).toThrow('heroes 应为 3')
  })

  it('accepts the complete production catalog', () => {
    expect(() => assertCompleteGameConfig({ skills: 100, stages: 6, minions: 20, bosses: 5, attackModes: 10, ultimateForms: 8, heroes: 3, partners: 120, audioCues: 13 })).not.toThrow()
  })
})

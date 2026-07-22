import { describe, expect, it } from 'vitest'
import { getEnemyFigureRole } from './engineAdvanced'

describe('enemy figure roles', () => {
  it('turns every combat archetype into a distinct humanoid silhouette', () => {
    expect(getEnemyFigureRole('bone_lancer', 'minion')).toBe('spearman')
    expect(getEnemyFigureRole('shield_gnoll', 'minion')).toBe('shieldbearer')
    expect(getEnemyFigureRole('sun_archer', 'minion')).toBe('archer')
    expect(getEnemyFigureRole('moon_assassin', 'minion')).toBe('assassin')
    expect(getEnemyFigureRole('scarlet_mage', 'minion')).toBe('mystic')
    expect(getEnemyFigureRole('crimson_overlord', 'boss')).toBe('warlord')
  })
})

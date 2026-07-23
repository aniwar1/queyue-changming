import type { GameConfig, HeroDef } from '../game/runtimeConfig'

export const heroFixture: HeroDef = {
  id: 'wang_rong', name: '王荣荣', title: '镇阵女将', attackKind: 'wave', attackName: '破阵光波',
  description: '光波宽、穿透高。', primaryColor: 'rgb(58, 137, 129)', accentColor: 'rgb(236, 193, 99)',
  baseStats: { attackForm: 0, boltDamage: 5, fireCdMul: 1, critChance: 0.04 }, visualProfile: { silhouette: 'general' },
}

export const gameConfigFixture: GameConfig = {
  version: 'test', skills: [], monsters: [], stages: [], attackModes: [], ultimateForms: [],
  heroes: [
    heroFixture,
    { ...heroFixture, id: 'shen_yao', name: '沈曜', title: '曜光机关师', attackKind: 'laser', attackName: '曜光激光', baseStats: { attackForm: 8, boltDamage: 2.8, boltPierce: 1, fireCdMul: .48, critChance: .06 }, visualProfile: { silhouette: 'engineer' } },
    { ...heroFixture, id: 'pei_lingxiao', name: '裴凌霄', title: '凌云剑客', attackKind: 'sword', attackName: '裂空剑罡', baseStats: { attackForm: 2, boltDamage: 7.5, boltPierce: 3, fireCdMul: 1.35, critChance: .12 }, visualProfile: { silhouette: 'swordsman' } },
  ],
  partners: [
    { id: 'solar_blade', name: '曜承锋', title: '日冕·巡天剑客', glyph: '剑', role: '战士', attackStyle: 'blink', signature: '曜折空连斩', color: 'rgb(242,177,72)', accent: 'rgb(255,232,150)', damageMul: 1.08, cadenceMul: 1 },
  ],
  audioCues: [],
}

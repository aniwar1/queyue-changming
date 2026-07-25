import type { GameConfig, HeroDef } from '../game/runtimeConfig'

export const heroFixture: HeroDef = {
  id: 'wang_rong', name: '王荣荣', title: '镇阵女将', attackKind: 'wave', attackName: '破阵光波',
  description: '光波宽、穿透高。', primaryColor: 'rgb(58, 137, 129)', accentColor: 'rgb(236, 193, 99)',
  baseStats: { attackForm: 0, boltDamage: 5, fireCdMul: 1, critChance: 0.04 }, visualProfile: { silhouette: 'general' },
}

export const gameConfigFixture: GameConfig = {
  version: 'test', skills: [], monsters: [], stages: [{
    id: 10,
    name: '却月终局',
    minionIds: [],
    bossIds: [],
    minionCount: 0,
    spawnEvery: 30,
    hpScale: 1,
    speedScale: 1,
    final: true,
    epilogue: {
      version: 'queyue-epilogue-comic-v15-20260725',
      panels: [
        { order: 1, chapter: '终章之一', title: '长夜裂晓', copy: '月刃横空，机锋照夜，剑光斩断最后一缕魔息。天还未亮，云海深处却已有晨色回答。', assetId: 'epilogue-queyue-01-dawnstrike-v2', scene: 'final_strike' },
        { order: 2, chapter: '终章之二', title: '孤烽复明', copy: '三双染尘的手，把破碎的月轮重新合拢。孤烽穿云而起，替一城灯火接回失落的天光。', assetId: 'epilogue-queyue-02-beacon-rekindled-v2', scene: 'beacon_rekindled' },
        { order: 3, chapter: '终章之三', title: '万灯候归', copy: '城门无鼓，只有一盏小灯递到归人手中。长桥两侧，万家灯火次第醒来，照见他们终于走回人间。', assetId: 'epilogue-queyue-03-homecoming-v2', scene: 'homecoming' },
        { order: 4, chapter: '终章之四', title: '此夜长明', copy: '月会西沉，烽火也会老去。可只要仍有人立在光前，长夜便永远少不了一轮将明的月。', assetId: 'epilogue-queyue-04-vigil-v2', scene: 'vigil' },
      ],
    },
  }], attackModes: [], ultimateForms: [],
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

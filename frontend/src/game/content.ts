export type SkillTrack =
  | 'projectile'
  | 'tempo'
  | 'crit'
  | 'ultimate'
  | 'barrier'
  | 'wingman'
  | 'control'
  | 'survival'
  | 'economy'
  | 'boss'

export type SkillEffectKey =
  | 'boltDamage'
  | 'fireRate'
  | 'boltPierce'
  | 'multishot'
  | 'boltSpeed'
  | 'splash'
  | 'chain'
  | 'burn'
  | 'autoDamage'
  | 'autoRate'
  | 'critChance'
  | 'critDamage'
  | 'ultDamage'
  | 'ultRadius'
  | 'ultCooldown'
  | 'ultKnockback'
  | 'ultFreeze'
  | 'ultExecute'
  | 'unlockBarrier'
  | 'barrierMax'
  | 'barrierRegen'
  | 'barrierThorns'
  | 'barrierDuration'
  | 'barrierCooldown'
  | 'barrierSlow'
  | 'addWingman'
  | 'wingmanDamage'
  | 'wingmanRate'
  | 'wingmanRange'
  | 'wingmanPierce'
  | 'wingmanSplash'
  | 'slowChance'
  | 'slowPower'
  | 'stunChance'
  | 'knockback'
  | 'crystalMax'
  | 'repair'
  | 'repairOnKill'
  | 'damageReduction'
  | 'xpGain'
  | 'scoreGain'
  | 'choiceLuck'
  | 'levelPace'
  | 'bossDamage'
  | 'bossArmorBreak'
  | 'execute'

export interface SkillEffect {
  key: SkillEffectKey
  value: number
}

export interface SkillDef {
  id: string
  track: SkillTrack
  name: string
  desc: string
  effects: SkillEffect[]
}

export interface MinionType {
  id: string
  name: string
  glyph: string
  hp: number
  r: number
  speed: number
  dmg: number
  score: number
  armor: number
  color: string
  accent: string
}

export interface BossType {
  id: string
  name: string
  glyph: string
  hp: number
  r: number
  speed: number
  dmg: number
  score: number
  armor: number
  color: string
  accent: string
}

export interface StageDef {
  id: number
  name: string
  minionIds: string[]
  bossIds: string[]
  minionCount: number
  spawnEvery: number
  hpScale: number
  speedScale: number
  final?: boolean
}

export const MINION_TYPES: MinionType[] = [
  { id: 'ember_imp', name: '赤焰小鬼', glyph: '焰', hp: 7, r: 14, speed: 1.16, dmg: 5, score: 90, armor: 0, color: 'rgb(226, 91, 69)', accent: 'rgb(255, 177, 92)' },
  { id: 'iron_guard', name: '玄甲角魔', glyph: '玄', hp: 16, r: 18, speed: 0.78, dmg: 10, score: 150, armor: 1, color: 'rgb(142, 151, 166)', accent: 'rgb(215, 221, 228)' },
  { id: 'shadow_runner', name: '影爪魅', glyph: '影', hp: 9, r: 13, speed: 1.55, dmg: 7, score: 130, armor: 0, color: 'rgb(108, 92, 176)', accent: 'rgb(178, 160, 245)' },
  { id: 'venom_crawler', name: '百毒爪兽', glyph: '毒', hp: 12, r: 15, speed: 1.05, dmg: 8, score: 135, armor: 0, color: 'rgb(101, 184, 91)', accent: 'rgb(190, 242, 126)' },
  { id: 'frostling', name: '霜魄', glyph: '霜', hp: 11, r: 15, speed: 0.92, dmg: 7, score: 140, armor: 0, color: 'rgb(96, 180, 226)', accent: 'rgb(200, 241, 255)' },
  { id: 'stone_bruiser', name: '夔石巨兽', glyph: '石', hp: 22, r: 20, speed: 0.58, dmg: 13, score: 210, armor: 2, color: 'rgb(136, 113, 88)', accent: 'rgb(214, 187, 139)' },
  { id: 'blade_wisp', name: '飞刃伥', glyph: '刃', hp: 10, r: 14, speed: 1.35, dmg: 9, score: 150, armor: 0, color: 'rgb(207, 114, 184)', accent: 'rgb(255, 190, 236)' },
  { id: 'storm_scout', name: '惊雷魔蝠', glyph: '雷', hp: 13, r: 15, speed: 1.28, dmg: 8, score: 155, armor: 0, color: 'rgb(98, 141, 230)', accent: 'rgb(170, 205, 255)' },
  { id: 'bone_lancer', name: '白骨矛妖', glyph: '骨', hp: 15, r: 17, speed: 0.96, dmg: 11, score: 175, armor: 1, color: 'rgb(202, 192, 169)', accent: 'rgb(244, 232, 204)' },
  { id: 'scarlet_mage', name: '丹砂魔巫', glyph: '砂', hp: 18, r: 18, speed: 0.82, dmg: 14, score: 220, armor: 0, color: 'rgb(194, 63, 96)', accent: 'rgb(255, 148, 178)' },
  { id: 'void_tick', name: '幽隙蠹', glyph: '蠹', hp: 8, r: 12, speed: 1.72, dmg: 5, score: 120, armor: 0, color: 'rgb(128, 84, 214)', accent: 'rgb(201, 170, 255)' },
  { id: 'shield_gnoll', name: '盾鬣魔兵', glyph: '盾', hp: 24, r: 20, speed: 0.7, dmg: 12, score: 240, armor: 3, color: 'rgb(159, 126, 73)', accent: 'rgb(235, 199, 111)' },
  { id: 'plague_rat', name: '疫鼠', glyph: '疫', hp: 9, r: 12, speed: 1.48, dmg: 6, score: 125, armor: 0, color: 'rgb(133, 171, 76)', accent: 'rgb(214, 239, 126)' },
  { id: 'mirror_knight', name: '镜甲妖骑', glyph: '镜', hp: 28, r: 21, speed: 0.66, dmg: 16, score: 280, armor: 3, color: 'rgb(111, 159, 187)', accent: 'rgb(214, 242, 255)' },
  { id: 'sun_archer', name: '金乌射妖', glyph: '弓', hp: 14, r: 15, speed: 1.12, dmg: 10, score: 170, armor: 0, color: 'rgb(231, 156, 73)', accent: 'rgb(255, 221, 130)' },
  { id: 'moon_assassin', name: '望舒影魔', glyph: '月', hp: 16, r: 16, speed: 1.5, dmg: 12, score: 230, armor: 1, color: 'rgb(93, 105, 196)', accent: 'rgb(180, 190, 255)' },
  { id: 'lava_hound', name: '丹炉火犬', glyph: '火', hp: 26, r: 19, speed: 1.0, dmg: 15, score: 260, armor: 2, color: 'rgb(203, 85, 42)', accent: 'rgb(255, 178, 86)' },
  { id: 'crystal_spider', name: '琉璃蛛', glyph: '璃', hp: 20, r: 17, speed: 1.2, dmg: 11, score: 230, armor: 1, color: 'rgb(93, 198, 211)', accent: 'rgb(192, 252, 255)' },
  { id: 'war_drummer', name: '鼓阵山魈', glyph: '鼓', hp: 30, r: 22, speed: 0.74, dmg: 18, score: 320, armor: 2, color: 'rgb(185, 87, 58)', accent: 'rgb(255, 187, 133)' },
  { id: 'abyss_colossus', name: '九幽巨魔', glyph: '幽', hp: 42, r: 25, speed: 0.52, dmg: 24, score: 460, armor: 4, color: 'rgb(83, 63, 119)', accent: 'rgb(173, 143, 232)' },
]

export const BOSS_TYPES: BossType[] = [
  { id: 'crimson_overlord', name: '赤霄侯', glyph: '赤', hp: 1040, r: 42, speed: 0.42, dmg: 38, score: 1800, armor: 3, color: 'rgb(165, 45, 62)', accent: 'rgb(255, 146, 118)' },
  { id: 'frost_queen', name: '霜华君', glyph: '霜', hp: 1280, r: 40, speed: 0.46, dmg: 42, score: 2200, armor: 4, color: 'rgb(72, 147, 207)', accent: 'rgb(204, 240, 255)' },
  { id: 'storm_warlord', name: '雷铠将', glyph: '雷', hp: 1560, r: 44, speed: 0.54, dmg: 46, score: 2600, armor: 5, color: 'rgb(88, 96, 210)', accent: 'rgb(190, 200, 255)' },
  { id: 'venom_oracle', name: '毒渊巫祝', glyph: '祝', hp: 1880, r: 43, speed: 0.48, dmg: 52, score: 3000, armor: 5, color: 'rgb(82, 156, 92)', accent: 'rgb(190, 246, 146)' },
  { id: 'astral_dragon', name: '应龙夜影', glyph: '龙', hp: 2480, r: 52, speed: 0.38, dmg: 64, score: 4200, armor: 7, color: 'rgb(112, 55, 165)', accent: 'rgb(219, 176, 255)' },
]

export const STAGES: StageDef[] = [
  { id: 1, name: '青石关', minionIds: ['ember_imp', 'iron_guard', 'shadow_runner', 'venom_crawler'], bossIds: ['crimson_overlord'], minionCount: 30, spawnEvery: 30, hpScale: 1.12, speedScale: 0.96 },
  { id: 2, name: '霜火渡', minionIds: ['frostling', 'stone_bruiser', 'blade_wisp', 'storm_scout'], bossIds: ['frost_queen'], minionCount: 38, spawnEvery: 27, hpScale: 1.24, speedScale: 1 },
  { id: 3, name: '白骨原', minionIds: ['bone_lancer', 'scarlet_mage', 'void_tick', 'shield_gnoll'], bossIds: ['storm_warlord'], minionCount: 46, spawnEvery: 24, hpScale: 1.36, speedScale: 1.04 },
  { id: 4, name: '望舒林', minionIds: ['plague_rat', 'mirror_knight', 'sun_archer', 'moon_assassin'], bossIds: ['venom_oracle'], minionCount: 54, spawnEvery: 21, hpScale: 1.48, speedScale: 1.07 },
  { id: 5, name: '琉璃城', minionIds: ['lava_hound', 'crystal_spider', 'war_drummer', 'abyss_colossus'], bossIds: ['astral_dragon'], minionCount: 100, spawnEvery: 12, hpScale: 1.92, speedScale: 1.18 },
  { id: 6, name: '却月终阵', minionIds: MINION_TYPES.map((m) => m.id), bossIds: BOSS_TYPES.map((b) => b.id), minionCount: 160, spawnEvery: 8, hpScale: 2.25, speedScale: 1.22, final: true },
]

type SkillSeed = [string, string, SkillEffect[]]

const makeSkills = (track: SkillTrack, seeds: SkillSeed[]): SkillDef[] =>
  seeds.map(([name, desc, effects], index) => ({
    id: `${track}_${String(index + 1).padStart(2, '0')}`,
    track,
    name,
    desc,
    effects,
  }))

export const SKILL_POOL: SkillDef[] = [
  ...makeSkills('projectile', [
    ['破晓流光', '流光威力 +1', [{ key: 'boltDamage', value: 1 }]],
    ['连珠引', '出手速度提升 12%', [{ key: 'fireRate', value: 0.12 }]],
    ['透甲光', '流光穿透 +1', [{ key: 'boltPierce', value: 1 }]],
    ['双弦并发', '流光额外分化 1 道', [{ key: 'multishot', value: 1 }]],
    ['追风式', '流光速度提升 18%', [{ key: 'boltSpeed', value: 0.18 }]],
    ['震雷符', '命中后波及近敌', [{ key: 'splash', value: 5 }]],
    ['回风引', '命中后折返 1 次', [{ key: 'chain', value: 1 }]],
    ['灼心火', '命中后附加灼烧', [{ key: 'burn', value: 2 }]],
    ['碎星轮', '流光威力 +2，出手稍缓', [{ key: 'boltDamage', value: 2 }, { key: 'fireRate', value: -0.05 }]],
    ['天罗式', '额外分化 2 道，单道略弱', [{ key: 'multishot', value: 2 }, { key: 'boltDamage', value: -1 }]],
  ]),
  ...makeSkills('tempo', [
    ['叠浪诀', '出手速度提升 16%', [{ key: 'fireRate', value: 0.16 }]],
    ['守一式', '自发流光威力 +1', [{ key: 'autoDamage', value: 1 }]],
    ['巡天印', '自发流光更为频密', [{ key: 'autoRate', value: 0.14 }]],
    ['回气诀', '敕令蓄势加快 8%', [{ key: 'ultCooldown', value: 0.08 }]],
    ['灵犀换手', '流光速度与出手略增', [{ key: 'boltSpeed', value: 0.1 }, { key: 'fireRate', value: 0.08 }]],
    ['从容应阵', '功勋与阅历各增 8%', [{ key: 'scoreGain', value: 0.08 }, { key: 'xpGain', value: 0.08 }]],
    ['短诵诀', '出手加快，威力 +1', [{ key: 'fireRate', value: 0.08 }, { key: 'boltDamage', value: 1 }]],
    ['战意行周天', '进境所需阅历降低', [{ key: 'levelPace', value: 0.08 }]],
    ['心眼寻敌', '自发流光索敌更远', [{ key: 'wingmanRange', value: 40 }, { key: 'autoRate', value: 0.08 }]],
    ['疾如风雷', '出手与自发频率一并提升', [{ key: 'fireRate', value: 0.1 }, { key: 'autoRate', value: 0.1 }]],
  ]),
  ...makeSkills('crit', [
    ['观隙', '会心率 +8%', [{ key: 'critChance', value: 0.08 }]],
    ['断金', '会心威力 +30%', [{ key: 'critDamage', value: 0.3 }]],
    ['鹰扬目', '会心率 +10%', [{ key: 'critChance', value: 0.1 }]],
    ['循隙连斩', '会心率提升，并多折返 1 次', [{ key: 'critChance', value: 0.06 }, { key: 'chain', value: 1 }]],
    ['金芒贯日', '会心威力 +45%', [{ key: 'critDamage', value: 0.45 }]],
    ['险中取势', '会心率 +16%，阵壁上限 -8', [{ key: 'critChance', value: 0.16 }, { key: 'barrierMax', value: -8 }]],
    ['百发令', '自发流光更易会心', [{ key: 'critChance', value: 0.07 }, { key: 'autoDamage', value: 1 }]],
    ['裂甲锋', '会心威力提升，尤擅破首', [{ key: 'critDamage', value: 0.25 }, { key: 'bossArmorBreak', value: 1 }]],
    ['猎首纹', '斩将界线 +2%', [{ key: 'execute', value: 0.02 }]],
    ['无双锋', '会心率 +12%，会心威力 +25%', [{ key: 'critChance', value: 0.12 }, { key: 'critDamage', value: 0.25 }]],
  ]),
  ...makeSkills('ultimate', [
    ['撼山敕', '敕令威力 +6', [{ key: 'ultDamage', value: 6 }]],
    ['列宿环', '敕令范围 +30', [{ key: 'ultRadius', value: 30 }]],
    ['王命有复', '敕令蓄势加快 12%', [{ key: 'ultCooldown', value: 0.12 }]],
    ['惊鼓退阵', '敕令击退更强', [{ key: 'ultKnockback', value: 18 }]],
    ['玄冰敕', '命中后定敌 1.4 秒', [{ key: 'ultFreeze', value: 84 }]],
    ['秋决', '敕令可斩低势之敌', [{ key: 'ultExecute', value: 0.08 }]],
    ['两仪迸发', '敕令范围与威力齐增', [{ key: 'ultRadius', value: 22 }, { key: 'ultDamage', value: 4 }]],
    ['纳气归元', '敕令蓄势加快 18%', [{ key: 'ultCooldown', value: 0.18 }]],
    ['星台共鸣', '颁令时同时修复星台', [{ key: 'repair', value: 10 }, { key: 'ultDamage', value: 2 }]],
    ['王印', '敕令威力、范围与蓄势皆增', [{ key: 'ultDamage', value: 5 }, { key: 'ultRadius', value: 20 }, { key: 'ultCooldown', value: 0.08 }]],
  ]),
  ...makeSkills('barrier', [
    ['却月初成', '悟得护阵之壁', [{ key: 'unlockBarrier', value: 1 }]],
    ['重门', '阵壁上限 +45', [{ key: 'barrierMax', value: 45 }]],
    ['荆垣', '触阵之敌额外受创', [{ key: 'barrierThorns', value: 4 }]],
    ['生息壁', '阵壁徐徐自复', [{ key: 'barrierRegen', value: 0.06 }]],
    ['长垣', '阵壁延续 4 秒', [{ key: 'barrierDuration', value: 240 }]],
    ['复垒', '阵壁破后更快重成', [{ key: 'barrierCooldown', value: 0.18 }]],
    ['霜垣', '触阵之敌行动迟缓', [{ key: 'barrierSlow', value: 90 }]],
    ['琉璃重甲', '阵壁上限 +70，重成稍缓', [{ key: 'barrierMax', value: 70 }, { key: 'barrierCooldown', value: -0.05 }]],
    ['坚壁清野', '阵壁反击与敕令范围齐增', [{ key: 'barrierThorns', value: 3 }, { key: 'ultRadius', value: 12 }]],
    ['金城汤池', '阵壁上限、反击与解锁齐备', [{ key: 'unlockBarrier', value: 1 }, { key: 'barrierMax', value: 35 }, { key: 'barrierThorns', value: 2 }]],
  ]),
  ...makeSkills('wingman', [
    ['飞剑出匣', '得 1 柄自行寻敌的飞剑', [{ key: 'addWingman', value: 1 }]],
    ['双剑合璧', '再得 2 柄飞剑', [{ key: 'addWingman', value: 2 }]],
    ['砺锋', '飞剑威力 +1', [{ key: 'wingmanDamage', value: 1 }]],
    ['御剑诀', '飞剑出手更频密', [{ key: 'wingmanRate', value: 0.16 }]],
    ['千里目', '飞剑寻敌范围 +70', [{ key: 'wingmanRange', value: 70 }]],
    ['贯阵剑', '飞剑穿透 +1', [{ key: 'wingmanPierce', value: 1 }]],
    ['剑气四溢', '飞剑命中后波及近敌', [{ key: 'wingmanSplash', value: 4 }]],
    ['金翎剑阵', '飞剑 +1，威力 +1', [{ key: 'addWingman', value: 1 }, { key: 'wingmanDamage', value: 1 }]],
    ['心剑相应', '飞剑出手与会心率齐增', [{ key: 'wingmanRate', value: 0.1 }, { key: 'critChance', value: 0.06 }]],
    ['万剑朝宗', '飞剑 +2，寻敌更远', [{ key: 'addWingman', value: 2 }, { key: 'wingmanRange', value: 50 }]],
  ]),
  ...makeSkills('control', [
    ['寒芒', '命中时有机会迟敌', [{ key: 'slowChance', value: 0.12 }]],
    ['迟行阵', '迟敌之效更强', [{ key: 'slowPower', value: 0.08 }]],
    ['惊雷符', '命中时有机会定敌', [{ key: 'stunChance', value: 0.06 }]],
    ['回风势', '流光可将敌逼退', [{ key: 'knockback', value: 8 }]],
    ['霜雷合契', '迟敌与定敌之机齐增', [{ key: 'slowChance', value: 0.08 }, { key: 'stunChance', value: 0.04 }]],
    ['缚足纹', '迟敌更久', [{ key: 'slowPower', value: 0.05 }, { key: 'slowChance', value: 0.08 }]],
    ['震阵流光', '击退与波及齐增', [{ key: 'knockback', value: 6 }, { key: 'splash', value: 3 }]],
    ['冰界封途', '触阵之敌迟滞更久', [{ key: 'barrierSlow', value: 120 }]],
    ['止戈令', '定敌之机 +8%', [{ key: 'stunChance', value: 0.08 }]],
    ['风霜雷动', '迟敌、定敌与击退皆增', [{ key: 'slowChance', value: 0.08 }, { key: 'stunChance', value: 0.04 }, { key: 'knockback', value: 5 }]],
  ]),
  ...makeSkills('survival', [
    ['星台拓脉', '星台上限 +20，并修复同值', [{ key: 'crystalMax', value: 20 }, { key: 'repair', value: 20 }]],
    ['息兵缮城', '立即修复星台 25 点', [{ key: 'repair', value: 25 }]],
    ['以战养阵', '每次斩敌都略复星台', [{ key: 'repairOnKill', value: 1.2 }]],
    ['玄武覆城', '星台所受伤害降低 8%', [{ key: 'damageReduction', value: 0.08 }]],
    ['甘泉生脉', '星台上限 +35', [{ key: 'crystalMax', value: 35 }]],
    ['坚守令', '星台减伤与阵壁上限齐增', [{ key: 'damageReduction', value: 0.05 }, { key: 'barrierMax', value: 25 }]],
    ['回春照', '立即修复星台 45 点', [{ key: 'repair', value: 45 }]],
    ['高地不移', '星台上限与减伤齐增', [{ key: 'crystalMax', value: 18 }, { key: 'damageReduction', value: 0.06 }]],
    ['余勇生辉', '斩敌修复与阅历所得齐增', [{ key: 'repairOnKill', value: 0.8 }, { key: 'xpGain', value: 0.08 }]],
    ['背城一阵', '大幅修复星台，并悟得阵壁', [{ key: 'repair', value: 30 }, { key: 'unlockBarrier', value: 1 }]],
  ]),
  ...makeSkills('economy', [
    ['博闻', '阅历所得 +14%', [{ key: 'xpGain', value: 0.14 }]],
    ['悬赏令', '功勋所得 +15%', [{ key: 'scoreGain', value: 0.15 }]],
    ['识途', '择术时更易遇见上乘之法', [{ key: 'choiceLuck', value: 1 }]],
    ['顿悟', '进境所需阅历降低 10%', [{ key: 'levelPace', value: 0.1 }]],
    ['乘胜', '阅历与功勋所得各增 8%', [{ key: 'xpGain', value: 0.08 }, { key: 'scoreGain', value: 0.08 }]],
    ['清点首级', '功勋更多，自发流光威力 +1', [{ key: 'scoreGain', value: 0.1 }, { key: 'autoDamage', value: 1 }]],
    ['转饷', '阵壁上限与流光威力齐增', [{ key: 'barrierMax', value: 20 }, { key: 'boltDamage', value: 1 }]],
    ['百战成识', '阅历 +25%，星台减伤略降', [{ key: 'xpGain', value: 0.25 }, { key: 'damageReduction', value: -0.03 }]],
    ['功曹簿', '功勋 +25%，破首威力 +5%', [{ key: 'scoreGain', value: 0.25 }, { key: 'bossDamage', value: 0.05 }]],
    ['兼收并蓄', '阅历、择术与进境效率皆增', [{ key: 'xpGain', value: 0.1 }, { key: 'choiceLuck', value: 1 }, { key: 'levelPace', value: 0.06 }]],
  ]),
  ...makeSkills('boss', [
    ['折王旌', '破首威力 +12%', [{ key: 'bossDamage', value: 0.12 }]],
    ['破甲令', '削弱首领护甲', [{ key: 'bossArmorBreak', value: 2 }]],
    ['斩将', '斩将界线 +5%', [{ key: 'execute', value: 0.05 }]],
    ['两雄相逢', '破首威力 +18%', [{ key: 'bossDamage', value: 0.18 }]],
    ['先声夺人', '破首威力与出手速度齐增', [{ key: 'bossDamage', value: 0.1 }, { key: 'fireRate', value: 0.08 }]],
    ['逆鳞刺', '穿透 +1，破首威力提升', [{ key: 'boltPierce', value: 1 }, { key: 'bossDamage', value: 0.08 }]],
    ['诛邪终式', '敕令对首领威力更强', [{ key: 'ultDamage', value: 5 }, { key: 'bossDamage', value: 0.08 }]],
    ['猎首', '破首威力 +10%，会心率 +6%', [{ key: 'bossDamage', value: 0.1 }, { key: 'critChance', value: 0.06 }]],
    ['飞剑碎甲', '飞剑更擅破首与破甲', [{ key: 'wingmanDamage', value: 1 }, { key: 'bossArmorBreak', value: 1 }]],
    ['五王却步', '终阵中，破首、斩将与破甲皆增', [{ key: 'bossDamage', value: 0.15 }, { key: 'execute', value: 0.03 }, { key: 'bossArmorBreak', value: 1 }]],
  ]),
]

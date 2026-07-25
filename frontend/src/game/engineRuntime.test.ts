import { describe, expect, it, vi } from 'vitest'
import {
  companionArchetype,
  companionElement,
  companionElementLabel,
  ELITE_AFFIX_POOL,
  enemySpriteFrameIndex,
  enemyVisualCategory,
  GENERATED_BOSS_IDS,
  generatedBossSpriteFrameIndex,
  HERO_SPRITE_BASE_HEIGHT,
  HERO_SPRITE_SIZE_MULTIPLIER,
  heroAttackDuration,
  heroAttackPose,
  isCreatureVisualForm,
  isDemonVisualForm,
  QueyueGame,
  SPIRIT_GUARDIAN_FRAMES,
  sweptLaserIntersectsProjectile,
  bossFormName,
} from './engineRuntime'
import { gameConfigFixture, heroFixture } from '../test/gameConfigFixture'
import type { GameConfig, MonsterDef, SkillDef } from './runtimeConfig'

const config: GameConfig = {
  ...gameConfigFixture,
  skills: [
    { id: 'arrow-basic', track: 'projectile', name: '穿云矢', desc: '', effects: [{ key: 'attackForm', value: 0 }] },
    { id: 'arrow-homing', track: 'projectile', name: '追星矢', desc: '', effects: [{ key: 'attackForm', value: 1 }] },
    { id: 'arrow-scatter', track: 'projectile', name: '散华矢', desc: '', effects: [{ key: 'attackForm', value: 3 }] },
    { id: 'ult-basic', track: 'ultimate', name: '归宗剑阵', desc: '', effects: [{ key: 'ultForm', value: 0 }] },
    { id: 'ult-frost', track: 'ultimate', name: '寒狱剑阵', desc: '', effects: [{ key: 'ultForm', value: 4 }] },
    { id: 'ult-burst', track: 'ultimate', name: '爆星剑阵', desc: '', effects: [{ key: 'ultForm', value: 6 }] },
    { id: 'wing-recruit', track: 'wingman', name: '并肩', desc: '', effects: [{ key: 'addWingman', value: 1 }] },
    { id: 'wing-damage', track: 'wingman', name: '砺锋', desc: '', effects: [{ key: 'wingmanDamage', value: 1 }] },
    { id: 'wing-rate', track: 'wingman', name: '灵犀', desc: '', effects: [{ key: 'wingmanRate', value: .12 }] },
    { id: 'tempo', track: 'tempo', name: '疾射', desc: '', effects: [{ key: 'fireRate', value: .08 }] },
  ],
  stages: [{ id: 1, name: '测试关', minionIds: [], bossIds: [], minionCount: 0, spawnEvery: 30, hpScale: 1, speedScale: 1, final: true }],
  attackModes: Array.from({ length: 10 }, (_, id) => ({ id, name: `形态${id}`, description: '', mechanic: '', color: 'rgb(120, 226, 244)', accent: 'rgb(240, 250, 255)', soundCue: id === 8 ? 'laser_fire' : 'wave_fire', visualProfile: {} })),
  ultimateForms: Array.from({ length: 10 }, (_, id) => ({ id, name: `大招${id}`, shortName: `式${id}`, description: '', color: 'rgb(230,180,90)', accent: 'rgb(250,230,170)' })),
  partners: [
    ...gameConfigFixture.partners,
    { ...gameConfigFixture.partners[0], id: 'verdant_archer', name: '翠月弦', role: '射手', attackStyle: 'pierce', element: 'wood' },
  ],
}

function createGame(gameConfig: GameConfig = config, hero = heroFixture): QueyueGame {
  const canvas = document.createElement('canvas')
  vi.spyOn(canvas, 'getContext').mockReturnValue({} as CanvasRenderingContext2D)
  return new QueyueGame(canvas, { onState: vi.fn() }, { config: gameConfig, hero, audio: null })
}

function monster(overrides: Partial<MonsterDef> = {}): MonsterDef {
  return { id: 'iron_guard', name: '试炼敌', glyph: '敌', visualForm: 'armored_guard', kind: 'minion', hp: 100, r: 18, speed: 1, dmg: 8, score: 10, armor: 0, color: 'rgb(120,80,60)', accent: 'rgb(230,180,90)', ...overrides }
}

describe('data-driven attack forms', () => {
  it('assigns all twelve new bosses unique atlas frames and unique form labels', () => {
    expect(GENERATED_BOSS_IDS).toHaveLength(12)
    expect(new Set(GENERATED_BOSS_IDS).size).toBe(12)
    expect(new Set(GENERATED_BOSS_IDS.map(generatedBossSpriteFrameIndex)).size).toBe(12)
    expect(new Set(GENERATED_BOSS_IDS.map((id) => bossFormName(id, id))).size).toBe(12)
  })

  it('uses each boss movement pattern supplied by the dataset', () => {
    const game = createGame() as any
    for (const behavior of ['march', 'teleport', 'erratic', 'ranged', 'charge'] as const) {
      expect(game.baseBehavior(monster({ kind: 'boss', behavior }))).toBe(behavior)
    }
    expect(game.makeEnemy(monster({ kind: 'boss', behavior: 'charge' })).dashCd).toBeGreaterThan(0)
  })
  it('renders every playable hero at exactly half the previous atlas height', () => {
    expect(HERO_SPRITE_SIZE_MULTIPLIER).toBe(.5)
    expect(HERO_SPRITE_BASE_HEIGHT * HERO_SPRITE_SIZE_MULTIPLIER).toBe(56)
  })

  it('gives all five elemental spirit guardians a dedicated generated sprite frame', () => {
    expect(Object.keys(SPIRIT_GUARDIAN_FRAMES)).toEqual(['metal', 'wood', 'water', 'fire', 'earth'])
    expect(new Set(Object.values(SPIRIT_GUARDIAN_FRAMES).map((frame) => `${frame.x}:${frame.width}`)).size).toBe(5)
    expect(Object.values(SPIRIT_GUARDIAN_FRAMES).every((frame) => frame.height === 793)).toBe(true)
  })

  it('gives every hero a readable windup, strike, and recovery instead of a static firing pose', () => {
    for (const attackKind of ['wave', 'laser', 'sword'] as const) {
      const duration = heroAttackDuration(attackKind)
      const windup = heroAttackPose(attackKind, duration - 1)
      const strike = heroAttackPose(attackKind, Math.ceil(duration * .55))
      const recovery = heroAttackPose(attackKind, Math.ceil(duration * .2))

      expect(windup.phase).toBe('windup')
      expect(windup.offsetX).toBeLessThan(0)
      expect(strike.phase).toBe('strike')
      expect(strike.trailAlpha).toBeGreaterThan(.2)
      expect(strike.scaleX).toBeGreaterThan(1)
      expect(recovery.phase).toBe('recovery')
      expect(recovery.progress).toBeGreaterThan(strike.progress)
    }
  })

  it('uses hero-specific attack timing whenever a shot is fired', () => {
    for (const attackKind of ['wave', 'laser', 'sword'] as const) {
      const hero = gameConfigFixture.heroes.find((candidate) => candidate.attackKind === attackKind)!
      const game = createGame(config, hero) as any
      game.fireAttack()
      expect(game.heroAttackFrames).toBe(heroAttackDuration(attackKind))
    }
  })

  it('freezes the simulation while paused and resumes from the same frame', () => {
    const game = createGame() as any
    game.playFrames = 120
    game.tick = 240
    game.heroAttackFrames = 5

    game.pause()
    expect(game.snapshot()).toMatchObject({ status: 'paused', seconds: 2, stagePhase: '暂停' })
    game.update()
    expect(game.playFrames).toBe(120)
    expect(game.tick).toBe(240)
    expect(game.heroAttackFrames).toBe(5)

    game.resume()
    game.update()
    expect(game.snapshot().status).toBe('playing')
    expect(game.playFrames).toBe(121)
    expect(game.tick).toBe(241)
    expect(game.heroAttackFrames).toBe(4)
  })

  it('halves the base attack cadence while preserving fire-rate upgrades', () => {
    const game = createGame() as any
    expect(game.fireCd()).toBe(22)
    game.applyEffect('fireRate', .5)
    expect(game.fireCd()).toBe(11)
  })

  it('reports live character combat stats using the values that resolve attacks', () => {
    const game = createGame() as any

    expect(game.snapshot()).toMatchObject({
      attackPower: 5,
      attacksPerSecond: 2.73,
      pierceCount: 4,
      pierceKind: '穿透',
      critChancePercent: 4,
      critDamagePercent: 175,
    })

    game.applyEffect('boltDamage', 1.5)
    game.applyEffect('fireRate', .2)
    game.applyEffect('boltPierce', 1)
    game.applyEffect('critChance', .05)
    game.applyEffect('critDamage', .25)

    expect(game.snapshot()).toMatchObject({
      attackPower: 6.5,
      attacksPerSecond: 3.33,
      pierceCount: 5,
      pierceKind: '穿透',
      critChancePercent: 9,
      critDamagePercent: 200,
    })
  })

  it('applies data-driven level growth to attacks, ultimates, and spirit pets', () => {
    const growthHero = {
      ...heroFixture,
      baseStats: {
        ...heroFixture.baseStats,
        levelDamageGrowth: .04,
        levelUltimateGrowth: .05,
        levelPetGrowth: .03,
        lateGrowthStart: 15,
        lateLevelDamageGrowth: .03,
        lateLevelUltimateGrowth: .04,
        lateLevelPetGrowth: .035,
      },
    }
    const game = createGame(config, growthHero) as any
    game.addWingmen(1)
    const levelOne = game.snapshot()

    game.level = 6
    const levelSix = game.snapshot()

    expect(levelSix.projectileDamage / levelOne.projectileDamage).toBeCloseTo(1.2, 1)
    expect(levelSix.ultimateDamage / levelOne.ultimateDamage).toBeCloseTo(1.25, 1)
    expect(levelSix.petDamageMin / levelOne.petDamageMin).toBeCloseTo(1.15, 1)
    expect(levelSix.attackPower).toBeCloseTo(levelOne.attackPower * 1.2, 1)

    game.level = 20
    const levelTwenty = game.snapshot()

    expect(levelTwenty.projectileDamage / levelOne.projectileDamage).toBeCloseTo(1.91, 1)
    expect(levelTwenty.ultimateDamage / levelOne.ultimateDamage).toBeCloseTo(2.15, 1)
    expect(levelTwenty.petDamageMin / levelOne.petDamageMin).toBeCloseTo(1.745, 1)
  })

  it('uses stage and hero balance metadata for incoming damage and between-stage repair', () => {
    const balancedStage = { ...config.stages[0], damageScale: .75 }
    const growthHero = {
      ...heroFixture,
      baseStats: {
        ...heroFixture.baseStats,
        lateGrowthStart: 15,
        stageClearRepair: .15,
        lateStageClearRepair: .1,
      },
    }
    const game = createGame({ ...config, stages: [balancedStage] }, growthHero) as any
    const enemy = game.makeEnemy(monster({ dmg: 20 }))
    expect(enemy.dmg).toBe(15)

    game.crystalMax = 100
    game.crystalHp = 50
    game.enemyBolts = [{ x: 10 }]
    game.nextXp = 100_000
    game.clearStage()

    expect(game.crystalHp).toBe(65)
    expect(game.enemyBolts).toEqual([])

    game.level = 15
    game.crystalHp = 50
    game.clearStage()

    expect(game.crystalHp).toBe(75)
  })

  it('labels the laser pierce value as its actual lightning-chain transfer count', () => {
    const engineer = gameConfigFixture.heroes.find((hero) => hero.attackKind === 'laser')!
    const game = createGame(config, engineer)

    expect(game.snapshot()).toMatchObject({ pierceCount: 1, pierceKind: '传导' })
  })

  it('raises experience requirements and opens three fixed tracks plus a fourth flexible choice every third level', () => {
    const game = createGame() as any
    expect(game.snapshot().nextXp).toBeGreaterThan(58)
    const firstRequirement = game.snapshot().nextXp
    game.level = 2
    game.xp = game.nextXp
    game.levelUp()
    expect(game.snapshot().nextXp).toBeGreaterThan(firstRequirement)
    expect(game.snapshot().choices.map((choice: { track: string }) => choice.track)).toEqual(['projectile', 'ultimate', 'wingman', 'tempo'])
    expect(game.snapshot().choices[0].desc).toContain('引此式入阵')
    expect(game.snapshot().choices[0].desc).not.toMatch(/锁定|不可更换/)
    expect(game.snapshot().choices[1].desc).toContain('悟此诀入阵')
    expect(game.snapshot().choices[1].desc).not.toMatch(/锁定|不可更换/)
  })

  it('hides spirit-pet stat upgrades until the first pet has been recruited', () => {
    const wingSkills = config.skills.filter((skill) => skill.track === 'wingman')
    const game = createGame({ ...config, skills: wingSkills }) as any
    game.level = 2
    expect(game.rollChoices().map((skill: { id: string }) => skill.id)).toEqual(['wing-recruit'])

    game.addWingmen(1)
    expect(game.rollChoices().map((skill: { id: string }) => skill.id).sort()).toEqual(['wing-damage', 'wing-rate', 'wing-recruit'])
  })

  it('never offers another pet-count increase after the eight-pet cap', () => {
    const game = createGame() as any
    game.addWingmen(8)
    const mixedRecruit: SkillDef = {
      id: 'wing-mixed-cap',
      track: 'wingman',
      name: '群灵砺锋',
      desc: '',
      effects: [{ key: 'addWingman', value: 1 }, { key: 'wingmanDamage', value: 1 }],
    }

    expect(game.wingmen).toHaveLength(8)
    expect(game.canOfferSkill(config.skills.find((skill) => skill.id === 'wing-recruit'), false)).toBe(false)
    expect(game.canOfferSkill(mixedRecruit, false)).toBe(false)
    expect(game.canOfferSkill(config.skills.find((skill) => skill.id === 'wing-damage'), false)).toBe(true)
  })

  it('offers four distinct ordinary upgrades when the live catalog has enough eligible skills', () => {
    const extraSkills: SkillDef[] = [
      { id: 'tempo-two', track: 'tempo', name: '连发', desc: '', effects: [{ key: 'fireRate', value: .06 }] },
      { id: 'crit-one', track: 'crit', name: '锐眼', desc: '', effects: [{ key: 'critChance', value: .05 }] },
      { id: 'boss-one', track: 'boss', name: '猎王', desc: '', effects: [{ key: 'bossDamage', value: .08 }] },
    ]
    const game = createGame({ ...config, skills: [...config.skills, ...extraSkills] }) as any
    game.level = 4
    const choices = game.rollChoices()

    expect(choices).toHaveLength(4)
    expect(new Set(choices.map((choice: SkillDef) => choice.id)).size).toBe(4)
    expect(choices.every((choice: SkillDef) => choice.effects.every((effect) => !['attackForm', 'ultForm'].includes(effect.key)))).toBe(true)
  })

  it('spawns five small bosses together before the final boss', () => {
    const smallBosses = Array.from({ length: 5 }, (_, index) => monster({
      id: `boss-${index + 1}`, name: `小首领${index + 1}`, kind: 'boss', hp: 100, dmg: 20, r: 40,
    }))
    const finalBoss = monster({ id: 'boss-final', name: '大首领', kind: 'boss', hp: 200, dmg: 30, r: 50 })
    const finalStage = {
      id: 10, name: '终局', minionIds: [], bossIds: ['boss-b'], minionCount: 0, spawnEvery: 12,
      hpScale: 2, speedScale: 1, damageScale: .8, final: true,
      bossWaves: [
        { bossIds: ['boss-1', 'boss-2', 'boss-3', 'boss-4', 'boss-5'], label: '五曜同临', hpScale: .58, damageScale: .16, sizeScale: .68 },
        { bossIds: ['boss-final'], label: '终极首领', hpScale: 1.1, damageScale: 1.05, sizeScale: 1.2 },
      ],
    }
    const game = createGame({ ...config, monsters: [...smallBosses, finalBoss], stages: [finalStage] }) as any
    game.startStage(0)
    game.updateStage()

    expect(game.snapshot()).toMatchObject({ stagePhase: '最终战', bossAlive: 5, bossName: '五首领同阵 · 5存活' })
    expect(game.enemies.map((enemy: { id: string }) => enemy.id)).toEqual(['boss-1', 'boss-2', 'boss-3', 'boss-4', 'boss-5'])
    expect(game.enemies[0].maxHp).toBe(136)
    expect(game.enemies[0].r).toBeCloseTo(27.2)
    expect(game.enemies[0].dmg).toBeCloseTo(2.56)

    game.enemies = []
    game.updateStage()
    game.bossWaveTimer = 1
    game.updateStage()
    expect(game.snapshot()).toMatchObject({ bossAlive: 1, bossName: '大首领' })
    expect(game.enemies[0]).toMatchObject({ maxHp: 460, r: 60 })
    expect(game.enemies[0].dmg).toBeCloseTo(25.2)

    game.enemies = []
    game.updateStage()
    expect(game.snapshot().status).toBe('victory')
  })

  it('spawns both configured bosses together from stage seven onward', () => {
    const first = monster({ id: 'boss-a', name: '双王甲', kind: 'boss' })
    const second = monster({ id: 'boss-b', name: '双王乙', kind: 'boss' })
    const stage = {
      id: 7, name: '双王关', minionIds: [], bossIds: ['boss-a', 'boss-b'], minionCount: 0,
      spawnEvery: 16, hpScale: 1, speedScale: 1, damageScale: 1, final: false,
    }
    const game = createGame({ ...config, monsters: [first, second], stages: [stage] }) as any
    game.startStage(0)
    game.updateStage()

    expect(game.snapshot()).toMatchObject({ stagePhase: '首领', bossAlive: 2 })
    expect(game.enemies.map((enemy: { id: string }) => enemy.id)).toEqual(['boss-a', 'boss-b'])
  })

  it('locks projectile and ultimate routes after the first selection and only offers upgrades for that route', () => {
    const projectileGame = createGame() as any
    projectileGame.level = 2
    projectileGame.levelUp()
    const projectile = projectileGame.choices[0]
    const selectedAttackForm = projectile.effects.find((effect: { key: string }) => effect.key === 'attackForm').value
    expect(selectedAttackForm).not.toBe(0)
    projectileGame.selectSkill(projectile.id)
    expect(projectileGame.snapshot()).toMatchObject({ attackFormName: `形态${selectedAttackForm}`, attackFormLevel: 1 })
    projectileGame.level = 5
    projectileGame.levelUp()
    expect(projectileGame.choices[0].effects).toContainEqual({ key: 'attackForm', value: selectedAttackForm })
    expect(projectileGame.choiceView(projectileGame.choices[0]).desc).toContain('招式精进至 Lv.2')
    expect(projectileGame.choiceView(projectileGame.choices[0]).desc).not.toMatch(/锁定|不可更换/)
    projectileGame.selectSkill(projectileGame.choices[0].id)
    expect(projectileGame.snapshot()).toMatchObject({ attackFormName: `形态${selectedAttackForm}`, attackFormLevel: 2 })
    projectileGame.applyEffect('attackForm', selectedAttackForm === 1 ? 3 : 1)
    expect(projectileGame.snapshot().attackFormName).toBe(`形态${selectedAttackForm}`)

    const ultimateGame = createGame() as any
    ultimateGame.level = 2
    ultimateGame.levelUp()
    const ultimate = ultimateGame.choices[1]
    const selectedUltimateForm = ultimate.effects.find((effect: { key: string }) => effect.key === 'ultForm').value
    expect(selectedUltimateForm).not.toBe(0)
    ultimateGame.selectSkill(ultimate.id)
    expect(ultimateGame.snapshot()).toMatchObject({ ultimateFormName: `式${selectedUltimateForm}`, ultimateFormLevel: 1 })
    ultimateGame.level = 5
    ultimateGame.levelUp()
    expect(ultimateGame.choices[1].effects).toContainEqual({ key: 'ultForm', value: selectedUltimateForm })
    ultimateGame.applyEffect('ultForm', selectedUltimateForm === 4 ? 6 : 4)
    expect(ultimateGame.snapshot().ultimateFormName).toBe(`式${selectedUltimateForm}`)
  })

  it('keeps form-changing cards out of ordinary level-up choices', () => {
    const game = createGame() as any
    game.level = 2
    const choices = game.rollChoices()
    expect(choices.every((skill: { effects: Array<{ key: string }> }) => skill.effects.every((effect) => effect.key !== 'attackForm' && effect.key !== 'ultForm'))).toBe(true)
    expect(choices.filter((skill: { track: string }) => skill.track === 'wingman').every((skill: { effects: Array<{ key: string }> }) => skill.effects.some((effect) => effect.key === 'addWingman'))).toBe(true)
  })

  it('keeps inherited bonuses when switching forms and upgrades repeated forms along their own path', () => {
    const game = createGame() as any
    const baseDamage = game.stats.boltDamage
    game.applyEffect('attackForm', 1)
    expect(game.stats.boltDamage).toBeGreaterThan(baseDamage)
    const inheritedDamage = game.stats.boltDamage
    game.applyEffect('attackForm', 3)
    const firstScatterCount = game.stats.multishot
    expect(game.stats.boltDamage).toBe(inheritedDamage)
    game.applyEffect('attackForm', 3)
    expect(game.stats.multishot).toBe(firstScatterCount + 1)
    expect(game.snapshot()).toMatchObject({ attackFormName: '形态3', attackFormLevel: 2 })
  })

  it('shows exact percentages for continuous upgrades while keeping discrete counts', () => {
    const game = createGame() as any
    game.stats.boltDamage = 5
    const continuous: SkillDef = { id: 'damage', track: 'tempo', name: '增伤', desc: '攻击力 +1', effects: [{ key: 'boltDamage', value: 1 }] }
    const discrete: SkillDef = { id: 'pierce', track: 'projectile', name: '穿透', desc: '', effects: [{ key: 'boltPierce', value: 1 }] }
    expect(game.choiceView(continuous).desc).toBe('攻击伤害 +20%')
    expect(game.choiceView(continuous).desc).not.toContain('+1')
    expect(game.choiceView(discrete).desc).toContain('穿透次数 +1')
  })

  it('keeps one shared spirit level when another pet joins the formation', () => {
    const game = createGame() as any
    const recruit = config.skills.find((skill) => skill.id === 'wing-recruit')!
    const strengthen = config.skills.find((skill) => skill.id === 'wing-damage')!

    game.status = 'choosing'; game.choices = [recruit]; game.selectSkill(recruit.id)
    game.status = 'choosing'; game.choices = [strengthen]; game.selectSkill(strengthen.id)
    expect(game.snapshot()).toMatchObject({ wingmen: 1, spiritLevel: 2 })

    game.status = 'choosing'; game.choices = [recruit]
    expect(game.choiceView(recruit).desc).toContain('继承当前 Lv.2')
    game.selectSkill(recruit.id)
    expect(game.snapshot()).toMatchObject({ wingmen: 2, spiritLevel: 2 })

    const sharedUpgrade: SkillDef = { id: 'shared-pet-power', track: 'boss', name: '同心破阵', desc: '', effects: [{ key: 'wingmanDamage', value: 1 }, { key: 'bossDamage', value: .05 }] }
    game.status = 'choosing'; game.choices = [sharedUpgrade]; game.selectSkill(sharedUpgrade.id)
    expect(game.snapshot()).toMatchObject({ wingmen: 2, spiritLevel: 3 })
  })

  it('gives ultimate forms distinct mechanics and improves their profile by form level', () => {
    const game = createGame() as any
    const giant = game.ultimateProfile(2, 1)
    const frost = game.ultimateProfile(4, 1)
    const thunder = game.ultimateProfile(3, 1)
    const phoenix = game.ultimateProfile(5, 1)
    const voidForm = game.ultimateProfile(6, 1)
    const profiles = Array.from({ length: 10 }, (_, form) => game.ultimateProfile(form, 1))
    expect(new Set(profiles.map((profile) => profile.visual)).size).toBe(10)
    expect(giant.pierce).toBeGreaterThan(20)
    expect(giant.homing).toBe(false)
    expect(frost.freeze).toBeGreaterThan(0)
    expect(thunder.chain).toBeGreaterThan(0)
    expect(phoenix.burn).toBeGreaterThan(0)
    expect(voidForm.splash).toBeGreaterThan(0)
    expect(game.ultimateProfile(6, 3).splash).toBeGreaterThan(voidForm.splash)
    expect(game.ultimateProfile(1, 3).count).toBeGreaterThan(game.ultimateProfile(1, 1).count)
  })

  it('aims every fixed-route ultimate along the mouse direction', () => {
    const game = createGame() as any
    const offAimTarget = game.makeEnemy(monster({ id: 'off-aim-target' }), 360, [])
    offAimTarget.x = 980
    offAimTarget.y = 360
    game.enemies = [offAimTarget]
    game.aimX = 170
    game.aimY = 80

    for (const form of [1, 2, 5, 8, 9]) {
      game.stats.ultForm = form
      game.ultTimer = 0
      game.ultimateSwords = []
      game.castUlt()

      expect(game.ultimateSwords.length).toBeGreaterThan(0)
      for (const strike of game.ultimateSwords) {
        expect(strike.homing).toBe(false)
        expect(strike.angle).toBeCloseTo(-Math.PI / 2, 5)
        expect(strike.vy).toBeLessThan(0)
        expect(Math.abs(strike.vx)).toBeLessThan(.001)
      }
    }
  })

  it('reports player-facing type, damage, and level values for all three growth routes', () => {
    const game = createGame() as any
    game.stats.attackForm = 3
    game.attackFormLevels.set(3, 2)
    game.stats.ultForm = 2
    game.ultimateFormLevels.set(2, 3)
    game.addWingmen(2)

    const snap = game.snapshot()
    expect(snap).toMatchObject({
      projectileType: '形态3',
      projectileDamage: 3.6,
      projectileLevel: 2,
      petType: '曜承锋、翠月弦',
      petLevel: 1,
      ultimateType: '式2',
      ultimateLevel: 3,
    })
    expect(snap.petDamageMin).toBeGreaterThan(0)
    expect(snap.petDamageMax).toBeGreaterThanOrEqual(snap.petDamageMin)
    expect(snap.ultimateDamage).toBeGreaterThan(game.stats.ultDamage)
  })

  it('creates distinct runtime behavior for every attack form', () => {
    const game = createGame() as any
    for (let form = 0; form <= 9; form++) {
      game.bolts = []
      game.traces = []
      game.stats.attackForm = form
      game.fireAttack()
      if (form === 8) {
        expect(game.traces).toHaveLength(0)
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

  it('starts the sword arc wide and grows it further after a size upgrade', () => {
    const game = createGame() as any
    game.stats.attackForm = 2
    game.fireAttack()
    expect(game.bolts[0].r).toBe(24)
    game.applyEffect('projectileSize', .5)
    game.bolts = []
    game.fireAttack()
    expect(game.bolts[0].r).toBeCloseTo(36)
  })

  it('turns the swordsman projectile into a slow wide sword arc and starts a swing animation', () => {
    const swordsman = gameConfigFixture.heroes.find((hero) => hero.attackKind === 'sword')!
    const game = createGame(config, swordsman) as any
    game.fireAttack()
    const swordArc = game.bolts[0]
    expect(Math.hypot(swordArc.vx, swordArc.vy)).toBeLessThanOrEqual(8)
    expect(swordArc.r).toBeGreaterThanOrEqual(16)
    expect(swordArc.pierce).toBe(3)
    expect(game.heroAttackFrames).toBeGreaterThan(0)
    expect(game.snapshot().attackFormName).toBe('裂空剑罡')
  })

  it('treats a continuous laser pierce stat as lightning-chain transfers', () => {
    const engineer = gameConfigFixture.heroes.find((hero) => hero.attackKind === 'laser')!
    const game = createGame(config, engineer) as any
    const first = game.makeEnemy(monster({ id: 'first' }), 360, [])
    const chained = game.makeEnemy(monster({ id: 'chained' }), 360, [])
    const untouched = game.makeEnemy(monster({ id: 'untouched' }), 360, [])
    first.x = 300; chained.x = 430; untouched.x = 700
    game.enemies = [first, chained, untouched]
    game.aimX = 1100; game.aimY = 360

    game.fireAttack()

    expect(game.stats.boltPierce).toBe(1)
    expect(first.hp).toBeLessThan(first.maxHp)
    expect(chained.hp).toBeLessThan(chained.maxHp)
    expect(untouched.hp).toBe(untouched.maxHp)
    expect(game.bolts).toHaveLength(0)
  })

  it('stops the continuous laser at the first monster and leaves hostile shots behind it intact', () => {
    const engineer = gameConfigFixture.heroes.find((hero) => hero.attackKind === 'laser')!
    const game = createGame(config, engineer) as any
    const blocker = game.makeEnemy(monster({ id: 'blocker' }), 360, [])
    blocker.x = 300
    game.enemies = [blocker]
    game.aimX = 1100
    game.aimY = 360
    game.enemyBolts = [
      { x: 250, y: 360, vx: 0, vy: 0, r: 5, dmg: 2, age: 0, color: 'rgb(200,40,40)', ownerUid: 1 },
      { x: 450, y: 360, vx: 0, vy: 0, r: 5, dmg: 2, age: 0, color: 'rgb(200,40,40)', ownerUid: 2 },
    ]

    const lineTo = vi.fn()
    game.ctx = {
      save: vi.fn(), restore: vi.fn(), beginPath: vi.fn(), moveTo: vi.fn(), lineTo, stroke: vi.fn(),
      lineCap: 'butt', globalAlpha: 1, strokeStyle: '', lineWidth: 1,
    }
    game.firing = true
    game.drawContinuousLaser()
    game.fireAttack()

    const renderedEndX = lineTo.mock.calls[0][0]
    expect(renderedEndX).toBeLessThan(blocker.x)
    expect(renderedEndX).toBeGreaterThan(250)
    expect(game.enemyBolts.map((bolt: { ownerUid: number }) => bolt.ownerUid)).toEqual([2])
  })

  it('treats the entire fast laser sweep as a guard surface between rendered frames', () => {
    const sweep = {
      origin: { x: 170, y: 360 },
      previousEnd: { x: 1000, y: 120 },
      currentEnd: { x: 1000, y: 600 },
      width: 8,
    }

    expect(sweptLaserIntersectsProjectile(
      { x: 610, y: 356 },
      { x: 630, y: 364 },
      5,
      sweep,
    )).toBe(true)
    expect(sweptLaserIntersectsProjectile(
      { x: 700, y: 680 },
      { x: 720, y: 690 },
      5,
      sweep,
    )).toBe(false)
  })

  it('erases a hostile shot caught between the previous and current laser aim', () => {
    const engineer = gameConfigFixture.heroes.find((hero) => hero.attackKind === 'laser')!
    const game = createGame(config, engineer) as any
    game.firing = true
    game.previousLaserGuardEnd = { x: 1000, y: 120 }
    game.aimX = 1000
    game.aimY = 600
    game.enemyBolts = [
      { x: 620, y: 360, vx: 3, vy: 0, r: 5, dmg: 3, age: 0, color: 'rgb(200,40,40)', ownerUid: 7 },
    ]

    game.updateEnemyBolts()

    expect(game.enemyBolts).toHaveLength(0)
  })

  it('uses attack speed to shorten continuous-laser damage intervals', () => {
    const engineer = gameConfigFixture.heroes.find((hero) => hero.attackKind === 'laser')!
    const normal = createGame(config, engineer) as any
    const faster = createGame(config, engineer) as any
    const normalTick = vi.spyOn(normal, 'fireLaser')
    const fasterTick = vi.spyOn(faster, 'fireLaser')
    normal.firing = true; faster.firing = true
    faster.applyEffect('fireRate', .5)

    for (let frame = 0; frame < 7; frame++) {
      normal.update()
      faster.update()
    }

    expect(normal.fireCd()).toBe(11)
    expect(faster.fireCd()).toBe(6)
    expect(normalTick).toHaveBeenCalledTimes(1)
    expect(fasterTick).toHaveBeenCalledTimes(2)
  })

  it('keeps sword qi moving forward and removes it after it leaves the battlefield', () => {
    const game = createGame() as any
    game.bolts = [{ x: 1190, y: 360, vx: 7.2, vy: 0, baseVx: 7.2, baseVy: 0, r: 24, dmg: 10, pierce: 1, chain: 0, splash: 0, knockback: 0, kind: 'skill', form: 2, age: 31, phase: 0, hitIds: new Set() }]
    game.updateBolts()
    expect(game.bolts[0]).toMatchObject({ x: 1197.2, vx: 7.2 })

    game.bolts[0].x = 1338
    game.updateBolts()
    expect(game.bolts).toHaveLength(0)
  })

  it('lets sword qi cut through reflection affixes instead of becoming an enemy projectile', () => {
    const game = createGame() as any
    const enemy = game.makeEnemy(monster(), 360, [])
    enemy.x = 300
    enemy.speed = 0
    enemy.deflectChance = 1
    game.enemies = [enemy]
    game.bolts = [{ x: 293, y: 360, vx: 7.2, vy: 0, baseVx: 7.2, baseVy: 0, r: 24, dmg: 10, pierce: 1, chain: 0, splash: 0, knockback: 0, kind: 'skill', form: 2, age: 1, phase: 0, hitIds: new Set() }]
    game.updateBolts()
    expect(enemy.hp).toBeLessThan(enemy.maxHp)
    expect(game.enemyBolts).toHaveLength(0)
  })

  it('keeps recruited companions named, humanoid, elemental, and in formation beside the hero', () => {
    const game = createGame() as any
    game.addWingmen(2)
    const before = game.wingmen.map((wing: any, index: number) => game.wingPos(wing, index))
    game.updateWingmen()
    const after = game.wingmen.map((wing: any, index: number) => game.wingPos(wing, index))
    expect(game.snapshot().partnerNames).toEqual(['曜承锋', '翠月弦'])
    expect(game.snapshot().partnerElements).toEqual(['metal', 'wood'])
    expect(game.wingmen.map((wing: any) => wing.partner.role)).toEqual(['战士', '射手'])
    expect(companionArchetype(game.wingmen[1].partner)).toBe('ranger')
    expect(companionElement(game.wingmen[1].partner)).toBe('wood')
    expect(companionElementLabel('wood')).toBe('木')
    expect(after).toEqual(before)
    expect(after.every((point: { x: number; y: number }) => Math.abs(point.x - 170) <= 118 && Math.abs(point.y - 360) <= 92)).toBe(true)
  })

  it('gives all five elemental companions distinct attacks and automatic projectile counters', () => {
    const game = createGame() as any
    const profiles = ['metal', 'wood', 'water', 'fire', 'earth'].map((element) => game.companionAttackProfile(element))
    expect(new Set(profiles.map((profile: { form: number }) => profile.form)).size).toBe(5)
    expect(new Set(profiles.map((profile: { speed: number }) => profile.speed)).size).toBe(5)

    game.addWingmen(1)
    const wing = game.wingmen[0]
    wing.guardCd = 0
    const position = game.wingPos(wing, 0)
    game.enemyBolts = [{ x: position.x + 40, y: position.y, vx: -2, vy: 0, r: 5, dmg: 4, age: 0, color: 'red', ownerUid: 1 }]
    game.updateWingmen()
    expect(game.enemyBolts).toHaveLength(0)
    expect(wing.guardCd).toBeGreaterThan(0)
  })

  it('offers dozens of composable elite affixes including the requested archetypes', () => {
    expect(ELITE_AFFIX_POOL.length).toBeGreaterThanOrEqual(30)
    expect(ELITE_AFFIX_POOL.map((affix) => affix.label)).toEqual(expect.arrayContaining(['霸体', '疾行', '厚血', '分身', '缩小化', '巨大化']))

    const game = createGame() as any
    const elite = game.makeEnemy(monster(), 300, ['unshakable', 'swift', 'vital', 'mirror', 'tiny'])
    expect(elite.elite).toBe(true)
    expect(elite.resilience).toBeGreaterThanOrEqual(.8)
    expect(elite.speed).toBeGreaterThan(1)
    expect(elite.maxHp).toBeGreaterThan(200)
    expect(elite.splits).toBe(2)
    expect(elite.scaleMul).toBeLessThan(1)
  })

  it('gives every boss 90 percent control resilience and enters red rage below 30 percent health', () => {
    const game = createGame() as any
    const boss = game.makeEnemy(monster({ id: 'crimson_overlord', name: '赤甲王', kind: 'boss', hp: 300, r: 34 }), 360)
    expect(boss.resilience).toBe(.9)
    game.stats.slowChance = 1
    game.stats.stunChance = 1
    vi.spyOn(Math, 'random').mockReturnValue(.99)
    game.damageEnemy(boss, 1, 'rgb(1,2,3)')
    expect(boss.slow).toBeLessThanOrEqual(9)
    expect(boss.stun).toBeLessThanOrEqual(4)

    boss.hp = boss.maxHp * .29
    boss.x = 900
    game.enemies = [boss]
    game.updateEnemy(boss)
    expect(game.snapshot()).toMatchObject({ bossRaging: true, bossName: '赤甲王' })
    vi.restoreAllMocks()
  })

  it('renders the first-stage boss as a creature instead of a human warlord', () => {
    expect(isCreatureVisualForm('moon_beast')).toBe(true)
    expect(isCreatureVisualForm('crimson_warlord')).toBe(false)
  })

  it('recognizes every replacement for an ordinary human enemy as a demon form', () => {
    expect([
      'frost_demon_queen', 'venom_archdemon', 'iron_ogre', 'bone_lancer_demon', 'mirror_demon',
      'moonshade_demon', 'scarlet_demon', 'sunfire_demon', 'war_drum_ogre',
    ].every(isDemonVisualForm)).toBe(true)
    expect(isDemonVisualForm('armored_guard')).toBe(false)
  })

  it('never falls back to a human silhouette for a minion, including unknown data-driven forms', () => {
    expect(enemyVisualCategory('gnoll_guard', 'minion')).toBe('demon')
    expect(enemyVisualCategory('armored_guard', 'minion')).toBe('demon')
    expect(enemyVisualCategory('new_future_form', 'minion')).toBe('demon')
    expect(enemyVisualCategory('crimson_warlord', 'boss')).toBe('humanoid')
  })

  it('turns the stationary fourth boss into a dense fan and periodic radial barrage', () => {
    const game = createGame() as any
    const boss = game.makeEnemy(monster({
      id: 'venom_oracle', name: '百目毒魔', kind: 'boss', visualForm: 'venom_archdemon',
      hp: 900, r: 42, projectileCount: 3, stationaryProjectileCount: 9, rageProjectileCount: 13,
      rangedAnchorX: 640, shootCadence: 36, rageShootCadence: 24, radialBurstEvery: 3,
    }), 360, [])
    boss.x = 640
    boss.shootCd = 1

    game.updateEnemy(boss)
    expect(boss.x).toBe(640)
    expect(boss.shootCd).toBe(36)
    expect(game.enemyBolts).toHaveLength(9)

    game.enemyBolts = []
    boss.raging = true
    boss.shootCd = 1
    game.updateEnemy(boss)
    expect(boss.shootCd).toBe(24)
    expect(game.enemyBolts).toHaveLength(13)

    game.enemyBolts = []
    boss.raging = false
    boss.volleyIndex = 2
    boss.shootCd = 1
    game.updateEnemy(boss)
    expect(game.enemyBolts.length).toBeGreaterThan(20)
  })

  it('assigns teleporting, irregular and ranged movement to different monster families', () => {
    const game = createGame() as any
    expect(game.makeEnemy(monster({ id: 'shadow_runner' }), undefined, []).behavior).toBe('teleport')
    expect(game.makeEnemy(monster({ id: 'venom_crawler' }), undefined, []).behavior).toBe('erratic')
    expect(game.makeEnemy(monster({ id: 'storm_scout' }), undefined, []).behavior).toBe('ranged')
  })

  it('maps the generated monster atlas to distinct battlefield silhouettes', () => {
    expect(enemySpriteFrameIndex('iron_guard', 'armored_guard', 'minion')).toBe(1)
    expect(enemySpriteFrameIndex('storm_scout', 'sun_archer', 'minion')).toBe(2)
    expect(enemySpriteFrameIndex('moon_assassin', 'moonshade_demon', 'minion')).toBe(3)
    expect(enemySpriteFrameIndex('crystal_spider', 'crystal_spider', 'minion')).toBe(4)
    const bossFrames = [
      enemySpriteFrameIndex('crimson_overlord', 'moon_beast', 'boss'),
      enemySpriteFrameIndex('frost_queen', 'frost_demon_queen', 'boss'),
      enemySpriteFrameIndex('storm_warlord', 'storm_titan', 'boss'),
      enemySpriteFrameIndex('venom_oracle', 'venom_archdemon', 'boss'),
      enemySpriteFrameIndex('astral_dragon', 'astral_dragon', 'boss'),
      enemySpriteFrameIndex('moon_tyrant', 'moon_tyrant_dragon', 'boss'),
    ]
    expect(bossFrames).toEqual([0, 3, 1, 2, 4, 5])
    expect(new Set(bossFrames).size).toBe(6)
    expect(enemySpriteFrameIndex('gnoll_raider', 'unknown_demon', 'minion')).toBe(0)
  })

  it('lets hostile and hero projectiles cancel each other', () => {
    const game = createGame() as any
    game.bolts = [{ x: 500, y: 300, vx: 0, vy: 0, baseVx: 0, baseVy: 0, r: 8, dmg: 10, pierce: 0, chain: 0, splash: 0, knockback: 0, kind: 'skill', form: 0, age: 0, phase: 0, hitIds: new Set() }]
    game.enemyBolts = [{ x: 500, y: 300, vx: 0, vy: 0, r: 7, dmg: 5, age: 0, color: 'rgb(200,40,40)', ownerUid: 7 }]
    game.updateEnemyBolts()
    expect(game.bolts).toHaveLength(0)
    expect(game.enemyBolts).toHaveLength(0)
  })

  it('spends a boss wave pierce layer for each ordinary hero projectile it cancels', () => {
    const game = createGame() as any
    const heroBolt = () => ({ x: 500, y: 300, vx: 0, vy: 0, baseVx: 0, baseVy: 0, r: 8, dmg: 10, pierce: 0, chain: 0, splash: 0, knockback: 0, kind: 'skill', form: 0, age: 0, phase: 0, hitIds: new Set() })
    game.enemyBolts = [{
      x: 500, y: 300, vx: 0, vy: 0, r: 12, dmg: 5, age: 0,
      color: 'rgb(200,40,40)', ownerUid: 7, form: 'magic_wave', pierce: 2,
    }]

    game.bolts = [heroBolt()]
    game.updateEnemyBolts()
    expect(game.bolts).toHaveLength(0)
    expect(game.enemyBolts[0].pierce).toBe(1)

    game.bolts = [heroBolt()]
    game.updateEnemyBolts()
    expect(game.enemyBolts[0].pierce).toBe(0)

    game.bolts = [heroBolt()]
    game.updateEnemyBolts()
    expect(game.enemyBolts).toHaveLength(0)
  })

  it('lets every active ultimate form erase hostile projectiles without consuming its strike', () => {
    const game = createGame() as any
    for (let form = 0; form < 10; form++) {
      game.stats.ultForm = form
      game.ultTimer = 0
      game.ultimateSwords = []
      game.castUltimate()
      const strike = game.ultimateSwords[0]
      strike.x = 500
      strike.y = 300
      strike.vx = 0
      strike.vy = 0
      strike.age = strike.delay + 1
      const strikeCount = game.ultimateSwords.length
      game.enemyBolts = [{ x: 500, y: 300, vx: 0, vy: 0, r: 7, dmg: 5, age: 0, color: 'rgb(200,40,40)', ownerUid: form }]

      game.updateEnemyBolts()

      expect(game.enemyBolts, `ultimate form ${form}`).toHaveLength(0)
      expect(game.ultimateSwords, `ultimate form ${form}`).toHaveLength(strikeCount)
    }
  })

  it('retires a piercing void strike after its only boss target has already been hit', () => {
    const game = createGame() as any
    const boss = game.makeEnemy(monster({ id: 'solo-boss', kind: 'boss', hp: 10_000, r: 28 }), 300)
    boss.x = 500
    boss.y = 300
    game.enemies = [boss]
    game.stats.ultForm = 6
    game.aimX = boss.x
    game.aimY = boss.y
    game.castUltimate()
    const strike = game.ultimateSwords[0]
    game.ultimateSwords = [strike]
    strike.x = boss.x
    strike.y = boss.y
    strike.vx = 0
    strike.vy = 0
    strike.delay = 0
    strike.age = 1

    game.updateUltimateSwords()

    expect(strike.hitIds.has(boss.uid)).toBe(true)
    expect(game.ultimateSwords).toHaveLength(0)
  })

  it('retires homing strikes when their designated boss dies before contact', () => {
    const game = createGame() as any
    const boss = game.makeEnemy(monster({ id: 'fallen-boss', kind: 'boss', hp: 10_000, r: 28 }), 300)
    game.enemies = [boss]
    game.stats.ultForm = 6
    game.castUltimate()
    expect(game.ultimateSwords.every((strike: { targetUid: number }) => strike.targetUid === boss.uid)).toBe(true)
    boss.hp = 0
    for (const strike of game.ultimateSwords) strike.delay = 0

    game.updateUltimateSwords()

    expect(game.ultimateSwords).toHaveLength(0)
  })

  it('expires every ultimate form within its bounded active lifetime', () => {
    const game = createGame() as any
    game.enemies = []
    for (let form = 0; form < 10; form++) {
      game.stats.ultForm = form
      game.ultTimer = 0
      game.ultimateSwords = []
      game.castUltimate()
      expect(game.ultimateSwords.length, `ultimate form ${form} spawned`).toBeGreaterThan(0)
      for (let frame = 0; frame < 180; frame++) game.updateUltimateSwords()
      expect(game.ultimateSwords, `ultimate form ${form} expired`).toHaveLength(0)
    }
  })

  it('clears combat projectiles when a stage or run ends', () => {
    const game = createGame() as any
    game.bolts = [{ x: 500, y: 300 }]
    game.enemyBolts = [{ x: 500, y: 300 }]
    game.ultimateSwords = [{ x: 500, y: 300 }]

    game.clearStage()

    expect(game.bolts).toHaveLength(0)
    expect(game.enemyBolts).toHaveLength(0)
    expect(game.ultimateSwords).toHaveLength(0)
  })

  it('does not restore a previously processed hostile projectile after a lethal hit', () => {
    const game = createGame() as any
    game.crystalHp = 1
    game.bolts = [{ x: 500, y: 300 }]
    game.ultimateSwords = [{ x: 500, y: 300 }]
    game.enemyBolts = [
      { x: 500, y: 300, vx: 0, vy: 0, r: 4, dmg: 1, age: 0, color: 'rgb(200,40,40)', ownerUid: 1 },
      { x: 76, y: 360, vx: 0, vy: 0, r: 7, dmg: 10, age: 0, color: 'rgb(200,40,40)', ownerUid: 2 },
    ]

    game.updateEnemyBolts()

    expect(game.status).toBe('gameover')
    expect(game.bolts).toHaveLength(0)
    expect(game.enemyBolts).toHaveLength(0)
    expect(game.ultimateSwords).toHaveLength(0)
  })

  it('spends sword-qi pierce on hostile projectiles before consuming the sword qi', () => {
    const game = createGame() as any
    game.bolts = [{ x: 500, y: 300, vx: 0, vy: 0, baseVx: 0, baseVy: 0, r: 24, dmg: 10, pierce: 3, chain: 0, splash: 0, knockback: 0, kind: 'skill', form: 2, age: 0, phase: 0, hitIds: new Set() }]
    game.enemyBolts = Array.from({ length: 3 }, (_, ownerUid) => ({ x: 500, y: 300, vx: 0, vy: 0, r: 7, dmg: 5, age: 0, color: 'rgb(200,40,40)', ownerUid }))

    game.updateEnemyBolts()
    expect(game.enemyBolts).toHaveLength(0)
    expect(game.bolts).toHaveLength(1)
    expect(game.bolts[0].pierce).toBe(0)

    game.enemyBolts = [{ x: 500, y: 300, vx: 0, vy: 0, r: 7, dmg: 5, age: 0, color: 'rgb(200,40,40)', ownerUid: 4 }]
    game.updateEnemyBolts()
    expect(game.enemyBolts).toHaveLength(0)
    expect(game.bolts).toHaveLength(0)
  })

  it('resolves deaths once after updating a projectile batch', () => {
    const game = createGame() as any
    game.bolts = Array.from({ length: 80 }, (_, index) => ({ x: 260 + index, y: 120, vx: 0, vy: 0, baseVx: 0, baseVy: 0, r: 4, dmg: 2, pierce: 0, chain: 0, splash: 0, knockback: 0, kind: 'skill', form: 0, age: 0, phase: 0, hitIds: new Set() }))
    const resolveDeaths = vi.spyOn(game, 'resolveDeaths')
    game.updateBolts()
    expect(resolveDeaths).toHaveBeenCalledTimes(1)
  })

  it('checks projectile collisions against nearby spatial candidates', () => {
    const game = createGame() as any
    const enemies = Array.from({ length: 70 }, (_, index) => {
      const enemy = game.makeEnemy(monster(), 40 + index * 9, [])
      enemy.x = 900 + index
      return enemy
    })
    let enemyIterations = 0
    Object.defineProperty(enemies, Symbol.iterator, { value: function* () { for (let index = 0; index < this.length; index++) { enemyIterations++; yield this[index] } } })
    game.enemies = enemies
    vi.spyOn(game, 'resolveDeaths').mockImplementation(() => {})
    game.bolts = Array.from({ length: 120 }, (_, index) => ({ x: 180 + index % 8, y: 120 + index % 24, vx: 0, vy: 0, baseVx: 0, baseVy: 0, r: 4, dmg: 2, pierce: 0, chain: 0, splash: 0, knockback: 0, kind: 'skill', form: 0, age: 0, phase: 0, hitIds: new Set() }))
    game.updateBolts()
    expect(enemyIterations).toBeLessThan(enemies.length * 5)
  })

  it('indexes hero projectiles before resolving hostile projectile counters', () => {
    const game = createGame() as any
    const bolts = Array.from({ length: 160 }, (_, index) => ({ x: 180 + index % 12, y: 90 + index % 40, vx: 0, vy: 0, baseVx: 0, baseVy: 0, r: 4, dmg: 2, pierce: 0, chain: 0, splash: 0, knockback: 0, kind: 'skill', form: 0, age: 0, phase: 0, hitIds: new Set() }))
    const arrayFind = bolts.find.bind(bolts)
    let findCalls = 0
    Object.defineProperty(bolts, 'find', { value: (...args: Parameters<typeof bolts.find>) => { findCalls++; return arrayFind(...args) } })
    game.bolts = bolts
    game.enemyBolts = Array.from({ length: 100 }, (_, index) => ({ x: 1080, y: 80 + index % 50, vx: 0, vy: 0, r: 5, dmg: 3, age: 0, color: 'rgb(200,40,40)', ownerUid: index }))
    game.updateEnemyBolts()
    expect(findCalls).toBe(0)
  })

  it('uses a clean mountain silhouette fallback without reviving the legacy grid', () => {
    const game = createGame() as any
    const gradient = { addColorStop: vi.fn() }
    const ctx = {
      createLinearGradient: vi.fn(() => gradient), fillRect: vi.fn(), beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), closePath: vi.fn(), fill: vi.fn(), stroke: vi.fn(),
      fillStyle: '', strokeStyle: '', lineWidth: 1,
    }
    game.ctx = ctx
    game.battlefieldImage = null
    game.drawArena()
    game.drawArena()
    expect(ctx.createLinearGradient).not.toHaveBeenCalled()
    expect(ctx.fill).toHaveBeenCalledTimes(2)
    expect(ctx.stroke).not.toHaveBeenCalled()
  })

  it('renders the clean generated battlefield without a procedural rain overlay', () => {
    const game = createGame() as any
    const background = { complete: true, naturalWidth: 1672 }
    const ctx = {
      drawImage: vi.fn(), fillRect: vi.fn(), beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(),
      fillStyle: '', strokeStyle: '', lineWidth: 1,
    }
    game.ctx = ctx
    game.battlefieldImage = background
    game.drawArena()
    expect(ctx.drawImage).toHaveBeenCalledWith(background, 0, 0, 1280, 720)
    expect(ctx.stroke).not.toHaveBeenCalled()
    expect(ctx.fillRect).toHaveBeenCalledTimes(2)
  })

  it('keeps the staged sword formation within its simulation budget and the rebalanced damage budget', () => {
    const game = createGame() as any
    game.stats.ultForm = 1
    game.stats.ultRadius = 500
    game.ultimateFormLevels.set(1, 6)
    const profile = game.ultimateProfile(1, 6)
    const plannedDamage = profile.count * Math.max(3, game.stats.ultDamage * .19 * profile.damageMul)
    game.castUltimate()
    expect(game.ultimateSwords.length).toBeLessThanOrEqual(28)
    expect(game.ultimateSwords.reduce((sum: number, sword: { dmg: number }) => sum + sword.dmg, 0)).toBeCloseTo(plannedDamage, 5)
    expect(game.ultimateSwords.some((sword: { delay: number }) => sword.delay > 0)).toBe(true)
  })

  it('never lets an ultimate build collapse below a 4.6-second cooldown', () => {
    const game = createGame() as any
    game.stats.ultCdMul = .1
    expect(game.ultCd()).toBe(278)
  })

  it('reserves double-spawn pressure for the final six-boss gauntlet', () => {
    const game = createGame() as any
    game.stage = { ...game.stage, id: 5, final: false }
    expect(game.stageSpawnBurst()).toBe(1)
    game.stage = { ...game.stage, id: 6 }
    expect(game.stageSpawnBurst()).toBe(1)
    game.stage = { ...game.stage, id: 7 }
    expect(game.stageSpawnBurst()).toBe(1)
    game.stage = { ...game.stage, id: 10, final: true }
    expect(game.stageSpawnBurst()).toBe(2)
  })

  it('adds sustained base damage whenever the chosen projectile route advances', () => {
    const game = createGame() as any
    const initialDamage = game.stats.boltDamage
    game.grantAttackUpgrade(6, 2)
    expect(game.stats.boltDamage).toBeCloseTo(initialDamage + .8)
    expect(game.attackUpgradeText(6, 3)).toContain('攻击伤害')
  })

  it('does not let the per-projectile floor bypass dual-boss damage scaling', () => {
    const game = createGame() as any
    const first = game.makeEnemy(monster({ id: 'boss-a', kind: 'boss', dmg: .1 }), 180)
    const second = game.makeEnemy(monster({ id: 'boss-b', kind: 'boss', dmg: .1 }), 540)
    first.projectileCount = 1
    first.stationaryProjectileCount = 1
    game.enemies = [first, second]
    game.fireEnemyVolley(first, true)
    expect(game.enemyBolts[0].dmg).toBe(.75)
    game.enemies = [first]
    game.enemyBolts = []
    game.fireEnemyVolley(first, true)
    expect(game.enemyBolts[0].dmg).toBe(2)
  })

  it('uses indexed ultimate targets instead of scanning every enemy for every sword', () => {
    const game = createGame() as any
    const enemies = Array.from({ length: 36 }, (_, index) => {
      const enemy = game.makeEnemy(monster(), 60 + index * 16)
      enemy.x = 760 + index * 4
      return enemy
    })
    const arrayFind = enemies.find.bind(enemies)
    let findCalls = 0
    Object.defineProperty(enemies, 'find', { value: (...args: Parameters<typeof enemies.find>) => { findCalls++; return arrayFind(...args) } })
    game.enemies = enemies
    game.castUltimate()
    for (const sword of game.ultimateSwords) sword.delay = 0
    game.updateUltimateSwords()
    expect(findCalls).toBe(0)
  })

  it('batches mass-kill state updates and caps transient particles', () => {
    const game = createGame() as any
    game.nextXp = 100_000
    game.enemies = Array.from({ length: 24 }, (_, index) => {
      const enemy = game.makeEnemy(monster(), 80 + index * 20)
      enemy.hp = 0
      return enemy
    })
    game.cb.onState.mockClear()
    game.resolveDeaths()
    expect(game.cb.onState).toHaveBeenCalledTimes(1)

    for (let index = 0; index < 30; index++) game.burst(500, 360, 'rgb(230,180,90)', 36)
    expect(game.particles.length).toBeLessThanOrEqual(360)
  })
})

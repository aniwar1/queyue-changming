import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import GameCanvasAdvanced from './GameCanvasAdvanced'
import { QueyueGame } from '../game/engineRuntime'
import { gameConfigFixture, heroFixture } from '../test/gameConfigFixture'

const MockQueyueGame = vi.mocked(QueyueGame)

const snapshot = {
  status: 'playing',
  score: 0,
  stage: 1,
  stageName: '外线遭遇',
  stagePhase: '整备',
  crystalHp: 140,
  crystalMax: 140,
  kills: 0,
  seconds: 0,
  level: 1,
  xp: 0,
  nextXp: 80,
  ultFrac: 1,
  choices: [],
  wingmen: 0,
  spiritLevel: 0,
  partnerNames: [],
  partnerElements: [],
  barrierHp: 0,
  barrierMax: 0,
  bossAlive: 0,
  bossRaging: false,
  bossId: '',
  bossName: '',
  bossGlyph: '',
  bossAccent: '',
  bossFormName: '',
  bossHpFrac: 0,
  eliteAlive: 0,
  projectileType: '却月弧光',
  projectileDamage: 12.5,
  projectileLevel: 2,
  petType: '曜·焰牙',
  petDamageMin: 7.2,
  petDamageMax: 9.6,
  petLevel: 3,
  ultimateType: '天陨星火',
  ultimateDamage: 486,
  ultimateLevel: 4,
  attackPower: 18.5,
  attacksPerSecond: 3.75,
  pierceCount: 5,
  pierceKind: '穿透',
  critChancePercent: 22.5,
  critDamagePercent: 210,
}

const start = vi.fn()
const destroy = vi.fn()
const togglePause = vi.fn()
const pause = vi.fn()
const resume = vi.fn()

vi.mock('../game/engineRuntime', () => ({
  QueyueGame: vi.fn().mockImplementation((_canvas, callbacks) => ({
    snapshot: () => snapshot,
    start: () => {
      start()
      callbacks.onState(snapshot)
      callbacks.onReady?.(snapshot as any)
    },
    destroy,
    togglePause: () => {
      togglePause()
      snapshot.status = snapshot.status === 'paused' ? 'playing' : 'paused'
      callbacks.onState({ ...snapshot })
    },
    pause: () => {
      pause()
      snapshot.status = 'paused'
      callbacks.onState({ ...snapshot })
    },
    resume: () => {
      resume()
      snapshot.status = 'playing'
      callbacks.onState({ ...snapshot })
    },
    restart: vi.fn(),
    castUltimate: vi.fn(),
    selectSkill: vi.fn(),
  })),
}))

describe('GameCanvasAdvanced boot flow', () => {
  const props = { config: gameConfigFixture, hero: heroFixture, audio: null }
  beforeEach(() => {
    window.localStorage.clear()
    start.mockClear()
    destroy.mockClear()
    togglePause.mockClear()
    pause.mockClear()
    resume.mockClear()
    MockQueyueGame.mockClear()
    Object.assign(snapshot, { level: 1, status: 'playing', choices: [], wingmen: 0, spiritLevel: 0, partnerNames: [], partnerElements: [], bossAlive: 0, bossRaging: false, bossId: '', bossName: '', bossGlyph: '', bossAccent: '', bossFormName: '', bossHpFrac: 0, eliteAlive: 0 })
  })

  it('confirms that the battlefield is ready after the engine starts', async () => {
    render(<GameCanvasAdvanced {...props} />)

    expect(await screen.findByText('王荣荣 已出阵')).toBeInTheDocument()
    expect(start).toHaveBeenCalledOnce()
  })

  it('collapses and restores the complete combat HUD without hiding immersion controls', async () => {
    render(<GameCanvasAdvanced {...props} />)

    expect(await screen.findByText('王荣荣 已出阵')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '收起顶部面板' }))

    expect(screen.queryByText('王荣荣 已出阵')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '展开顶部面板' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '进入全屏' })).toBeInTheDocument()
    expect(window.localStorage.getItem('queyue-hud-collapsed')).toBe('true')

    fireEvent.click(screen.getByRole('button', { name: '展开顶部面板' }))
    expect(screen.getByText('王荣荣 已出阵')).toBeInTheDocument()
  })

  it('keeps every legacy HUD placeholder behind the battlefield curtain until the first real frame is ready', () => {
    MockQueyueGame.mockImplementationOnce((_canvas, callbacks) => ({
      snapshot: () => snapshot,
      start,
      destroy,
      togglePause,
      pause,
      resume,
      restart: vi.fn(),
      castUltimate: vi.fn(),
      selectSkill: vi.fn(),
      reveal: () => callbacks.onReady?.(snapshot as any),
    }) as any)

    render(<GameCanvasAdvanced {...props} />)

    expect(screen.getByTestId('battlefield-curtain')).toHaveTextContent('山河入阵，月火将明')
    expect(screen.queryByText(/弹道 · 初式/)).not.toBeInTheDocument()
    expect(screen.queryByText(/大招 · 归宗/)).not.toBeInTheDocument()
    expect(screen.queryByText('契约未启')).not.toBeInTheDocument()
  })

  it('replaces the pause shortcut with a complete character sheet and keeps pause inside it', async () => {
    render(<GameCanvasAdvanced {...props} />)

    expect(screen.queryByRole('button', { name: '暂停战斗' })).not.toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button', { name: '人物属性' }))
    const sheet = screen.getByRole('complementary', { name: '人物属性面板' })
    expect(sheet).toHaveTextContent('实时战斗属性')
    expect(sheet).toHaveTextContent('攻击力')
    expect(sheet).toHaveTextContent('18.5')
    expect(sheet).toHaveTextContent('攻击速度')
    expect(sheet).toHaveTextContent('3.75')
    expect(sheet).toHaveTextContent('穿透')
    expect(sheet).toHaveTextContent('5')
    expect(sheet).toHaveTextContent('暴击率')
    expect(sheet).toHaveTextContent('22.5%')
    expect(sheet).toHaveTextContent('暴击伤害')
    expect(sheet).toHaveTextContent('210%')
    expect(sheet).toHaveTextContent('成长路线')
    expect(sheet).toHaveTextContent('却月弧光')
    expect(sheet).toHaveTextContent('12.5')
    expect(sheet).toHaveTextContent('Lv.2')
    expect(sheet).toHaveTextContent('曜·焰牙')
    expect(sheet).toHaveTextContent('7.2–9.6')
    expect(sheet).toHaveTextContent('Lv.3')
    expect(sheet).toHaveTextContent('天陨星火')
    expect(sheet).toHaveTextContent('486')
    expect(sheet).toHaveTextContent('Lv.4')

    fireEvent.click(screen.getByRole('button', { name: '暂停战斗' }))
    expect(pause).toHaveBeenCalledOnce()
    expect(screen.queryByRole('complementary', { name: '人物属性面板' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '天幕仍在身后' })).toBeInTheDocument()
    expect(screen.getByText(/时间、魔潮与所有弹道都已停住/)).toBeInTheDocument()
    expect(screen.getByText(/继续守住阵眼/)).toBeInTheDocument()
    expect(screen.queryByText(/却月闸|水门/)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '继续守城' }))
    expect(resume).toHaveBeenCalledOnce()
    expect(screen.queryByRole('heading', { name: '天幕仍在身后' })).not.toBeInTheDocument()
  })

  it('shows a recoverable error when the engine cannot start', async () => {
    MockQueyueGame.mockImplementationOnce(() => {
      throw new Error('Canvas context unavailable')
    })

    render(<GameCanvasAdvanced {...props} />)

    expect(await screen.findByText('阵图未能铺开')).toBeInTheDocument()
    expect(screen.getByText('Canvas context unavailable')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '重新结阵' }))
    expect(await screen.findByText('王荣荣 已出阵')).toBeInTheDocument()
    expect(MockQueyueGame).toHaveBeenCalledTimes(2)
  })

  it('renders a readable track label when an upgrade choice appears', async () => {
    Object.assign(snapshot, {
      status: 'choosing',
      choices: [{
        id: 'wingman-one',
        name: '苍穹僚机',
        desc: '召唤一架自动索敌的僚机',
        track: 'wingman',
      }],
    })

    render(<GameCanvasAdvanced {...props} />)
    expect(await screen.findByText('灵宠')).toBeInTheDocument()
  })

  it('explains that milestone choices can strengthen the equipped forms', async () => {
    Object.assign(snapshot, {
      level: 3,
      status: 'choosing',
      choices: [{ id: 'projectile-one', name: '破晓贯星', desc: '强化当前形态；弹体增粗（Lv.2）', track: 'projectile' }],
    })

    render(<GameCanvasAdvanced {...props} />)
    expect(await screen.findByText('三脉同开')).toBeInTheDocument()
    expect(screen.getByText('剑破长夜，神威荡魔，灵契随行，择一照却月。')).toBeInTheDocument()
    expect(screen.queryByText(/锁定|不可更换/)).not.toBeInTheDocument()
    expect(screen.getByText(/Lv\.2/)).toBeInTheDocument()
  })

  it('shows the shared level inherited by every spirit pet', async () => {
    Object.assign(snapshot, { wingmen: 2, spiritLevel: 3, partnerNames: ['曜承锋', '苏月弦'], partnerElements: ['metal', 'wood'] })

    render(<GameCanvasAdvanced {...props} />)
    expect(await screen.findByText('灵契 Lv.3')).toBeInTheDocument()
    expect(screen.getByText(/另1位/)).toBeInTheDocument()
    expect(screen.getByLabelText('五行灵宠：金、木')).toBeInTheDocument()
  })

  it('changes the boss indicator when health crosses into red rage', async () => {
    Object.assign(snapshot, {
      bossAlive: 1,
      bossRaging: true,
      bossId: 'crimson_overlord',
      bossName: '吞月獓',
      bossGlyph: '獓',
      bossAccent: 'rgb(255, 146, 118)',
      bossFormName: '荒角凶兽',
      bossHpFrac: .29,
    })
    render(<GameCanvasAdvanced {...props} />)
    expect(await screen.findByText('红怒 · 荒角凶兽')).toBeInTheDocument()
    expect(screen.getByText('吞月獓')).toBeInTheDocument()
    expect(screen.getByText('獓')).toBeInTheDocument()
  })

  it('plays a four-panel illustrated epilogue before showing the final score', async () => {
    Object.assign(snapshot, { status: 'victory', score: 18600, kills: 142, seconds: 300, level: 12 })

    render(<GameCanvasAdvanced {...props} />)

    expect(screen.getByLabelText('十关通关动画')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '进入终章' }))

    expect(screen.getByLabelText('通关漫画，第 1 幕，共 4 幕')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /王荣荣挥起月刃/ })).toBeInTheDocument()
    expect(screen.getByText('长夜裂晓')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '下一幕' }))
    expect(screen.getByRole('img', { name: /共同重新点亮却月烽火/ })).toBeInTheDocument()
    expect(screen.getByText('孤烽复明')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '下一幕' }))
    expect(screen.getByRole('img', { name: /孩童提灯迎接/ })).toBeInTheDocument()
    expect(screen.getByText('万灯候归')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '下一幕' }))
    expect(screen.getByRole('img', { name: /立在重修的城墙上/ })).toBeInTheDocument()
    expect(screen.getByText('此夜长明')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '合卷' }))

    expect(await screen.findByText('却月长明')).toBeInTheDocument()
    expect(screen.getByText('十关尽破 · 长夜将阑')).toBeInTheDocument()
    expect(screen.getByText('月会西沉，灯在人手。')).toBeInTheDocument()
    expect(screen.getByText('斩敌')).toBeInTheDocument()
    expect(screen.getAllByText('142')).toHaveLength(2)
    expect(screen.getByText(/城门无鼓，只见万灯次第/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '再守长明' })).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.queryByText(/折桂|榜|入册|留名/)).not.toBeInTheDocument()
  })
})

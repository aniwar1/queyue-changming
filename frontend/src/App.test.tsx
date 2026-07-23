import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { gameConfigFixture } from './test/gameConfigFixture'

vi.mock('./components/GameCanvasAdvanced', () => ({
  default: () => <section>战场已就绪</section>,
}))

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ code: 0, message: 'OK', data: gameConfigFixture }) }))
})

describe('App without the score ledger', () => {
  it('keeps the menu focused on entering the battlefield', async () => {
    render(<App />)

    expect(await screen.findByRole('button', { name: '展开战卷' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: '却月长明' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: '北门七息' })).toBeInTheDocument()
    expect(screen.queryByText('王荣荣耀')).not.toBeInTheDocument()
    expect(screen.getByRole('img', { name: '月下城关前并肩而立的女将、机关师与剑客' })).toBeInTheDocument()
    expect(screen.getByText('敌军没有破门，却把开门的钥匙送进了北门。守城的人，只剩三个。')).toBeInTheDocument()
    expect(screen.queryByText(/夜先学会了哭|长夜已经到了门前|月从人间升起|三盏命火/)).not.toBeInTheDocument()
    expect(screen.queryByText(/诸城已陷|月门锁住的，是城里的东西|三个人，先断了自己的退路|他们开门，不是为了逃/)).not.toBeInTheDocument()
    expect(screen.queryByText(/换弹道|结同伴/)).not.toBeInTheDocument()
    expect(screen.queryByText('瞄准攻击')).not.toBeInTheDocument()
    expect(screen.queryByText('释放大招')).not.toBeInTheDocument()
    expect(screen.queryByText('选择升级')).not.toBeInTheDocument()
    expect(screen.queryByText(/折桂录|阵中名次|重读名录|同榜竞逐/)).not.toBeInTheDocument()
  })

  it('reveals the four-part siege story before hero selection', async () => {
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: '展开战卷' }))

    expect(screen.getByRole('heading', { name: '朔月围城' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: '雨夜北门前，斥候伏在战马上，背后钉着敌军故意送入城的破月钉' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: '唯一一枚破月钉立在石台上，月门的封印沿着一道月光流入钉中' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '翻开下一格' }))
    expect(screen.getByRole('group', { name: '唯一一枚破月钉立在石台上，月门的封印沿着一道月光流入钉中' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '翻开下一格' }))
    fireEvent.click(screen.getByRole('button', { name: '翻开下一格' }))

    expect(screen.getByText('第七息，北门在他们身后合拢')).toBeInTheDocument()
    expect(screen.getByText('城里安全了，三个人还没有。', { exact: false })).toBeInTheDocument()
    const panelImages = screen.getAllByTestId('comic-panel-art') as HTMLImageElement[]
    expect(new Set(panelImages.map((image) => image.src)).size).toBe(4)
    fireEvent.click(screen.getByRole('button', { name: '择将赴关' }))
    expect(screen.getByRole('button', { name: '选择王荣荣' })).toBeInTheDocument()
  })

  it('offers three distinct starting heroes before the battlefield', async () => {
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: '展开战卷' }))
    fireEvent.click(screen.getByRole('button', { name: '跳至择将' }))

    expect(screen.getByRole('button', { name: '选择王荣荣' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '选择沈曜' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '选择裴凌霄' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '王荣荣的3D人物形象' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '沈曜的3D人物形象' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '裴凌霄的3D人物形象' })).toBeInTheDocument()
    expect(screen.getByText('裂空剑罡')).toBeInTheDocument()
    expect(screen.getByText('她守的不是城，是城中最后一盏未熄的灯。月刃横过，光潮会替她把千军分开。')).toBeInTheDocument()
    expect(screen.getByText('他以曜光持续锁住阵线；攻击速度决定伤害频率，光束命中后可向附近敌人传导 1 次。')).toBeInTheDocument()
    expect(screen.getByText('他推出缓慢而宽阔的剑罡；初始穿透 3 次，穿透也可用于抵消敌方弹丸。')).toBeInTheDocument()
    expect(screen.getByText('50%')).toBeInTheDocument()
    expect(screen.getByText('104%')).toBeInTheDocument()
    expect(screen.getByText('37%')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '重读序章' }))
    expect(screen.getByRole('heading', { name: '朔月围城' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '跳至择将' }))
    fireEvent.click(screen.getByRole('button', { name: '选择王荣荣' }))
    expect(await screen.findByText('战场已就绪')).toBeInTheDocument()
    expect(screen.queryByText(/折桂录|阵中名次|重读名录|同榜竞逐/)).not.toBeInTheDocument()
  })
})

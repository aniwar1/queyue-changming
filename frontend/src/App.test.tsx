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
    expect(screen.getByRole('img', { name: '月下城关前并肩而立的女将、机关师与剑客' })).toBeInTheDocument()
    expect(screen.getByText('十七城尽陷，月门封印正在崩裂。守住北门的人，只剩三个。')).toBeInTheDocument()
    expect(screen.queryByText(/夜先学会了哭|长夜已经到了门前|月从人间升起|三盏命火/)).not.toBeInTheDocument()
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
    expect(screen.getByRole('group', { name: '暴雨中的北门内，死去的斥候伏在战马上，守将从他手中取出血报' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: '守门人扯住铁链示警，符钉从青铜月门向城内迸出' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '翻开下一格' }))
    expect(screen.getByRole('group', { name: '守门人扯住铁链示警，符钉从青铜月门向城内迸出' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '翻开下一格' }))
    fireEvent.click(screen.getByRole('button', { name: '翻开下一格' }))

    expect(screen.getByText('他们开门，不是为了逃')).toBeInTheDocument()
    expect(screen.getByText('城门未失，战至天明。', { exact: false })).toBeInTheDocument()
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
    expect(screen.getByText('他把余生铸进炮膛，只求让黎明比妖潮先抵达城头。曜光落处，黑暗会被钉成一线。')).toBeInTheDocument()
    expect(screen.getByText('他的剑很慢，出鞘前也没有第二声。锋芒走完时，路上的敌人才知道那一剑有多宽。')).toBeInTheDocument()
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

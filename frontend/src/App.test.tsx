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
    expect(screen.getAllByText('却月长明').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('月幕将倾，孤烽已暗。三名守烽人越过收起的悬桥，把一城灯火系在云外，也把归路留在身后。')).toBeInTheDocument()
    expect(screen.queryByText(/破月钉|开门的钥匙|护城河|引月渠|却月闸/)).not.toBeInTheDocument()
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

    expect(screen.getByRole('heading', { name: '孤烽照夜' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: '王荣荣、沈曜与裴凌霄同老匠立于城头，望向被黑潮蚕食的护城月幕' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: '老匠展开断裂的月华阵图，三名守烽人望向云外仅余微光的却月烽台' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '翻开下一格' }))
    expect(screen.getByRole('group', { name: '老匠展开断裂的月华阵图，三名守烽人望向云外仅余微光的却月烽台' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '翻开下一格' }))
    expect(screen.getByText('桥在身后合拢，前路只剩七息风雪')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '翻开下一格' }))

    expect(screen.getByText('他们接回月光，也把自己交给了长夜')).toBeInTheDocument()
    expect(screen.getByText('孤峰已成黑潮中的礁石，而三人站在礁石最前。', { exact: false })).toBeInTheDocument()
    expect(screen.queryByText(/破月钉|钥匙带走|护城河|引月渠|却月闸/)).not.toBeInTheDocument()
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
    expect(screen.getByText('她守着却月烽台，也守着城中万家灯火。月刃横过，光潮会替她把逼近阵眼的魔群分开。')).toBeInTheDocument()
    expect(screen.getByText('他以曜光接续天幕断口；攻击速度决定伤害频率，光束命中后可向附近敌人传导 1 次。')).toBeInTheDocument()
    expect(screen.getByText('他守在断桥尽头，推出缓慢而宽阔的剑罡；初始穿透 3 次，也可抵消敌方弹丸。')).toBeInTheDocument()
    expect(screen.getByText('50%')).toBeInTheDocument()
    expect(screen.getByText('104%')).toBeInTheDocument()
    expect(screen.getByText('37%')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '重读序章' }))
    expect(screen.getByRole('heading', { name: '孤烽照夜' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '跳至择将' }))
    fireEvent.click(screen.getByRole('button', { name: '选择王荣荣' }))
    expect(await screen.findByText('战场已就绪')).toBeInTheDocument()
    expect(screen.queryByText(/折桂录|阵中名次|重读名录|同榜竞逐/)).not.toBeInTheDocument()
  })
})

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
    expect(screen.getByText('城外的却月烽台熄了。它是护城天幕最后的阵眼，城内点不亮它；三人必须越过悬桥，把月光重新接回来。')).toBeInTheDocument()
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

    expect(screen.getByRole('heading', { name: '朔月围城' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: '云海山城笼罩在月光天幕中，城外烽台熄灭后天幕出现巨大暗缺口，三名守城人与老匠在城头眺望' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: '城内月轮与观星仪仍在发光，但传往孤峰却月烽台的机轴断裂，老匠向三名守城人说明必须到塔上重启' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '翻开下一格' }))
    expect(screen.getByRole('group', { name: '城内月轮与观星仪仍在发光，但传往孤峰却月烽台的机轴断裂，老匠向三名守城人说明必须到塔上重启' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '翻开下一格' }))
    expect(screen.getByText('她们过桥，不是迎敌，是去把天幕撑住')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '翻开下一格' }))

    expect(screen.getByText('月光重新合拢，万魔也看见了她们')).toBeInTheDocument()
    expect(screen.getByText('三人没有离开城防——她们守住的，正是整座城最前面、也最孤独的一盏灯。', { exact: false })).toBeInTheDocument()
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
    expect(screen.getByText('她以曜光接续天幕断口；攻击速度决定伤害频率，光束命中后可向附近敌人传导 1 次。')).toBeInTheDocument()
    expect(screen.getByText('她守在断桥尽头，推出缓慢而宽阔的剑罡；初始穿透 3 次，也可抵消敌方弹丸。')).toBeInTheDocument()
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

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

    expect(await screen.findByRole('button', { name: '择将入阵' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '月下城关前并肩而立的女将、机关师与剑客' })).toBeInTheDocument()
    expect(screen.getByText('烽火逼近城关，三将皆已披甲。今夜，守住却月阵。')).toBeInTheDocument()
    expect(screen.queryByText(/换弹道|结同伴/)).not.toBeInTheDocument()
    expect(screen.queryByText('瞄准攻击')).not.toBeInTheDocument()
    expect(screen.queryByText('释放大招')).not.toBeInTheDocument()
    expect(screen.queryByText('选择升级')).not.toBeInTheDocument()
    expect(screen.queryByText(/折桂录|阵中名次|重读名录|同榜竞逐/)).not.toBeInTheDocument()
  })

  it('offers three distinct starting heroes before the battlefield', async () => {
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: '择将入阵' }))

    expect(screen.getByRole('button', { name: '选择王荣荣' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '选择沈曜' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '选择裴凌霄' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '王荣荣的3D人物形象' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '沈曜的3D人物形象' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '裴凌霄的3D人物形象' })).toBeInTheDocument()
    expect(screen.getByText('裂空剑罡')).toBeInTheDocument()
    expect(screen.getByText('剑罡缓行，锋芒宽阔，贯穿敌阵后消散，不会折返。')).toBeInTheDocument()
    expect(screen.getByText('50%')).toBeInTheDocument()
    expect(screen.getByText('104%')).toBeInTheDocument()
    expect(screen.getByText('37%')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '选择王荣荣' }))
    expect(await screen.findByText('战场已就绪')).toBeInTheDocument()
    expect(screen.queryByText(/折桂录|阵中名次|重读名录|同榜竞逐/)).not.toBeInTheDocument()
  })
})

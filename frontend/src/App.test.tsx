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
    expect(screen.queryByText(/折桂录|阵中名次|重读名录|同榜竞逐/)).not.toBeInTheDocument()
  })

  it('offers three distinct starting heroes before the battlefield', async () => {
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: '择将入阵' }))

    expect(screen.getByRole('button', { name: '选择王荣荣' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '选择沈曜' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '选择裴凌霄' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '选择王荣荣' }))
    expect(await screen.findByText('战场已就绪')).toBeInTheDocument()
    expect(screen.queryByText(/折桂录|阵中名次|重读名录|同榜竞逐/)).not.toBeInTheDocument()
  })
})

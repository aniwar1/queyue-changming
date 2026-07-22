import express from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { loadGameConfig } = vi.hoisted(() => ({ loadGameConfig: vi.fn() }))

vi.mock('../../src/services/game-config.service.js', () => ({ loadGameConfig }))

import gameConfigRouter from '../../src/routes/game-config.routes.js'

const app = express()
app.use('/api/game-config', gameConfigRouter)

describe('GET /api/game-config', () => {
  beforeEach(() => loadGameConfig.mockReset())

  it('returns the live runtime catalog', async () => {
    loadGameConfig.mockResolvedValue({ version: 'combat-rework-20260722', heroes: [{ id: 'wang_rong' }], audioCues: [{ id: 'bgm_battle' }] })
    const response = await request(app).get('/api/game-config').expect(200)
    expect(response.body.code).toBe(0)
    expect(response.body.data.version).toBe('combat-rework-20260722')
  })

})

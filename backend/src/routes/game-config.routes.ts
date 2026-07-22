import { Router } from 'express'
import { successResponse, errorResponse } from '../response.js'
import { loadGameConfig } from '../services/game-config.service.js'

const router = Router()

router.get('/', async (_req, res) => {
  try {
    res.json(successResponse(await loadGameConfig()))
  } catch (error) {
    console.error('loadGameConfig failed:', error)
    res.status(503).json(errorResponse(error instanceof Error ? error.message : '游戏配置暂不可用'))
  }
})

export default router

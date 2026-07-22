/**
 * Leaderboard routes — thin layer: parse params, call the service, return the unified response.
 *
 * GET  /api/scores         top scores (query ?limit=, default 10)
 * POST /api/scores         submit a finished match -> returns the stored row + its rank
 *
 * Async routes use try-catch: Express 4 does not auto-forward a rejected promise, and an
 * uncaught throw would hang the request (client sees HTTP_CODE:000).
 */

import { Router } from 'express'
import * as scoreService from '../services/score.service.js'
import { successResponse, errorResponse } from '../response.js'

const router = Router()

// GET /api/scores?limit=10 — leaderboard, highest first
router.get('/', async (req, res) => {
  try {
    const limit = req.query.limit ? Number(req.query.limit) : 10
    const scores = await scoreService.listTopScores(limit)
    res.json(successResponse(scores))
  } catch (error) {
    console.error('listTopScores failed:', error)
    res.status(500).json(errorResponse('战绩名录暂不可读，请稍后再试'))
  }
})

// POST /api/scores — submit a match { player_name, score, wave_reached, kills, play_seconds }
router.post('/', async (req, res) => {
  const { player_name, score, wave_reached, kills, play_seconds } = req.body ?? {}

  if (typeof player_name !== 'string' || player_name.trim().length === 0) {
    return res.status(400).json(errorResponse('请留下名号'))
  }
  if (!Number.isFinite(Number(score)) || Number(score) < 0) {
    return res.status(400).json(errorResponse('功勋数值有误'))
  }

  try {
    const saved = await scoreService.createScore({
      player_name,
      score: Number(score),
      wave_reached: Number(wave_reached) || 1,
      kills: Number(kills) || 0,
      play_seconds: Number(play_seconds) || 0,
    })
    const rank = await scoreService.rankOf(saved.score)
    res.status(201).json(successResponse({ ...saved, rank }, '名已入册'))
  } catch (error) {
    console.error('createScore failed:', error)
    res.status(500).json(errorResponse('战绩未能入册，请稍后再试'))
  }
})

export default router

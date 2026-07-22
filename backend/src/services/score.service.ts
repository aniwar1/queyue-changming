/**
 * Leaderboard business logic for 王荣荣耀.
 *
 * Reads and writes the universal dataset's `leaderboard` table. The deployed app holds an
 * app-level credential with READ + WRITE (DML) on the bound dataset, so INSERT works at runtime;
 * the table itself is created out-of-band with `uds-cli exec --mode writer`, never from app code.
 *
 * PG notes: placeholders are $1 $2 (not ?); use INSERT ... RETURNING to get the new row.
 */

import { db, type Database } from '../db.js'
import { listDatasets, tableOf } from '../datasets.js'
import type { Score, ScoreSubmission } from '../models/score.js'

function requireDb(): Database {
  if (!db) {
    throw new Error('Database not configured. Set DATASETS_DATABASE_URL (run: uds-cli connect) or DATABASE_URL.')
  }
  return db
}

function leaderboardTable(): string {
  const boundDatasets = listDatasets()
  if (boundDatasets.length !== 1) {
    throw new Error(`Expected exactly one bound dataset, found ${boundDatasets.length}.`)
  }
  return tableOf(boundDatasets[0].dataset_uid, 'leaderboard')
}

/** Top scores, highest first. limit is clamped to a sane range. */
export async function listTopScores(limit = 10): Promise<Score[]> {
  const safeLimit = Math.min(Math.max(Math.trunc(limit) || 10, 1), 100)
  return requireDb().query<Score>(
    `SELECT id, player_name, score, wave_reached, kills, play_seconds, created_at
       FROM ${leaderboardTable()}
      ORDER BY score DESC, created_at ASC
      LIMIT $1`,
    [safeLimit],
  )
}

/** Insert one finished match and return the stored row. */
export async function createScore(input: ScoreSubmission): Promise<Score> {
  const name = input.player_name.trim().slice(0, 50) || '无名客'
  const score = clampInt(input.score, 0, 10_000_000)
  const wave = clampInt(input.wave_reached, 1, 9999)
  const kills = clampInt(input.kills, 0, 1_000_000)
  const seconds = clampInt(input.play_seconds, 0, 86_400)

  const rows = await requireDb().query<Score>(
    `INSERT INTO ${leaderboardTable()} (player_name, score, wave_reached, kills, play_seconds)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, player_name, score, wave_reached, kills, play_seconds, created_at`,
    [name, score, wave, kills, seconds],
  )
  return rows[0]
}

/** How a submitted run ranks (1-based): count of strictly-higher scores + 1. */
export async function rankOf(score: number): Promise<number> {
  const safeScore = clampInt(score, 0, 10_000_000)
  const rows = await requireDb().query<{ ahead: string }>(
    `SELECT COUNT(*)::text AS ahead FROM ${leaderboardTable()} WHERE score > $1`,
    [safeScore],
  )
  return Number(rows[0]?.ahead ?? 0) + 1
}

function clampInt(value: unknown, min: number, max: number): number {
  const n = Math.trunc(Number(value))
  if (!Number.isFinite(n)) return min
  return Math.min(Math.max(n, min), max)
}

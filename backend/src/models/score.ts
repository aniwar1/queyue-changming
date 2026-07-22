/**
 * Leaderboard score type — the single source of truth.
 * Frontend types are auto-generated from this file via scripts/gen-types.ts.
 *
 * Backed by the universal dataset table `leaderboard` (one row = one finished match).
 */

export interface Score {
  id: number
  player_name: string
  score: number
  wave_reached: number
  kills: number
  play_seconds: number
  created_at: string
}

/** Payload accepted when a player submits a finished match. */
export interface ScoreSubmission {
  player_name: string
  score: number
  wave_reached: number
  kills: number
  play_seconds: number
}

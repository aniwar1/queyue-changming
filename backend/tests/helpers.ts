/**
 * tests/helpers.ts — assertion helpers
 *
 * Equivalent to assert_api_success / assert_api_error / assert_api_list in the saas conftest.py.
 * All route tests should use these helpers to verify the unified response format.
 */

import { expect } from 'vitest'
import type { Response } from 'supertest'
import type { ApiResponse } from '../src/response.js'

/**
 * Assert a successful API response (HTTP 200, code=0)
 */
export function assertApiSuccess<T = any>(res: Response, expectedData?: T): T {
  expect(res.status).toBe(200)
  const body: ApiResponse<T> = res.body
  expect(body.code).toBe(0)
  if (expectedData !== undefined) {
    expect(body.data).toEqual(expectedData)
  }
  return body.data as T
}

/**
 * Assert a successful API creation response (HTTP 201, code=0)
 */
export function assertApiCreated<T = any>(res: Response): T {
  expect(res.status).toBe(201)
  const body: ApiResponse<T> = res.body
  expect(body.code).toBe(0)
  return body.data as T
}

/**
 * Assert an API error response (code != 0)
 */
export function assertApiError(res: Response, expectedStatus?: number, expectedMessage?: string) {
  if (expectedStatus) {
    expect(res.status).toBe(expectedStatus)
  }
  const body: ApiResponse = res.body
  expect(body.code).not.toBe(0)
  if (expectedMessage) {
    expect(body.message).toContain(expectedMessage)
  }
  return body
}

/**
 * Assert an API list response
 */
export function assertApiList<T = any>(
  res: Response,
  expectedLength?: number,
  checkItem?: (item: T) => void
): T[] {
  const data = assertApiSuccess<T[]>(res)
  expect(Array.isArray(data)).toBe(true)
  if (expectedLength !== undefined) {
    expect(data).toHaveLength(expectedLength)
  }
  if (checkItem && data.length > 0) {
    data.forEach(checkItem)
  }
  return data
}

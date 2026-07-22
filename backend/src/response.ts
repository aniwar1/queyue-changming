/**
 * Unified API response format
 */

export interface ApiResponse<T = any> {
  code: number
  message: string
  data: T | null
}

export function successResponse<T>(data: T, message = 'OK'): ApiResponse<T> {
  return { code: 0, message, data }
}

export function errorResponse(message = 'Operation failed', code = 1): ApiResponse<null> {
  return { code, message, data: null }
}

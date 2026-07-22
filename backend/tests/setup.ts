/**
 * tests/setup.ts — global test config (similar to conftest.py)
 *
 * Features
 * --------
 * 1. **Test database**: an in-memory SQLite database, isolated per test
 * 2. **Assertion helpers**: assertApiSuccess / assertApiError / assertApiList
 * 3. **App instance**: exports app for route tests
 *
 * Usage
 * -----
 * - Service-layer tests: import the service functions directly and use the test database
 * - Route-layer tests: send HTTP requests with supertest(app)
 *
 * Note
 * ----
 * - Read this file before you start writing test code
 * - Be sure to generate tests for all service methods and API endpoints
 */

import { beforeAll } from 'vitest'
import { createRequire } from 'module'

const require = createRequire(import.meta.url)

// Initialize the test database before the tests start
beforeAll(async () => {
  // The template has switched to PG (SQLite is no longer supported). tests/* are legacy SQLite-era examples, for reference only;
  // to actually run the tests you need DATASETS_DATABASE_URL / DATABASE_URL pointing to a writable test PG schema.
  process.env.NODE_ENV = 'test'
})

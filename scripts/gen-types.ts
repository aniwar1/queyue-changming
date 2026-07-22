/**
 * Type sync script
 * Extracts export interface/type declarations from backend/src/models/ and writes them to frontend/src/types/index.ts
 *
 * Usage: npx tsx scripts/gen-types.ts
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.join(__dirname, '..')
const modelsDir = path.join(rootDir, 'backend/src/models')
const outputFile = path.join(rootDir, 'frontend/src/types/index.ts')

// Match export interface/type declaration blocks
const EXPORT_PATTERN = /^export\s+(interface|type)\s+\w+[\s\S]*?(?=\n(?:export\s|$))/gm

function extractExports(content: string): string[] {
  const matches = content.match(EXPORT_PATTERN)
  return matches || []
}

function main() {
  if (!fs.existsSync(modelsDir)) {
    console.error(`models directory not found: ${modelsDir}`)
    process.exit(1)
  }

  const modelFiles = fs.readdirSync(modelsDir)
    .filter(f => f.endsWith('.ts'))
    .sort()

  if (modelFiles.length === 0) {
    console.log('No model files found')
    return
  }

  const parts: string[] = [
    '/**',
    ' * [auto-generated] Type definitions synced from the backend models',
    ' * Do not edit manually; run npx tsx scripts/gen-types.ts to regenerate',
    ' *',
  ]

  const allExports: string[] = []

  for (const file of modelFiles) {
    const filePath = path.join(modelsDir, file)
    const content = fs.readFileSync(filePath, 'utf-8')
    const exports = extractExports(content)

    if (exports.length > 0) {
      parts.push(` * Source: backend/src/models/${file}`)
      allExports.push(...exports)
    }
  }

  parts.push(' */')
  parts.push('')

  if (allExports.length === 0) {
    console.log('No export interface/type declarations found')
    return
  }

  const output = parts.join('\n') + allExports.join('\n\n') + '\n'

  // Ensure the output directory exists
  const outputDir = path.dirname(outputFile)
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true })
  }

  fs.writeFileSync(outputFile, output, 'utf-8')
  console.log(`Generated: ${path.relative(rootDir, outputFile)}`)
  console.log(`Contains ${allExports.length} type declaration(s) from ${modelFiles.length} file(s)`)
}

main()

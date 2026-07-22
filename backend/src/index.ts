import 'dotenv/config'
import { app } from './app.js'
import { db } from './db.js'

const PORT = Number(process.env.PORT) || 8000

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, closing database...')
  await db?.close()
  process.exit(0)
})

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`)
})

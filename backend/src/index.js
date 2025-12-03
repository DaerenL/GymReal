import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import authRoutes from './routes/authRoutes.js'
import workoutRoutes from './routes/workoutRoutes.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Load .env from project root (two levels up from this file)
const envPath = path.resolve(__dirname, '../../.env')
dotenv.config({ path: envPath })

// Verify critical environment variables are loaded
console.log('Environment variables loaded from:', envPath)
if (process.env.GOOGLE_GEMINI_API_KEY) {
  console.log('✓ GOOGLE_GEMINI_API_KEY is configured (length:', process.env.GOOGLE_GEMINI_API_KEY.length, ')')
} else {
  console.warn('⚠ GOOGLE_GEMINI_API_KEY is not configured')
}

const app = express()
const PORT = process.env.PORT || 3001

// Middleware
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:3000',
    'http://192.168.1.115:3000',
    'http://localhost:3000'
  ],
  credentials: true
}))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Routes
app.use('/api/auth', authRoutes)
app.use('/api/workouts', workoutRoutes)

// Error handling
app.use(notFoundHandler)
app.use(errorHandler)

// Start server
app.listen(PORT, '127.0.0.1', () => {
  console.log(`Backend server running on http://127.0.0.1:${PORT}`)
})


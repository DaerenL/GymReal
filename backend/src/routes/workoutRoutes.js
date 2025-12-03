import express from 'express'
import { workoutController } from '../controllers/workoutController.js'

const router = express.Router()

// Debug endpoint to check API key status (remove in production)
router.get('/debug/key-status', (req, res) => {
  const hasKey = !!process.env.GOOGLE_GEMINI_API_KEY
  const keyLength = process.env.GOOGLE_GEMINI_API_KEY?.length || 0
  const keyPrefix = process.env.GOOGLE_GEMINI_API_KEY?.substring(0, 4) || 'N/A'
  
  res.json({
    configured: hasKey,
    keyLength: keyLength,
    keyPrefix: keyPrefix,
    message: hasKey 
      ? `API key is configured (${keyLength} chars, starts with ${keyPrefix})`
      : 'API key is NOT configured'
  })
})

router.post('/chat', workoutController.getWorkoutSuggestions)

export default router


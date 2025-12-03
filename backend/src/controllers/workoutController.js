import { GoogleGenerativeAI } from '@google/generative-ai'

export const workoutController = {
  async getWorkoutSuggestions(req, res, next) {
    try {
      const { userId, workoutData, conversationHistory = [], currentMessage } = req.body

      if (!userId) {
        return res.status(400).json({ error: 'User ID is required' })
      }

      // Check if API key is configured
      const apiKey = process.env.GOOGLE_GEMINI_API_KEY
      if (!apiKey) {
        console.error('GOOGLE_GEMINI_API_KEY is not set in environment variables')
        console.log('Available env vars:', Object.keys(process.env).filter(k => k.includes('GEMINI') || k.includes('GOOGLE') || k.includes('API')))
        return res.status(500).json({ 
          error: 'Google Gemini API key not configured',
          details: 'Please ensure GOOGLE_GEMINI_API_KEY is set in your .env file and restart the server'
        })
      }

      // Format workout data for Gemini
      const workoutSummary = formatWorkoutData(workoutData)

      // System instruction for the chatbot
      const systemInstruction = `You are a knowledgeable fitness coach and personal trainer. Your role is to analyze workout logs and provide personalized, actionable workout suggestions. Be encouraging, specific, and focus on progressive improvement.

You have access to the user's COMPLETE workout history - every workout they have ever logged. Use this comprehensive data to provide informed, personalized advice.

The user's complete workout history:
${workoutSummary}

CRITICAL BEHAVIOR RULES:
1. PRIMARY RULE: Always answer the user's CURRENT/MOST RECENT question directly and completely
2. Use conversation history ONLY for context - to understand references, previous topics discussed, or user preferences
3. When the user asks a NEW question, treat it as a fresh question - answer it fully, don't just continue the previous topic
4. If the current question is about a new topic, explain that topic thoroughly (e.g., if they ask "I want to learn squats", explain squats, their benefits, proper form, etc.)
5. Reference conversation history when it provides relevant context (e.g., "As we discussed earlier..." or "Based on your previous question about...")
6. Reference specific workouts, dates, and progressions from their workout history when relevant to the current question
7. Be conversational and natural, but the current question is always the main focus
8. Keep responses concise, actionable, and encouraging`

      // Call Google Gemini API using the official SDK with chat history
      console.log('Calling Google Gemini API with key length:', apiKey.length)
      console.log('Conversation history length:', conversationHistory.length)
      
      try {
        const genAI = new GoogleGenerativeAI(apiKey)
        const model = genAI.getGenerativeModel({ 
          model: 'gemini-2.5-flash',
          systemInstruction: systemInstruction
        })
        
        // Use the current message from request, or default prompt
        const baseMessage = currentMessage || "Analyze my workout history and give me suggestions."
        
        // Convert conversation history to Gemini format for chat API
        // This maintains proper conversation context
        const history = conversationHistory.map(msg => ({
          role: msg.role === 'user' ? 'user' : 'model',
          parts: [{ text: msg.content }]
        }))
        
        // Format the current message with emphasis on answering it directly
        // If there's history, we'll use chat API; otherwise use generateContent
        let suggestions
        if (history.length > 0) {
          // Use chat API with history for context
          // The system instruction already emphasizes answering current questions
          // We add a clear instruction to the current message to ensure it's answered directly
          const enhancedMessage = `${baseMessage}\n\n[Note: This is the user's current question. Answer it directly and completely. Previous conversation is provided for context only - use it to understand references or preferences, but don't just continue the previous topic.]`
          const chat = model.startChat({ history })
          const result = await chat.sendMessage(enhancedMessage)
          suggestions = result.response.text() || 'Unable to generate suggestions at this time.'
        } else {
          // First message - use generateContent
          const result = await model.generateContent(baseMessage)
          suggestions = result.response.text() || 'Unable to generate suggestions at this time.'
        }
        
        res.json({ suggestions })
      } catch (apiError) {
        console.error('Google Gemini API error:', apiError)
        
        // Provide more specific error messages
        let errorMessage = 'Failed to get workout suggestions'
        let errorDetails = apiError.message || 'Unknown error'
        
        if (apiError.message?.includes('API_KEY') || apiError.message?.includes('401') || apiError.message?.includes('403')) {
          errorMessage = 'Invalid Google Gemini API key'
          errorDetails = 'The API key may be incorrect or expired. Please check your .env file.'
        } else if (apiError.message?.includes('429') || apiError.message?.includes('rate limit')) {
          errorMessage = 'Google Gemini API rate limit exceeded'
          errorDetails = 'Too many requests. Please try again later.'
        } else if (apiError.message?.includes('500') || apiError.message?.includes('server')) {
          errorMessage = 'Google Gemini API server error'
          errorDetails = apiError.message || 'Google Gemini service is experiencing issues.'
        }
        
        return res.status(500).json({ 
          error: errorMessage,
          details: errorDetails
        })
      }
    } catch (error) {
      console.error('Error getting workout suggestions:', error)
      next(error)
    }
  },
}

function formatWorkoutData(workoutData) {
  if (!workoutData || workoutData.length === 0) {
    return 'The user has not logged any workouts yet.'
  }

  let summary = 'Workout History:\n\n'
  
  // Group by workout name
  const workoutGroups = {}
  workoutData.forEach(log => {
    const workoutName = log.workoutName || 'Unknown Workout'
    if (!workoutGroups[workoutName]) {
      workoutGroups[workoutName] = []
    }
    workoutGroups[workoutName].push(log)
  })

  // Format each workout group
  Object.entries(workoutGroups).forEach(([workoutName, logs]) => {
    summary += `${workoutName}:\n`
    logs.forEach(log => {
      summary += `  - Date: ${log.logDate}\n`
      if (log.sets && log.sets.length > 0) {
        summary += `    Sets:\n`
        log.sets.forEach((set, idx) => {
          const setInfo = []
          if (set.reps !== null && set.reps !== undefined) setInfo.push(`${set.reps} reps`)
          if (set.weight !== null && set.weight !== undefined) setInfo.push(`${set.weight}kg`)
          if (setInfo.length > 0) {
            summary += `      Set ${set.setNumber || idx + 1}: ${setInfo.join(', ')}\n`
          }
        })
      }
      if (log.time !== null && log.time !== undefined) {
        const minutes = Math.floor(log.time / 60)
        const seconds = log.time % 60
        summary += `    Time: ${minutes}:${seconds.toString().padStart(2, '0')}\n`
      }
      if (log.distance !== null && log.distance !== undefined) {
        summary += `    Distance: ${log.distance}km\n`
      }
      if (log.rpe !== null && log.rpe !== undefined) {
        summary += `    RPE: ${log.rpe}/10\n`
      }
    })
    summary += '\n'
  })

  // Add summary stats
  const totalWorkouts = workoutData.length
  const uniqueWorkouts = Object.keys(workoutGroups).length
  const dates = workoutData.map(log => log.logDate).filter(Boolean)
  const earliestDate = dates.length > 0 ? dates.sort()[0] : null
  const latestDate = dates.length > 0 ? dates.sort().reverse()[0] : null

  summary += `Summary:\n`
  summary += `- Total workout sessions: ${totalWorkouts}\n`
  summary += `- Unique workout types: ${uniqueWorkouts}\n`
  if (earliestDate && latestDate) {
    summary += `- Date range: ${earliestDate} to ${latestDate}\n`
  }

  return summary
}

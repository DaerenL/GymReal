"use client"

import { useState, useRef, useEffect } from "react"
import { MessageCircle, Send, X, Loader2, Bot, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { api } from "@/lib/api"
import { supabase } from "@/lib/supabase"

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: Date
}

interface WorkoutChatbotProps {
  onClose?: () => void
}

export default function WorkoutChatbot({ onClose }: WorkoutChatbotProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isInitializing, setIsInitializing] = useState(false)
  const [rateLimitCooldown, setRateLimitCooldown] = useState<number | null>(null)
  const [workoutData, setWorkoutData] = useState<any[]>([])
  const [workoutDataLoaded, setWorkoutDataLoaded] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const lastRequestTimeRef = useRef<number>(0)
  const requestCooldownRef = useRef<number>(10000) // 10 seconds between requests (Gemini has better rate limits)
  const pendingMessageRef = useRef<string | null>(null)
  const waitingMessageIdRef = useRef<string | null>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Load workout data when chatbot opens (refresh on reopen to get latest workouts)
  useEffect(() => {
    if (isOpen) {
      const loadWorkoutData = async () => {
        setIsInitializing(true)
        const data = await fetchWorkoutData()
        setWorkoutData(data)
        setWorkoutDataLoaded(true)
        setIsInitializing(false)
      }
      // Always refresh when opening to get latest workouts
      loadWorkoutData()
    }
  }, [isOpen])

  const fetchWorkoutData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return []

      // Fetch all workout logs with related data
      const { data: logs, error: logsError } = await supabase
        .from("workout_logs")
        .select(`
          logId,
          logDate,
          workoutId,
          time,
          distance,
          rpe,
          workouts (
            workoutId,
            name,
            categoryId,
            workout_categories (
              categoryId,
              name
            )
          )
        `)
        .eq("userId", user.id)
        .order("logDate", { ascending: false })
        // Fetch all workouts - no limit

      if (logsError) {
        console.error("Error fetching workout logs:", logsError)
        return []
      }

      // Fetch sets for each log
      const logIds = logs?.map(log => log.logId) || []
      if (logIds.length === 0) return []

      const { data: sets, error: setsError } = await supabase
        .from("workout_log_sets")
        .select("*")
        .in("logId", logIds)
        .order("setNumber", { ascending: true })

      if (setsError) {
        console.error("Error fetching workout sets:", setsError)
      }

      // Transform data for API
      const workoutData = (logs || []).map(log => {
        const workout = log.workouts as any
        const category = workout?.workout_categories as any
        const logSets = (sets || []).filter(set => set.logId === log.logId)

        return {
          logId: log.logId,
          logDate: log.logDate,
          workoutId: log.workoutId,
          workoutName: workout?.name || "Unknown Workout",
          categoryName: category?.name || "Uncategorized",
          sets: logSets.map(set => ({
            setNumber: set.setNumber,
            reps: set.reps,
            weight: set.weight ? parseFloat(set.weight) : null,
          })),
          time: log.time,
          distance: log.distance ? parseFloat(log.distance) : null,
          rpe: log.rpe,
        }
      })

      return workoutData
    } catch (error) {
      console.error("Error fetching workout data:", error)
      return []
    }
  }

  const handleSendMessage = async (message?: string, skipCooldownCheck = false) => {
    const messageToSend = message || input.trim()
    if (!messageToSend && messages.length === 0) return

    // Check rate limit cooldown (skip if this is a pending message being sent after cooldown)
    const now = Date.now()
    const timeSinceLastRequest = now - lastRequestTimeRef.current
    
    if (!skipCooldownCheck && timeSinceLastRequest < requestCooldownRef.current) {
      const remainingMs = requestCooldownRef.current - timeSinceLastRequest
      const remainingSeconds = Math.ceil(remainingMs / 1000)
      
      // Add user message immediately so they can see what they sent
      const userMessage: Message = {
        id: Date.now().toString(),
        role: "user",
        content: messageToSend,
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, userMessage])
      setInput("")
      
      // Store the message to send after cooldown
      pendingMessageRef.current = messageToSend
      setRateLimitCooldown(remainingSeconds)
      
      // Show waiting message
      const waitingMessageId = (Date.now() + 1).toString()
      waitingMessageIdRef.current = waitingMessageId
      const waitingMessage: Message = {
        id: waitingMessageId,
        role: "assistant",
        content: `⏱️ Waiting ${remainingSeconds} second${remainingSeconds !== 1 ? 's' : ''} before sending your request...`,
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, waitingMessage])
      
      // Update countdown and auto-send after cooldown
      const interval = setInterval(() => {
        const newNow = Date.now()
        const newTimeSinceLastRequest = newNow - lastRequestTimeRef.current
        const newRemaining = Math.ceil((requestCooldownRef.current - newTimeSinceLastRequest) / 1000)
        
        if (newRemaining <= 0) {
          clearInterval(interval)
          setRateLimitCooldown(null)
          // Auto-send the pending message
          const messageToSendAfterCooldown = pendingMessageRef.current
          if (messageToSendAfterCooldown) {
            pendingMessageRef.current = null
            // Update last request time to now so cooldown check passes
            lastRequestTimeRef.current = Date.now()
            // Clear the waiting message
            const waitingId = waitingMessageIdRef.current
            if (waitingId) {
              setMessages(prev => prev.filter(msg => msg.id !== waitingId))
              waitingMessageIdRef.current = null
            }
            // Send the actual request (skip cooldown check since we just waited)
            handleSendMessage(messageToSendAfterCooldown, true)
          }
        } else {
          setRateLimitCooldown(newRemaining)
          // Update waiting message
          const waitingId = waitingMessageIdRef.current
          if (waitingId) {
            setMessages(prev => prev.map(msg => 
              msg.id === waitingId 
                ? { ...msg, content: `⏱️ Waiting ${newRemaining} second${newRemaining !== 1 ? 's' : ''} before sending your request...` }
                : msg
            ))
          }
        }
      }, 1000)
      
      // Also set a timeout as backup to ensure message is sent
      setTimeout(() => {
        clearInterval(interval)
        const messageToSendAfterCooldown = pendingMessageRef.current
        if (messageToSendAfterCooldown) {
          setRateLimitCooldown(null)
          pendingMessageRef.current = null
          lastRequestTimeRef.current = Date.now()
          const waitingId = waitingMessageIdRef.current
          if (waitingId) {
            setMessages(prev => prev.filter(msg => msg.id !== waitingId))
            waitingMessageIdRef.current = null
          }
          handleSendMessage(messageToSendAfterCooldown, true)
        }
      }, remainingMs + 100) // Add small buffer to ensure interval has a chance to run
      return
    }
    
    // Clear any pending message if we're sending now
    pendingMessageRef.current = null
    waitingMessageIdRef.current = null

    // Add user message
    // If skipCooldownCheck is true, this is an auto-send after cooldown
    // Remove any previous instance of this message and add it fresh to show it's being sent
    if (skipCooldownCheck) {
      // Remove previous instance of this message and add it fresh
      setMessages(prev => {
        const filtered = prev.filter(msg => 
          !(msg.role === "user" && msg.content === messageToSend)
        )
        const userMessage: Message = {
          id: Date.now().toString(),
          role: "user",
          content: messageToSend || "Analyze my workout history and give me suggestions.",
          timestamp: new Date(),
        }
        return [...filtered, userMessage]
      })
    } else {
      // Check if message was already added during cooldown
      const messageAlreadyAdded = messages.some(msg => 
        msg.role === "user" && 
        msg.content === messageToSend && 
        Date.now() - msg.timestamp.getTime() < 5000 // Added within last 5 seconds
      )
      
      if (!messageAlreadyAdded) {
        const userMessage: Message = {
          id: Date.now().toString(),
          role: "user",
          content: messageToSend || "Analyze my workout history and give me suggestions.",
          timestamp: new Date(),
        }
        setMessages(prev => [...prev, userMessage])
      }
    }
    
    if (!skipCooldownCheck) {
      setInput("")
    }
    setIsLoading(true)
    lastRequestTimeRef.current = now

    try {
      // Use cached workout data or fetch if not loaded yet
      let dataToSend = workoutData
      if (!workoutDataLoaded) {
        setIsInitializing(true)
        dataToSend = await fetchWorkoutData()
        setWorkoutData(dataToSend)
        setWorkoutDataLoaded(true)
        setIsInitializing(false)
      }

      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        throw new Error("User not authenticated")
      }

      // Prepare conversation history (all messages except the current user message we just added)
      // The current message is the last one in the array, so we exclude it from history
      const conversationHistory = messages.slice(0, -1).map(msg => ({
        role: msg.role,
        content: msg.content
      }))
      const currentMessage = messageToSend || "Analyze my workout history and give me suggestions."

      // Get suggestions from API with all workout data, conversation history, and current message
      const response = await api.getWorkoutSuggestions(user.id, dataToSend, conversationHistory, currentMessage)

      if (response.success && response.data) {
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: response.data.suggestions,
          timestamp: new Date(),
        }
        setMessages(prev => [...prev, assistantMessage])
      } else {
        // Check for specific error types
        const errorText = response.error || "Failed to get suggestions"
        const errorDetails = (response as any).details || ""
        
        if (errorText.includes("OpenAI API key not configured") || errorText.includes("API key")) {
          throw new Error("OPENAI_API_KEY_ERROR")
        } else if (errorText.includes("rate limit") || errorText.includes("Rate limit")) {
          throw new Error("RATE_LIMIT_ERROR")
        } else if (errorText.includes("Invalid OpenAI API key") || errorText.includes("401")) {
          throw new Error("INVALID_API_KEY_ERROR")
        }
        throw new Error(errorText + (errorDetails ? `: ${errorDetails}` : ""))
      }
    } catch (error) {
      console.error("Error getting workout suggestions:", error)
      
      let errorContent = "Sorry, I'm having trouble generating suggestions right now. Please try again later."
      
      if (error instanceof Error) {
        if (error.message === "OPENAI_API_KEY_ERROR" || error.message.includes("Gemini API key") || error.message.includes("Google Gemini")) {
          errorContent = "The workout coach feature requires a Google Gemini API key to be configured on the server. Please contact the administrator or check the backend configuration.\n\nTo set this up:\n1. Get an API key from https://makersuite.google.com/app/apikey\n2. Add GOOGLE_GEMINI_API_KEY=your_key_here to the .env file in the project root\n3. Restart the backend server"
        } else if (error.message === "RATE_LIMIT_ERROR") {
          // Increase cooldown after hitting rate limit
          requestCooldownRef.current = 30000 // 30 seconds cooldown after rate limit (Gemini has better limits)
          lastRequestTimeRef.current = Date.now()
          setRateLimitCooldown(30)
          
          errorContent = "⚠️ Rate Limit Exceeded\n\nGoogle Gemini free tier has rate limits. Please wait about 30 seconds before trying again.\n\n💡 Tip: The chatbot will automatically prevent requests that are too frequent to help stay within limits."
          
          // Start countdown timer
          const interval = setInterval(() => {
            const newNow = Date.now()
            const newTimeSinceLastRequest = newNow - lastRequestTimeRef.current
            const newRemaining = Math.ceil((requestCooldownRef.current - newTimeSinceLastRequest) / 1000)
            
            if (newRemaining <= 0) {
              clearInterval(interval)
              setRateLimitCooldown(null)
            } else {
              setRateLimitCooldown(newRemaining)
            }
          }, 1000)
          
          setTimeout(() => clearInterval(interval), requestCooldownRef.current)
        } else if (error.message === "INVALID_API_KEY_ERROR") {
          errorContent = "The Google Gemini API key appears to be invalid or expired. Please check your .env file and ensure the key is correct."
        } else if (error.message.includes("rate limit") || error.message.includes("Rate limit")) {
          errorContent = "⚠️ Rate Limit Exceeded\n\nI've hit the OpenAI API rate limit. Please try again in a few minutes."
        }
      }
      
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: errorContent,
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !isLoading) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  if (!isOpen) {
    return (
      <div className="fixed bottom-24 right-4 z-50">
        <Button
          onClick={() => setIsOpen(true)}
          className="rounded-full w-14 h-14 shadow-lg bg-accent text-accent-foreground hover:bg-accent/90"
          aria-label="Open workout chatbot"
        >
          <MessageCircle size={24} />
        </Button>
      </div>
    )
  }

  return (
    <div className="fixed bottom-24 right-4 z-50 w-[90vw] max-w-[400px] h-[600px] flex flex-col">
      <Card className="flex flex-col h-full shadow-2xl rounded-2xl border-0">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border/30 bg-secondary/50 rounded-t-2xl">
          <div className="flex items-center gap-2 flex-1">
            <Bot size={20} className="text-accent" />
            <div className="flex flex-col">
              <h3 className="font-semibold text-foreground">Workout Coach</h3>
              {workoutDataLoaded && workoutData.length > 0 && (
                <div className="text-xs text-muted-foreground">
                  {workoutData.length} workout{workoutData.length !== 1 ? 's' : ''} loaded
                </div>
              )}
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setIsOpen(false)
              onClose?.()
            }}
            className="h-8 w-8 p-0"
            aria-label="Close chatbot"
          >
            <X size={16} />
          </Button>
        </div>

        {/* Messages */}
        <CardContent className="flex-1 overflow-y-auto p-4 space-y-4 bg-background">
          {messages.length === 0 && !isLoading && (
            <div className="text-center text-sm text-muted-foreground py-8">
              <Bot size={32} className="mx-auto mb-2 text-muted-foreground/50" />
              <p>Hi! I'm your workout coach.</p>
              <p className="mt-1">Ask me to analyze your workout history and get personalized suggestions!</p>
            </div>
          )}

          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {message.role === "assistant" && (
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center">
                  <Bot size={16} className="text-accent" />
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${
                  message.role === "user"
                    ? "bg-accent text-accent-foreground"
                    : "bg-secondary text-foreground"
                }`}
              >
                <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
              </div>
              {message.role === "user" && (
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
                  <User size={16} className="text-foreground" />
                </div>
              )}
            </div>
          ))}

          {isInitializing && (
            <div className="flex gap-3 justify-start">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center">
                <Bot size={16} className="text-accent" />
              </div>
              <div className="bg-secondary rounded-2xl px-4 py-2.5">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 size={14} className="animate-spin" />
                  <p>Analyzing your workout history...</p>
                </div>
              </div>
            </div>
          )}

          {isLoading && !isInitializing && (
            <div className="flex gap-3 justify-start">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center">
                <Bot size={16} className="text-accent" />
              </div>
              <div className="bg-secondary rounded-2xl px-4 py-2.5">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 size={14} className="animate-spin" />
                  <p>Thinking...</p>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </CardContent>

        {/* Input */}
        <div className="p-4 border-t border-border/30 bg-secondary/30 rounded-b-2xl">
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask for workout suggestions..."
              disabled={isLoading || isInitializing}
              className="flex-1 rounded-2xl bg-background border-0 focus:ring-2 focus:ring-accent"
            />
            <Button
              onClick={() => handleSendMessage()}
              disabled={isLoading || isInitializing || !input.trim()}
              className="rounded-2xl bg-accent text-accent-foreground hover:bg-accent/90 min-w-[44px] h-10 disabled:opacity-50"
              aria-label="Send message"
              title="Send message"
            >
              {isLoading || isInitializing ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Send size={18} />
              )}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}


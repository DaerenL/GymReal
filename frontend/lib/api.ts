/**
 * API client for backend communication
 */
// Detect if we're on a phone/network access and use the computer's IP
const getApiUrl = () => {
  // If explicitly set, use that
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL
  }
  
  // If running in browser, detect the hostname
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname
    // If accessing via IP address (not localhost), use that IP for backend
    if (hostname !== 'localhost' && hostname !== '127.0.0.1') {
      return `http://${hostname}:3001`
    }
  }
  
  // Default to localhost for development
  return 'http://localhost:3001'
}

const API_URL = getApiUrl()

interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  details?: string
}

class ApiClient {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      })

      const data = await response.json()

      if (!response.ok) {
        return {
          success: false,
          error: data.error || data.message || 'Request failed',
          details: data.details || undefined,
        }
      }

      return {
        success: true,
        data: data as T,
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error',
      }
    }
  }

  // Authentication methods
  async signUp(email: string, password: string, metadata?: {
    username?: string
    displayName?: string
    bio?: string
    avatarUrl?: string
  }) {
    return this.request<{ user: { id: string; email: string } }>(
      '/api/auth/signup',
      {
        method: 'POST',
        body: JSON.stringify({ email, password, ...metadata }),
      }
    )
  }

  async signIn(email: string, password: string) {
    return this.request<{
      session: {
        access_token: string
        refresh_token: string
        expires_at: number
      }
    }>('/api/auth/signin', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  }

  async checkEmailExists(email: string) {
    return this.request<{ exists: boolean }>('/api/auth/check-email', {
      method: 'POST',
      body: JSON.stringify({ email }),
    })
  }

  async resetPassword(email: string) {
    return this.request<{ message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    })
  }

  async verifySession(token: string) {
    return this.request<{ user: { id: string; email: string } }>(
      '/api/auth/verify',
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    )
  }

  async healthCheck() {
    return this.request<{ status: string; timestamp: string }>('/health')
  }

  async getWorkoutSuggestions(userId: string, workoutData: any[], conversationHistory?: Array<{ role: 'user' | 'assistant', content: string }>, currentMessage?: string) {
    return this.request<{ suggestions: string }>('/api/workouts/chat', {
      method: 'POST',
      body: JSON.stringify({ userId, workoutData, conversationHistory, currentMessage }),
    })
  }
}

export const api = new ApiClient()


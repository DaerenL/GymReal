/**
 * API client for backend communication
 */
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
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
          error: data.error || 'Request failed',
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
}

export const api = new ApiClient()


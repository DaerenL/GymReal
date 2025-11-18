/**
 * Simple cache utility for user data and posts
 * Uses localStorage with expiration
 */

interface CacheEntry<T> {
  data: T
  timestamp: number
  expiresIn: number // milliseconds
}

const CACHE_KEYS = {
  USER_PROFILE: 'gymreal_user_profile',
  USER_STREAK: 'gymreal_user_streak',
  USER_POSTS: 'gymreal_user_posts',
  USER_POSTS_WEEK: 'gymreal_user_posts_week',
} as const

const CACHE_DURATION = {
  PROFILE: 5 * 60 * 1000, // 5 minutes
  STREAK: 2 * 60 * 1000, // 2 minutes
  POSTS: 1 * 60 * 1000, // 1 minute
} as const

class Cache {
  private getKey(key: string, userId?: string): string {
    return userId ? `${key}_${userId}` : key
  }

  set<T>(key: string, data: T, expiresIn: number, userId?: string): void {
    try {
      const entry: CacheEntry<T> = {
        data,
        timestamp: Date.now(),
        expiresIn,
      }
      const storageKey = this.getKey(key, userId)
      localStorage.setItem(storageKey, JSON.stringify(entry))
    } catch (error) {
      console.warn('Cache set failed:', error)
    }
  }

  get<T>(key: string, userId?: string): T | null {
    try {
      const storageKey = this.getKey(key, userId)
      const item = localStorage.getItem(storageKey)
      if (!item) return null

      const entry: CacheEntry<T> = JSON.parse(item)
      const now = Date.now()
      const age = now - entry.timestamp

      if (age > entry.expiresIn) {
        // Expired, remove it
        localStorage.removeItem(storageKey)
        return null
      }

      return entry.data
    } catch (error) {
      console.warn('Cache get failed:', error)
      return null
    }
  }

  clear(key: string, userId?: string): void {
    try {
      const storageKey = this.getKey(key, userId)
      localStorage.removeItem(storageKey)
    } catch (error) {
      console.warn('Cache clear failed:', error)
    }
  }

  clearAll(userId?: string): void {
    try {
      if (userId) {
        // Clear all user-specific cache
        Object.values(CACHE_KEYS).forEach((key) => {
          this.clear(key, userId)
        })
      } else {
        // Clear all cache
        Object.values(CACHE_KEYS).forEach((key) => {
          const keys = Object.keys(localStorage)
          keys.forEach((storageKey) => {
            if (storageKey.startsWith(key)) {
              localStorage.removeItem(storageKey)
            }
          })
        })
      }
    } catch (error) {
      console.warn('Cache clearAll failed:', error)
    }
  }

  // Convenience methods for specific data types
  setProfile(userId: string, profile: any): void {
    this.set(CACHE_KEYS.USER_PROFILE, profile, CACHE_DURATION.PROFILE, userId)
  }

  getProfile(userId: string): any | null {
    return this.get(CACHE_KEYS.USER_PROFILE, userId)
  }

  setStreak(userId: string, streak: any): void {
    this.set(CACHE_KEYS.USER_STREAK, streak, CACHE_DURATION.STREAK, userId)
  }

  getStreak(userId: string): any | null {
    return this.get(CACHE_KEYS.USER_STREAK, userId)
  }

  setUserPosts(userId: string, posts: any[]): void {
    this.set(CACHE_KEYS.USER_POSTS, posts, CACHE_DURATION.POSTS, userId)
  }

  getUserPosts(userId: string): any[] | null {
    return this.get(CACHE_KEYS.USER_POSTS, userId)
  }
}

export const cache = new Cache()
export { CACHE_KEYS, CACHE_DURATION }


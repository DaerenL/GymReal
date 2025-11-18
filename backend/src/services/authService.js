import { supabaseAdmin } from '../../config/supabase.js'

/**
 * Authentication service for handling user authentication operations
 */
export class AuthService {
  /**
   * Create a new user account
   * @param {string} email - User email
   * @param {string} password - User password
   * @param {Object} metadata - Additional user metadata
   * @returns {Promise<{user: Object|null, error: Error|null}>}
   */
  static async signUp(email, password, metadata = {}) {
    try {
      console.log('AuthService.signUp called with email:', email)
      
      const { data, error } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true, // Auto-confirm for MVP
        user_metadata: metadata
      })

      if (error) {
        console.error('Supabase createUser error:', error)
        return { user: null, error }
      }

      console.log('User created successfully:', data.user?.id)

      // Create profile for the new user
      if (data.user) {
        const profileResult = await this.createUserProfile(data.user.id, metadata)
        if (profileResult.error) {
          console.error('Error creating profile:', profileResult.error)
          console.error('Profile error details:', JSON.stringify(profileResult.error, null, 2))
          // Return error so signup fails if profile creation fails
          return { user: null, error: new Error(`Failed to create profile: ${profileResult.error.message || profileResult.error}`) }
        } else {
          console.log('Profile created successfully')
        }
      }

      return { user: data.user, error: null }
    } catch (error) {
      console.error('AuthService.signUp exception:', error)
      return { user: null, error }
    }
  }

  /**
   * Sign in a user (returns session token)
   * Note: This should be called from the frontend with the anon key client
   * This is a helper for backend operations
   * @param {string} email - User email
   * @param {string} password - User password
   * @returns {Promise<{session: Object|null, error: Error|null}>}
   */
  static async signIn(email, password) {
    try {
      const { data, error } = await supabaseAdmin.auth.signInWithPassword({
        email,
        password
      })

      if (error) {
        return { session: null, error }
      }

      return { session: data.session, error: null }
    } catch (error) {
      return { session: null, error }
    }
  }

  /**
   * Create user profile after signup
   * @param {string} userId - User UUID from auth
   * @param {Object} metadata - User metadata
   * @returns {Promise<{profile: Object|null, error: Error|null}>}
   */
  static async createUserProfile(userId, metadata = {}) {
    try {
      const username = metadata.username || `user_${userId.slice(0, 8)}`
      const displayName = metadata.displayName || username

      console.log('Creating profile for userId:', userId, 'username:', username)

      // Build insert object with camelCase column names (matching schema with quoted identifiers)
      const profileData = {
        userId,
        username,
        displayName,
        bio: metadata.bio || null,
        isPrivate: metadata.isPrivate || false
      }
      
      // Only include avatarUrl if it's provided
      if (metadata.avatarUrl) {
        profileData.avatarUrl = metadata.avatarUrl
      }

      const { data, error } = await supabaseAdmin
        .from('profiles')
        .insert(profileData)
        .select()
        .single()

      if (error) {
        console.error('Profile insert error:', error)
        console.error('Error code:', error.code)
        console.error('Error message:', error.message)
        console.error('Error details:', error.details)
        return { profile: null, error }
      }

      console.log('Profile inserted successfully:', data?.userId)

      // Initialize streak record
      const { error: streakError } = await supabaseAdmin
        .from('streaks')
        .insert({
          userId,
          currentStreak: 0,
          longestStreak: 0,
          lastPostDate: null
        })

      if (streakError) {
        console.error('Streak insert error:', streakError)
        // Don't fail profile creation if streak fails, but log it
      } else {
        console.log('Streak initialized successfully')
      }

      return { profile: data, error: null }
    } catch (error) {
      console.error('createUserProfile exception:', error)
      return { profile: null, error }
    }
  }

  /**
   * Get user by ID
   * @param {string} userId - User UUID
   * @returns {Promise<{user: Object|null, error: Error|null}>}
   */
  static async getUserById(userId) {
    try {
      const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId)

      if (error) {
        return { user: null, error }
      }

      return { user: data.user, error: null }
    } catch (error) {
      return { user: null, error }
    }
  }

  /**
   * Check if email exists in the system
   * @param {string} email - User email
   * @returns {Promise<{exists: boolean, error: Error|null}>}
   */
  static async checkEmailExists(email) {
    try {
      // Use admin API to list users and check if email exists
      const { data, error } = await supabaseAdmin.auth.admin.listUsers()
      
      if (error) {
        return { exists: false, error }
      }

      // Check if any user has this email
      const emailExists = data.users.some(user => user.email === email)
      
      return { exists: emailExists, error: null }
    } catch (error) {
      return { exists: false, error }
    }
  }

  /**
   * Reset password (sends reset email)
   * @param {string} email - User email
   * @returns {Promise<{success: boolean, error: Error|null}>}
   */
  static async resetPassword(email) {
    try {
      const { error } = await supabaseAdmin.auth.resetPasswordForEmail(email, {
        redirectTo: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password`
      })

      if (error) {
        return { success: false, error }
      }

      return { success: true, error: null }
    } catch (error) {
      return { success: false, error }
    }
  }

  /**
   * Verify session token
   * @param {string} token - Session access token
   * @returns {Promise<{user: Object|null, error: Error|null}>}
   */
  static async verifySession(token) {
    try {
      const { data, error } = await supabaseAdmin.auth.getUser(token)

      if (error) {
        return { user: null, error }
      }

      return { user: data.user, error: null }
    } catch (error) {
      return { user: null, error }
    }
  }
}


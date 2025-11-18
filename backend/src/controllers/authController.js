import { AuthService } from '../services/authService.js'

/**
 * Authentication controller for handling HTTP requests
 */
export class AuthController {
  /**
   * Handle user signup
   */
  static async signUp(req, res) {
    try {
      console.log('AuthController.signUp called')
      console.log('Request body:', { email: req.body.email, hasPassword: !!req.body.password })
      
      const { email, password, username, displayName, bio, avatarUrl } = req.body

      if (!email || !password) {
        console.log('Validation failed: missing email or password')
        return res.status(400).json({
          success: false,
          error: 'Email and password are required'
        })
      }

      const metadata = {
        username,
        displayName,
        bio,
        avatarUrl
      }

      const { user, error } = await AuthService.signUp(email, password, metadata)

      if (error) {
        console.error('AuthService.signUp returned error:', error)
        return res.status(400).json({
          success: false,
          error: error.message || 'Failed to create account'
        })
      }

      console.log('Signup successful, user ID:', user?.id)
      res.status(201).json({
        success: true,
        user: {
          id: user.id,
          email: user.email
        }
      })
    } catch (error) {
      console.error('AuthController.signUp exception:', error)
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      })
    }
  }

  /**
   * Handle user signin
   * Note: For Supabase, signin should typically be done client-side
   * This endpoint is provided for backend operations if needed
   */
  static async signIn(req, res) {
    try {
      const { email, password } = req.body

      if (!email || !password) {
        return res.status(400).json({
          success: false,
          error: 'Email and password are required'
        })
      }

      const { session, error } = await AuthService.signIn(email, password)

      if (error) {
        return res.status(401).json({
          success: false,
          error: error.message || 'Invalid credentials'
        })
      }

      res.json({
        success: true,
        session: {
          access_token: session.access_token,
          refresh_token: session.refresh_token,
          expires_at: session.expires_at
        }
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      })
    }
  }

  /**
   * Check if email exists
   */
  static async checkEmailExists(req, res) {
    try {
      const { email } = req.body

      if (!email) {
        return res.status(400).json({
          success: false,
          error: 'Email is required'
        })
      }

      const { exists, error } = await AuthService.checkEmailExists(email)

      if (error) {
        return res.status(500).json({
          success: false,
          error: 'Failed to check email'
        })
      }

      res.json({
        success: true,
        exists: exists
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      })
    }
  }

  /**
   * Handle password reset request
   */
  static async resetPassword(req, res) {
    try {
      const { email } = req.body

      if (!email) {
        return res.status(400).json({
          success: false,
          error: 'Email is required'
        })
      }

      // First check if email exists
      const { exists, error: checkError } = await AuthService.checkEmailExists(email)
      
      if (checkError) {
        return res.status(500).json({
          success: false,
          error: 'Failed to verify email'
        })
      }

      if (!exists) {
        return res.status(400).json({
          success: false,
          error: 'No account found with this email address'
        })
      }

      const { success, error } = await AuthService.resetPassword(email)

      if (error) {
        return res.status(400).json({
          success: false,
          error: error.message || 'Failed to send reset email'
        })
      }

      res.json({
        success: true,
        message: 'Password reset email sent'
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      })
    }
  }

  /**
   * Verify session token
   */
  static async verifySession(req, res) {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '')

      if (!token) {
        return res.status(401).json({
          success: false,
          error: 'No token provided'
        })
      }

      const { user, error } = await AuthService.verifySession(token)

      if (error) {
        return res.status(401).json({
          success: false,
          error: 'Invalid token'
        })
      }

      res.json({
        success: true,
        user: {
          id: user.id,
          email: user.email
        }
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      })
    }
  }
}


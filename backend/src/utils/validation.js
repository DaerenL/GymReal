/**
 * Validation utilities
 */

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean}
 */
export const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

/**
 * Validate password strength
 * @param {string} password - Password to validate
 * @returns {{valid: boolean, message: string}}
 */
export const validatePassword = (password) => {
  if (!password) {
    return { valid: false, message: 'Password is required' }
  }

  if (password.length < 6) {
    return { valid: false, message: 'Password must be at least 6 characters' }
  }

  return { valid: true, message: '' }
}

/**
 * Validate username format
 * @param {string} username - Username to validate
 * @returns {{valid: boolean, message: string}}
 */
export const validateUsername = (username) => {
  if (!username) {
    return { valid: false, message: 'Username is required' }
  }

  if (username.length < 3) {
    return { valid: false, message: 'Username must be at least 3 characters' }
  }

  if (username.length > 30) {
    return { valid: false, message: 'Username must be less than 30 characters' }
  }

  const usernameRegex = /^[a-zA-Z0-9_]+$/
  if (!usernameRegex.test(username)) {
    return { valid: false, message: 'Username can only contain letters, numbers, and underscores' }
  }

  return { valid: true, message: '' }
}


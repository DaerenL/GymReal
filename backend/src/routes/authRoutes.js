import express from 'express'
import { AuthController } from '../controllers/authController.js'

const router = express.Router()

/**
 * Authentication routes
 */
router.post('/signup', AuthController.signUp)
router.post('/signin', AuthController.signIn)
router.post('/check-email', AuthController.checkEmailExists)
router.post('/reset-password', AuthController.resetPassword)
router.get('/verify', AuthController.verifySession)

export default router


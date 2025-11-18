"use client"

import { useState } from "react"
import { ArrowLeft, Loader2, Mail } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { supabase } from "@/lib/supabase"
import { api } from "@/lib/api"

interface ForgotPasswordScreenProps {
  onBack: () => void
  onEmailSent?: (email: string) => void
}

export default function ForgotPasswordScreen({ onBack, onEmailSent }: ForgotPasswordScreenProps) {
  const [email, setEmail] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)

  const checkEmailExists = async (email: string): Promise<boolean> => {
    try {
      // Use backend API to check if email exists
      const result = await api.checkEmailExists(email)
      
      if (!result.success) {
        console.error('Error checking email:', result.error)
        return false
      }

      return result.data?.exists || false
    } catch (err) {
      console.error('Error checking email:', err)
      return false
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccess(false)

    if (!email.trim()) {
      setError("Please enter your email address")
      return
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      setError("Please enter a valid email address")
      return
    }

    setIsLoading(true)

    try {
      // First, check if email exists using backend API
      const emailExists = await checkEmailExists(email)
      
      if (!emailExists) {
        setError("No account found with this email address. Please check your email and try again.")
        setIsLoading(false)
        return
      }

      // Email exists, send reset link using backend API
      const result = await api.resetPassword(email)

      if (!result.success) {
        setError(result.error || "Failed to send reset email. Please try again.")
        setIsLoading(false)
        return
      }

      // Success - show success message
      setSuccess(true)
      onEmailSent?.(email)
    } catch (err) {
      console.error('Error sending reset email:', err)
      setError("An error occurred. Please try again.")
      setIsLoading(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen w-full max-w-[390px] mx-auto bg-background flex flex-col">
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
          {/* Header */}
          <div className="w-full mb-8">
            <button
              onClick={onBack}
              className="p-2 hover:bg-secondary rounded-xl transition-colors mb-4"
              aria-label="Back"
            >
              <ArrowLeft size={24} className="text-foreground" />
            </button>
          </div>

          {/* Success Icon */}
          <div className="w-20 h-20 bg-accent/20 rounded-full flex items-center justify-center mb-6">
            <Mail size={40} className="text-accent" />
          </div>

          {/* Success Message */}
          <h1 className="text-3xl font-bold text-foreground mb-4 text-center">
            Check Your Email
          </h1>
          <p className="text-muted-foreground text-center mb-8 text-sm leading-relaxed">
            We've sent a password reset link to <span className="font-semibold text-foreground">{email}</span>
          </p>
          <p className="text-muted-foreground text-center mb-8 text-xs">
            Click the link in the email to reset your password. If you don't see it, check your spam folder.
          </p>

          {/* Back to Login Button */}
          <Button
            onClick={onBack}
            className="w-full h-12 rounded-2xl bg-accent text-accent-foreground font-bold text-base hover:bg-accent/90"
          >
            Back to Login
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen w-full max-w-[390px] mx-auto bg-background flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
        {/* Header */}
        <div className="w-full mb-8">
          <button
            onClick={onBack}
            className="p-2 hover:bg-secondary rounded-xl transition-colors mb-4"
            aria-label="Back"
          >
            <ArrowLeft size={24} className="text-foreground" />
          </button>
        </div>

        {/* Heading */}
        <h1 className="text-3xl font-bold text-foreground mb-2 text-center text-balance">
          Forgot Password?
        </h1>
        <p className="text-muted-foreground text-center mb-8 text-sm">
          Enter your email address and we'll send you a link to reset your password.
        </p>

        {/* Error Message */}
        {error && (
          <div className="w-full bg-destructive/10 border border-destructive/30 rounded-xl px-4 py-3 mb-6">
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="w-full space-y-5">
          {/* Email Input */}
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium text-foreground block">
              Email
            </label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              className="h-12 rounded-2xl bg-secondary text-foreground placeholder:text-muted-foreground border-0 focus:ring-2 focus:ring-accent"
            />
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={isLoading}
            className="w-full h-12 rounded-2xl bg-accent text-accent-foreground font-bold text-base hover:bg-accent/90 disabled:opacity-50 transition-all duration-300 mt-8"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <Loader2 size={20} className="animate-spin" />
                Sending...
              </span>
            ) : (
              <span>Send Reset Link</span>
            )}
          </Button>
        </form>
      </div>
    </div>
  )
}


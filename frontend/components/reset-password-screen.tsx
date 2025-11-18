"use client"

import { useState, useEffect } from "react"
import { ArrowLeft, Loader2, Eye, EyeOff, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { supabase } from "@/lib/supabase"

interface ResetPasswordScreenProps {
  onBack: () => void
  onSuccess?: () => void
}

export default function ResetPasswordScreen({ onBack, onSuccess }: ResetPasswordScreenProps) {
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)
  const [isValidSession, setIsValidSession] = useState(false)

  useEffect(() => {
    // Check if we have a valid password reset session
    async function checkSession() {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (session) {
          setIsValidSession(true)
        } else {
          // Check URL hash for password reset token
          const hashParams = new URLSearchParams(window.location.hash.substring(1))
          const accessToken = hashParams.get('access_token')
          const type = hashParams.get('type')
          
          if (accessToken && type === 'recovery') {
            // Set the session from the recovery token
            const { error: sessionError } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: hashParams.get('refresh_token') || ''
            })
            
            if (!sessionError) {
              setIsValidSession(true)
              // Clear the hash from URL for security
              window.history.replaceState(null, '', window.location.pathname)
            } else {
              setError("Invalid or expired reset link. Please request a new one.")
            }
          } else {
            setError("Invalid reset link. Please request a new password reset.")
          }
        }
      } catch (err) {
        console.error('Error checking session:', err)
        setError("An error occurred. Please try again.")
      }
    }

    checkSession()
  }, [])

  const validatePassword = (pwd: string): string | null => {
    if (pwd.length < 6) {
      return "Password must be at least 6 characters long"
    }
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    // Validate passwords
    const passwordError = validatePassword(password)
    if (passwordError) {
      setError(passwordError)
      return
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match")
      return
    }

    setIsLoading(true)

    try {
      // Update password using Supabase
      const { error: updateError } = await supabase.auth.updateUser({
        password: password
      })

      if (updateError) {
        setError(updateError.message || "Failed to update password")
        setIsLoading(false)
        return
      }

      // Success - sign out the user after password reset
      await supabase.auth.signOut()
      
      setSuccess(true)
      onSuccess?.()
      
      // Redirect to login after 2 seconds
      setTimeout(() => {
        onBack()
      }, 2000)
    } catch (err) {
      console.error('Error updating password:', err)
      setError("An error occurred. Please try again.")
      setIsLoading(false)
    }
  }

  if (!isValidSession && !error) {
    return (
      <div className="min-h-screen w-full max-w-[390px] mx-auto bg-background flex flex-col">
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
          <Loader2 className="w-8 h-8 animate-spin text-accent mb-4" />
          <p className="text-muted-foreground text-center">Verifying reset link...</p>
        </div>
      </div>
    )
  }

  if (success) {
    return (
      <div className="min-h-screen w-full max-w-[390px] mx-auto bg-background flex flex-col">
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
          {/* Success Icon */}
          <div className="w-20 h-20 bg-accent/20 rounded-full flex items-center justify-center mb-6">
            <CheckCircle2 size={40} className="text-accent" />
          </div>

          {/* Success Message */}
          <h1 className="text-3xl font-bold text-foreground mb-4 text-center">
            Password Reset!
          </h1>
          <p className="text-muted-foreground text-center mb-8 text-sm">
            Your password has been successfully updated. Redirecting to login...
          </p>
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
          Reset Password
        </h1>
        <p className="text-muted-foreground text-center mb-8 text-sm">
          Enter your new password below.
        </p>

        {/* Error Message */}
        {error && (
          <div className="w-full bg-destructive/10 border border-destructive/30 rounded-xl px-4 py-3 mb-6">
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="w-full space-y-5">
          {/* New Password Input */}
          <div className="space-y-2">
            <label htmlFor="password" className="text-sm font-medium text-foreground block">
              New Password
            </label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                className="h-12 rounded-2xl bg-secondary text-foreground placeholder:text-muted-foreground border-0 focus:ring-2 focus:ring-accent pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                disabled={isLoading}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">Must be at least 6 characters</p>
          </div>

          {/* Confirm Password Input */}
          <div className="space-y-2">
            <label htmlFor="confirmPassword" className="text-sm font-medium text-foreground block">
              Confirm Password
            </label>
            <div className="relative">
              <Input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={isLoading}
                className="h-12 rounded-2xl bg-secondary text-foreground placeholder:text-muted-foreground border-0 focus:ring-2 focus:ring-accent pr-12"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                disabled={isLoading}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
              >
                {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={isLoading || !isValidSession}
            className="w-full h-12 rounded-2xl bg-accent text-accent-foreground font-bold text-base hover:bg-accent/90 disabled:opacity-50 transition-all duration-300 mt-8"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <Loader2 size={20} className="animate-spin" />
                Updating...
              </span>
            ) : (
              <span>Reset Password</span>
            )}
          </Button>
        </form>
      </div>
    </div>
  )
}


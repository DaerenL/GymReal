"use client"

import type React from "react"

import { useState } from "react"
import { Loader2, Eye, EyeOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { supabase } from "@/lib/supabase"
import { api } from "@/lib/api"

interface LoginFormProps {
  onLoginSuccess: () => void
  onNavigateToRegister?: () => void
}

export default function LoginForm({ onLoginSuccess, onNavigateToRegister }: LoginFormProps) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      if (!email || !password) {
        setError("Please fill in all fields")
        setIsLoading(false)
        return
      }

      // Sign in existing user via backend API
      const result = await api.signIn(email, password)

      if (!result.success || !result.data) {
        setError(result.error || "Invalid email or password")
        setIsLoading(false)
        return
      }

      // Backend returns session tokens, set them in Supabase client
      const { session } = result.data
      if (session) {
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: session.access_token,
          refresh_token: session.refresh_token
        })

        if (sessionError) {
          // Fallback: try direct Supabase sign in
          const { error: directSignInError } = await supabase.auth.signInWithPassword({
            email,
            password
          })

          if (directSignInError) {
            setError(directSignInError.message || "Failed to sign in")
            setIsLoading(false)
            return
          }
        }
      } else {
        // Fallback: use Supabase directly if backend doesn't return session
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password
        })

        if (signInError) {
          setError(signInError.message || "Invalid email or password")
          setIsLoading(false)
          return
        }
      }

      // Successfully signed in
      onLoginSuccess()
    } catch (err) {
      setError("An unexpected error occurred. Please try again.")
      setIsLoading(false)
      console.error("Auth error:", err)
    }
  }

  return (
    <div className="min-h-screen w-full max-w-[390px] mx-auto bg-background flex flex-col">
      {/* Safe area padding and header spacing */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
        {/* Logo Section */}
        <div className="mb-12 mt-8">
          <div className="w-16 h-16 bg-accent rounded-2xl flex items-center justify-center shadow-lg">
            <div className="text-2xl font-bold text-accent-foreground">●</div>
          </div>
        </div>

        {/* Heading */}
        <h1 className="text-4xl font-bold text-foreground mb-2 text-center text-balance">
          Welcome Back
        </h1>
        <p className="text-muted-foreground text-center mb-12 text-sm">
          Sign in to continue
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

          {/* Password Input */}
          <div className="space-y-2">
            <label htmlFor="password" className="text-sm font-medium text-foreground block">
              Password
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
          </div>

          {/* Forgot Password Link */}
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={async () => {
                if (!email) {
                  setError("Please enter your email address first")
                  return
                }
                try {
                  // Use backend API for password reset
                  const result = await api.resetPassword(email)
                  if (!result.success) {
                    setError(result.error || "Failed to send reset email")
                  } else {
                    setError("")
                    alert("Password reset email sent! Check your inbox.")
                  }
                } catch (err) {
                  setError("Failed to send reset email")
                }
              }}
              className="text-xs text-accent hover:text-accent/80 transition-colors"
            >
              Forgot Password?
            </button>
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
                Signing In...
              </span>
            ) : (
              <span>Sign In</span>
            )}
          </Button>
        </form>

        {/* Navigate to Register */}
        <div className="mt-8 text-center">
          <p className="text-muted-foreground text-sm">
            Don't have an account?{" "}
            <button
              type="button"
              onClick={() => {
                onNavigateToRegister?.()
              }}
              className="text-accent hover:text-accent/80 font-semibold transition-colors"
            >
              Create Account
            </button>
          </p>
        </div>
      </div>

      {/* Bottom safe area */}
      <div className="h-6 bg-background" />
    </div>
  )
}

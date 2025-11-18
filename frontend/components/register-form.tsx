"use client"

import type React from "react"

import { useState } from "react"
import { Loader2, Eye, EyeOff, Upload, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { supabase } from "@/lib/supabase"
import { api } from "@/lib/api"

interface RegisterFormProps {
  onRegisterSuccess: () => void
  onBackToLogin: () => void
}

export default function RegisterForm({ onRegisterSuccess, onBackToLogin }: RegisterFormProps) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [username, setUsername] = useState("")
  const [displayName, setDisplayName] = useState("")
  const [bio, setBio] = useState("")
  const [avatarUrl, setAvatarUrl] = useState("")
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string>("")
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setAvatarFile(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleRemoveAvatar = () => {
    setAvatarFile(null)
    setAvatarPreview("")
    setAvatarUrl("")
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      // Validation
      if (!email || !password || !username) {
        setError("Email, password, and username are required")
        setIsLoading(false)
        return
      }

      // Sign up new user via backend API with all metadata
      // Note: Avatar upload will be skipped - user can add it after logging in
      const result = await api.signUp(email, password, { 
        username,
        displayName: displayName || username,
        bio: bio || undefined,
        avatarUrl: undefined // Avatar will be added after user logs in
      })

      if (!result.success || !result.data) {
        setError(result.error || "Failed to create account")
        setIsLoading(false)
        return
      }

      // Account created successfully
      // If avatar was selected, we need to temporarily sign in to upload it
      if (avatarFile) {
        // Temporarily sign in to upload avatar
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password
        })

        if (!signInError) {
          try {
            // Get authenticated user
            const { data: { user: authUser } } = await supabase.auth.getUser()
            
            if (authUser) {
              // Generate filename
              const fileExt = avatarFile.name.split('.').pop()?.toLowerCase() || 'jpg'
              const timestamp = Date.now()
              const randomStr = Math.random().toString(36).substring(2, 9)
              const fileName = `avatar-${timestamp}-${randomStr}.${fileExt}`
              const filePath = fileName

              // Upload avatar
              const { data: uploadData, error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(filePath, avatarFile, {
                  cacheControl: '3600',
                  upsert: false
                })

              if (!uploadError && uploadData) {
                // Get public URL
                const { data: { publicUrl } } = supabase.storage
                  .from('avatars')
                  .getPublicUrl(uploadData.path)
                
                // Update profile with avatar URL
                await supabase
                  .from('profiles')
                  .update({ avatarUrl: publicUrl })
                  .eq('userId', authUser.id)
              }
            }
          } catch (avatarErr) {
            console.error('Error uploading avatar:', avatarErr)
            // Continue even if avatar upload fails
          }
        }

        // Sign out after uploading avatar
        await supabase.auth.signOut()
      }

      // Redirect to login page immediately
      setIsLoading(false)
      setError("") // Clear any errors
      
      // Navigate back to login page
      onBackToLogin()
    } catch (err) {
      setError("An unexpected error occurred. Please try again.")
      setIsLoading(false)
      console.error("Registration error:", err)
    }
  }

  return (
    <div className="min-h-screen w-full max-w-[390px] mx-auto bg-background flex flex-col">
      {/* Safe area padding and header spacing */}
      <div className="flex-1 flex flex-col px-6 py-8 overflow-y-auto">
        {/* Logo Section */}
        <div className="mb-8 mt-4">
          <div className="w-16 h-16 bg-accent rounded-2xl flex items-center justify-center shadow-lg">
            <div className="text-2xl font-bold text-accent-foreground">●</div>
          </div>
        </div>

        {/* Heading */}
        <h1 className="text-4xl font-bold text-foreground mb-2 text-center text-balance">
          Create Account
        </h1>
        <p className="text-muted-foreground text-center mb-8 text-sm">
          Sign up to capture your reality
        </p>

        {/* Error Message */}
        {error && (
          <div className="w-full bg-destructive/10 border border-destructive/30 rounded-xl px-4 py-3 mb-6">
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="w-full space-y-5">
          {/* Avatar Upload */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground block">
              Profile Picture (Optional)
            </label>
            <div className="flex items-center gap-4">
              {avatarPreview ? (
                <div className="relative">
                  <img
                    src={avatarPreview}
                    alt="Avatar preview"
                    className="w-20 h-20 rounded-2xl object-cover border-2 border-border"
                  />
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1 hover:bg-destructive/90"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <label className="cursor-pointer">
                  <div className="w-20 h-20 rounded-2xl bg-secondary border-2 border-dashed border-muted-foreground/30 flex items-center justify-center hover:border-accent transition-colors">
                    <Upload size={24} className="text-muted-foreground" />
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="hidden"
                    disabled={isLoading}
                  />
                </label>
              )}
              <div className="flex-1">
                <p className="text-xs text-muted-foreground">
                  Upload a profile picture to personalize your account
                </p>
              </div>
            </div>
          </div>

          {/* Username Input */}
          <div className="space-y-2">
            <label htmlFor="username" className="text-sm font-medium text-foreground block">
              Username <span className="text-destructive">*</span>
            </label>
            <Input
              id="username"
              type="text"
              placeholder="johndoe"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={isLoading}
              className="h-12 rounded-2xl bg-secondary text-foreground placeholder:text-muted-foreground border-0 focus:ring-2 focus:ring-accent"
            />
          </div>

          {/* Display Name Input */}
          <div className="space-y-2">
            <label htmlFor="displayName" className="text-sm font-medium text-foreground block">
              Display Name
            </label>
            <Input
              id="displayName"
              type="text"
              placeholder="John Doe"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              disabled={isLoading}
              className="h-12 rounded-2xl bg-secondary text-foreground placeholder:text-muted-foreground border-0 focus:ring-2 focus:ring-accent"
            />
            <p className="text-xs text-muted-foreground">
              If left empty, your username will be used
            </p>
          </div>

          {/* Email Input */}
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium text-foreground block">
              Email <span className="text-destructive">*</span>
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
              Password <span className="text-destructive">*</span>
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

          {/* Bio Input */}
          <div className="space-y-2">
            <label htmlFor="bio" className="text-sm font-medium text-foreground block">
              Bio
            </label>
            <Textarea
              id="bio"
              placeholder="Tell us about yourself..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              disabled={isLoading}
              className="min-h-[100px] rounded-2xl bg-secondary text-foreground placeholder:text-muted-foreground border-0 focus:ring-2 focus:ring-accent resize-none"
              maxLength={50}
            />
            <p className="text-xs text-muted-foreground">
              {bio.length}/50 characters
            </p>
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
                Creating Account...
              </span>
            ) : (
              <span>Create Account</span>
            )}
          </Button>
        </form>

        {/* Back to Login */}
        <div className="mt-8 text-center">
          <p className="text-muted-foreground text-sm">
            Already have an account?{" "}
            <button
              type="button"
              onClick={onBackToLogin}
              className="text-accent hover:text-accent/80 font-semibold transition-colors"
            >
              Sign In
            </button>
          </p>
        </div>
      </div>

      {/* Bottom safe area */}
      <div className="h-6 bg-background" />
    </div>
  )
}


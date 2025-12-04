"use client"

import { useState, useEffect, useCallback } from "react"
import LoginForm from "@/components/login-form"
import RegisterForm from "@/components/register-form"
import ForgotPasswordScreen from "@/components/forgot-password-screen"
import ResetPasswordScreen from "@/components/reset-password-screen"
import FeedScreen from "@/components/feed-screen"
import CaptureScreen from "@/components/capture-screen"
import CommentsScreen from "@/components/comments-screen"
import ProfileScreen from "@/components/profile-screen"
import EditProfileScreen from "@/components/edit-profile-screen"
import FollowersListScreen from "@/components/followers-list-screen"
import FollowingListScreen from "@/components/following-list-screen"
import UserProfileScreen from "@/components/user-profile-screen"
import PostConfirmationScreen from "@/components/post-confirmation-screen"
import WorkoutsScreen from "@/components/workouts-screen"
import { supabase } from "@/lib/supabase"
import { cache } from "@/lib/cache"

type Screen = "login" | "register" | "forgotPassword" | "resetPassword" | "feed" | "capture" | "comments" | "profile" | "editProfile" | "followers" | "following" | "userProfile" | "confirmation" | "workouts"

interface Post {
  id: string
  postId?: number
  avatar: string
  username: string
  image: string
  caption: string
  reactions?: number
  userReacted?: boolean
  time?: string
  locationName?: string | null
}

export default function Page() {
  const [currentScreen, setCurrentScreen] = useState<Screen>("login")
  const [hasPostedToday, setHasPostedToday] = useState(false)
  const [selectedPost, setSelectedPost] = useState<Post | null>(null)
  const [viewingUserId, setViewingUserId] = useState<string | null>(null)
  const [previousScreen, setPreviousScreen] = useState<Screen>("profile")
  const [isCheckingSession, setIsCheckingSession] = useState(true)

  const refreshHasPostedToday = useCallback(
    async (explicitUserId?: string) => {
      try {
        let userId = explicitUserId
        if (!userId) {
          const { data: { user } } = await supabase.auth.getUser()
          userId = user?.id
        }

        if (!userId) {
          setHasPostedToday(false)
          return
        }

        const today = new Date().toISOString().split("T")[0]
        const { count, error } = await supabase
          .from('posts')
          .select('postId', { count: 'exact', head: true })
          .eq('userId', userId)
          .eq('postDate', today)

        if (error) {
          console.error('Error checking today post:', error)
          return
        }

        setHasPostedToday((count ?? 0) > 0)
      } catch (err) {
        console.error('Error refreshing posted today state:', err)
      }
    },
    []
  )

  // Check for existing session on mount
  useEffect(() => {
    async function checkSession() {
      try {
        // Check for Spotify OAuth callback
        const searchParams = new URLSearchParams(window.location.search)
        const spotifyError = searchParams.get('spotify_error')
        const spotifyConnected = searchParams.get('spotify_connected')
        const screenParam = searchParams.get('screen')
        
        if (spotifyError || spotifyConnected || screenParam === 'profile') {
          // Navigate to profile screen to show Spotify connection status
          // Don't clean up URL here - let ProfileScreen handle it so it can read the params
          setCurrentScreen("profile")
        }
        
        // Check if this is a password reset link
        const hashParams = new URLSearchParams(window.location.hash.substring(1))
        const type = hashParams.get('type')
        
        if (type === 'recovery') {
          // This is a password reset link, navigate to reset password screen
          setCurrentScreen("resetPassword")
          setIsCheckingSession(false)
          return
        }

        const { data: { session }, error } = await supabase.auth.getSession()
        
        if (error) {
          console.error('Error checking session:', error)
          setIsCheckingSession(false)
          return
        }

        if (session?.user) {
          console.log('Existing session found, auto-logging in')
          // Only redirect to feed if we're not handling a Spotify callback
          if (!spotifyError && !spotifyConnected && screenParam !== 'profile') {
            setCurrentScreen("feed")
          }
          
          // Prefetch user profile data in the background for faster loading
          prefetchUserData(session.user.id)
          refreshHasPostedToday(session.user.id)
        } else {
          console.log('No existing session found')
        }
      } catch (err) {
        console.error('Error checking session:', err)
      } finally {
        setIsCheckingSession(false)
      }
    }

    checkSession()

    // Listen for auth state changes (login/logout)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('Auth state changed:', event, session ? 'session exists' : 'no session')
      
      if (event === 'SIGNED_IN' && session?.user) {
        setCurrentScreen("feed")
        // Prefetch user data when signing in
        prefetchUserData(session.user.id)
        refreshHasPostedToday(session.user.id)
      } else if (event === 'SIGNED_OUT') {
        // Clear cache on logout
        if (session?.user?.id) {
          cache.clearAll(session.user.id)
        }
        setCurrentScreen("login")
        setHasPostedToday(false)
        setSelectedPost(null)
      }
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const handleLoginSuccess = () => {
    // Switch to feed immediately - data will load via auth state change handler
    setCurrentScreen("feed")
    // Load data in background (non-blocking)
    setTimeout(() => refreshHasPostedToday(), 0)
  }

  const handleNavigateTo = (screen: Screen, post?: Post) => {
    if (screen === "comments" && post) {
      setSelectedPost(post)
    }
    setCurrentScreen(screen)
  }

  const handlePostSuccess = () => {
    setHasPostedToday(true)
    setCurrentScreen("confirmation")
  }

  const [mobilePhotoData, setMobilePhotoData] = useState<string | null>(null)

  const handleMobileCameraCapture = async (file: File) => {
    try {
      // Check if user has posted today
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        alert("You must be logged in to post")
        return
      }

      const today = new Date().toISOString().split("T")[0]
      const { count } = await supabase
        .from('posts')
        .select('postId', { count: 'exact', head: true })
        .eq('userId', user.id)
        .eq('postDate', today)

      if ((count ?? 0) > 0) {
        alert("You've already posted today!")
        return
      }

      // Convert file to data URL and navigate to capture screen
      const reader = new FileReader()
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string
        setMobilePhotoData(dataUrl)
        setCurrentScreen("capture")
      }
      reader.onerror = () => {
        alert("Failed to read image file")
      }
      reader.readAsDataURL(file)
    } catch (error) {
      console.error('Error processing mobile camera capture:', error)
      alert("An error occurred while processing your photo")
    }
  }

  const handleNavigation = (tab: string) => {
    if (tab === "feed") {
      setCurrentScreen("feed")
    } else if (tab === "capture") {
      setCurrentScreen("capture")
    } else if (tab === "workouts") {
      setCurrentScreen("workouts")
    } else if (tab === "profile") {
      setCurrentScreen("profile")
    }
  }

  const handleLogOut = async () => {
    // Get user ID before signing out to clear cache
    const { data: { user } } = await supabase.auth.getUser()
    if (user?.id) {
      cache.clearAll(user.id)
    }
    
    // Sign out from Supabase
    await supabase.auth.signOut()
    setCurrentScreen("login")
    setHasPostedToday(false)
    setSelectedPost(null)
  }

  const handleConfirmationComplete = () => {
    setCurrentScreen("feed")
  }

  useEffect(() => {
    if (currentScreen === "feed") {
      refreshHasPostedToday()
    }
  }, [currentScreen, refreshHasPostedToday])

  // Prefetch user data in the background
  async function prefetchUserData(userId: string) {
    try {
      // Only prefetch if not already cached
      const cachedProfile = cache.getProfile(userId)
      if (cachedProfile) {
        return // Already cached, skip prefetch
      }

      // Fetch profile and streak in parallel
      const [profileResult, streakResult] = await Promise.all([
        supabase
          .from('profiles')
          .select('*')
          .eq('userId', userId)
          .single(),
        supabase
          .from('streaks')
          .select('*')
          .eq('userId', userId)
          .single()
      ])

      if (profileResult.data) {
        cache.setProfile(userId, profileResult.data)
      }
      if (streakResult.data) {
        cache.setStreak(userId, streakResult.data)
      }
    } catch (error) {
      console.warn('Prefetch failed:', error)
      // Silently fail - this is just optimization
    }
  }

  // Show loading state while checking session
  if (isCheckingSession) {
    return (
      <div className="min-h-screen w-full max-w-[390px] mx-auto bg-background flex items-center justify-center px-6">
        <div className="w-full max-w-xs space-y-4">
          <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-secondary">
            <div className="absolute h-full w-1/3 animate-loading bg-accent rounded-full" />
          </div>
        </div>
      </div>
    )
  }

  if (currentScreen === "login") {
    return (
      <LoginForm 
        onLoginSuccess={handleLoginSuccess} 
        onNavigateToRegister={() => setCurrentScreen("register")}
        onNavigateToForgotPassword={() => setCurrentScreen("forgotPassword")}
      />
    )
  }

  if (currentScreen === "register") {
    return <RegisterForm onRegisterSuccess={handleLoginSuccess} onBackToLogin={() => setCurrentScreen("login")} />
  }

  if (currentScreen === "forgotPassword") {
    return (
      <ForgotPasswordScreen
        onBack={() => setCurrentScreen("login")}
        onEmailSent={() => {
          // Email sent successfully, stay on the success screen
        }}
      />
    )
  }

  if (currentScreen === "resetPassword") {
    return (
      <ResetPasswordScreen
        onBack={() => setCurrentScreen("login")}
        onSuccess={() => {
          // Password reset successful
        }}
      />
    )
  }

  if (currentScreen === "capture") {
    return (
      <CaptureScreen
        onPostSuccess={handlePostSuccess}
        onBack={() => {
          setMobilePhotoData(null)
          setCurrentScreen("feed")
        }}
        onNavigate={handleNavigation}
        preloadedPhoto={mobilePhotoData}
      />
    )
  }

  if (currentScreen === "confirmation") {
    return <PostConfirmationScreen onGoToFeed={handleConfirmationComplete} />
  }

  if (currentScreen === "comments" && selectedPost) {
    return <CommentsScreen post={selectedPost} onBack={() => setCurrentScreen("feed")} />
  }

  if (currentScreen === "profile") {
    return (
      <ProfileScreen 
        onNavigate={handleNavigation} 
        onLogOut={handleLogOut}
        onEditProfile={() => setCurrentScreen("editProfile")}
        onViewFollowers={() => setCurrentScreen("followers")}
        onViewFollowing={() => setCurrentScreen("following")}
        onMobileCameraCapture={handleMobileCameraCapture}
        hasPostedToday={hasPostedToday}
      />
    )
  }

  if (currentScreen === "editProfile") {
    return (
      <EditProfileScreen
        onBack={() => setCurrentScreen("profile")}
        onProfileUpdated={() => {
          // Refresh profile data by navigating away and back
          setCurrentScreen("profile")
        }}
      />
    )
  }

  if (currentScreen === "followers") {
    return (
      <FollowersListScreen
        onBack={() => setCurrentScreen("profile")}
        onViewProfile={(userId) => {
          setPreviousScreen("followers")
          setViewingUserId(userId)
          setCurrentScreen("userProfile")
        }}
      />
    )
  }

  if (currentScreen === "following") {
    return (
      <FollowingListScreen
        onBack={() => setCurrentScreen("profile")}
        onViewProfile={(userId) => {
          setPreviousScreen("following")
          setViewingUserId(userId)
          setCurrentScreen("userProfile")
        }}
      />
    )
  }

  if (currentScreen === "userProfile" && viewingUserId) {
    return (
      <UserProfileScreen
        userId={viewingUserId}
        viewerHasPostedToday={hasPostedToday}
        onBack={() => {
          setCurrentScreen(previousScreen)
          setViewingUserId(null)
        }}
      />
    )
  }

  if (currentScreen === "workouts") {
    return <WorkoutsScreen onNavigate={handleNavigation} />
  }

  return (
    <FeedScreen
      hasPostedToday={hasPostedToday}
      onNavigateToCapture={() => setCurrentScreen("capture")}
      onNavigateToComments={(post) => handleNavigateTo("comments", post)}
      onNavigate={handleNavigation}
      onViewProfile={(userId) => {
        setPreviousScreen("feed")
        setViewingUserId(userId)
        setCurrentScreen("userProfile")
      }}
      onMobileCameraCapture={handleMobileCameraCapture}
    />
  )
}

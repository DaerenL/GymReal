"use client"

import { useState } from "react"
import LoginForm from "@/components/login-form"
import FeedScreen from "@/components/feed-screen"
import CaptureScreen from "@/components/capture-screen"
import CommentsScreen from "@/components/comments-screen"
import ProfileScreen from "@/components/profile-screen"
import PostConfirmationScreen from "@/components/post-confirmation-screen"

type Screen = "login" | "feed" | "capture" | "comments" | "profile" | "confirmation"

interface Post {
  id: string
  avatar: string
  username: string
  image: string
  caption: string
}

export default function Page() {
  const [currentScreen, setCurrentScreen] = useState<Screen>("login")
  const [hasPostedToday, setHasPostedToday] = useState(false)
  const [selectedPost, setSelectedPost] = useState<Post | null>(null)

  const handleLoginSuccess = () => {
    setCurrentScreen("feed")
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

  const handleNavigation = (tab: string) => {
    if (tab === "feed") {
      setCurrentScreen("feed")
    } else if (tab === "capture") {
      setCurrentScreen("capture")
    } else if (tab === "profile") {
      setCurrentScreen("profile")
    }
  }

  const handleLogOut = () => {
    setCurrentScreen("login")
    setHasPostedToday(false)
    setSelectedPost(null)
  }

  const handleConfirmationComplete = () => {
    setCurrentScreen("feed")
  }

  if (currentScreen === "login") {
    return <LoginForm onLoginSuccess={handleLoginSuccess} />
  }

  if (currentScreen === "capture") {
    return (
      <CaptureScreen
        onPostSuccess={handlePostSuccess}
        onBack={() => setCurrentScreen("feed")}
        onNavigate={handleNavigation}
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
    return <ProfileScreen onNavigate={handleNavigation} onLogOut={handleLogOut} />
  }

  return (
    <FeedScreen
      hasPostedToday={hasPostedToday}
      onNavigateToCapture={() => setCurrentScreen("capture")}
      onNavigateToComments={(post) => handleNavigateTo("comments", post)}
      onNavigate={handleNavigation}
    />
  )
}

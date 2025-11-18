"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import FeedTopBar from "@/components/feed-top-bar"
import PostCard from "@/components/post-card"
import BottomNav from "@/components/bottom-nav"

interface Post {
  id: string
  avatar: string
  username: string
  time: string
  image: string
  caption: string
  reactions: number
  comments: number
  userReacted: boolean
}

interface FeedScreenProps {
  hasPostedToday?: boolean
  onNavigateToCapture?: () => void
  onNavigateToComments?: (post: Post) => void
  onNavigate?: (tab: string) => void
}

const mockPosts: Post[] = [
  {
    id: "1",
    avatar: "/user-avatar-1.png",
    username: "alex.motion",
    time: "2m ago",
    image: "/athletic-action-shot-running.jpg",
    caption: "Morning run hit different today 💨",
    reactions: 124,
    comments: 23,
    userReacted: false,
  },
  {
    id: "2",
    avatar: "/diverse-user-avatar-set-2.png",
    username: "fitness_journey",
    time: "45m ago",
    image: "/gym-workout-weights.jpg",
    caption: "New PR today! Feeling stronger every day 🔥",
    reactions: 287,
    comments: 56,
    userReacted: false,
  },
  {
    id: "3",
    avatar: "/diverse-user-avatars-3.png",
    username: "living_real",
    time: "1h ago",
    image: "/nature-outdoor-adventure.jpg",
    caption: "Nothing beats fresh air and clear skies",
    reactions: 98,
    comments: 12,
    userReacted: false,
  },
]

export default function FeedScreen({
  hasPostedToday = false,
  onNavigateToCapture,
  onNavigateToComments,
  onNavigate,
}: FeedScreenProps) {
  const [posts, setPosts] = useState<Post[]>(mockPosts)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const toggleReaction = (postId: string) => {
    setPosts(
      posts.map((post) =>
        post.id === postId
          ? {
              ...post,
              userReacted: !post.userReacted,
              reactions: post.userReacted ? post.reactions - 1 : post.reactions + 1,
            }
          : post,
      ),
    )
  }

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await new Promise((resolve) => setTimeout(resolve, 1200))
    setIsRefreshing(false)
  }

  if (!hasPostedToday) {
    return (
      <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto">
        <FeedTopBar onRefresh={handleRefresh} isRefreshing={isRefreshing} />

        <main className="flex-1 relative overflow-hidden flex items-center justify-center px-6">
          {/* Blurred background posts grid */}
          <div className="absolute inset-0 grid grid-cols-1 gap-4 p-4 opacity-20 blur-md pointer-events-none">
            {mockPosts.map((post) => (
              <div key={post.id} className="aspect-square bg-secondary rounded-2xl" />
            ))}
          </div>

          {/* Content overlay */}
          <div className="relative z-10 text-center">
            <div className="mb-6">
              <div className="w-16 h-16 bg-accent/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">📸</span>
              </div>
              <h2 className="text-2xl font-bold text-foreground mb-2 text-balance">Post to Unlock Feed</h2>
              <p className="text-muted-foreground text-sm max-w-xs mx-auto">
                Capture a moment today to see what your friends are up to
              </p>
            </div>

            <Button
              onClick={onNavigateToCapture}
              className="w-full h-12 rounded-2xl bg-accent text-accent-foreground font-bold hover:bg-accent/90 transition-all duration-300"
            >
              Take Photo
            </Button>
          </div>
        </main>

        <BottomNav activeTab="feed" onNavigate={onNavigate} />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto pb-24">
      <FeedTopBar onRefresh={handleRefresh} isRefreshing={isRefreshing} />

      {/* Feed content */}
      <main className="flex-1 overflow-y-auto px-4 pt-4 pb-8 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onReact={() => toggleReaction(post.id)}
              onComment={() => onNavigateToComments?.(post)}
            />
          ))}
        </div>
      </main>

      <BottomNav activeTab="feed" onNavigate={onNavigate} />
    </div>
  )
}

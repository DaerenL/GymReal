"use client"

import { useState, useEffect, useCallback } from "react"
import { formatDistanceToNow } from "date-fns"
import { Button } from "@/components/ui/button"
import FeedTopBar from "@/components/feed-top-bar"
import PostCard from "@/components/post-card"
import BottomNav from "@/components/bottom-nav"
import { supabase } from "@/lib/supabase"

interface Post {
  id: string
  postId: number
  userId: string
  avatar: string
  username: string
  time: string
  image: string
  caption: string
  reactions: number
  comments: number
  userReacted: boolean
  locationName?: string | null
}

interface FeedScreenProps {
  hasPostedToday?: boolean
  onNavigateToCapture?: () => void
  onNavigateToComments?: (post: Post) => void
  onNavigate?: (tab: string) => void
  onViewProfile?: (userId: string) => void
  onMobileCameraCapture?: (file: File) => void
}

export default function FeedScreen({
  hasPostedToday = false,
  onNavigateToCapture,
  onNavigateToComments,
  onNavigate,
  onViewProfile,
  onMobileCameraCapture,
}: FeedScreenProps) {
  const [posts, setPosts] = useState<Post[]>([])
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isLoadingFeed, setIsLoadingFeed] = useState(false)
  const [feedError, setFeedError] = useState<string | null>(null)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const lockedPlaceholders = [1, 2, 3]

  const loadFeed = useCallback(async () => {
    try {
      setFeedError(null)
      setIsLoadingFeed(true)

      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setPosts([])
        return
      }
      setCurrentUserId(user.id)

      const { data: follows, error: followsError } = await supabase
        .from('follows')
        .select('followingId')
        .eq('followerId', user.id)

      if (followsError) {
        throw followsError
      }

      const followingIds = follows?.map((row) => row.followingId) ?? []

      if (followingIds.length === 0) {
        setPosts([])
        return
      }

      const { data: feedData, error: feedError } = await supabase
        .from('posts')
        .select(`
          postId,
          caption,
          createdAt,
          postDate,
          userId,
          locationName,
          profiles (
            username,
            avatarUrl
          ),
          post_media (
            publicUrl
          ),
          likes(count),
          comments(count)
        `)
        .in('userId', followingIds)
        .order('postDate', { ascending: false })
        .order('createdAt', { ascending: false })
        .limit(50)

      if (feedError) {
        throw feedError
      }

      const postIds: number[] =
        feedData?.map((post: any) => post.postId).filter((id: number | null | undefined): id is number => !!id) ?? []

      let likedSet = new Set<number>()
      if (postIds.length > 0) {
        const { data: likedRows, error: likedError } = await supabase
          .from('likes')
          .select('postId')
          .eq('userId', user.id)
          .in('postId', postIds)

        if (likedError) {
          console.error('Error checking liked posts:', likedError)
        } else {
          likedSet = new Set(likedRows?.map((row) => row.postId) ?? [])
        }
      }

      const transformed: Post[] =
        feedData?.map((post: any) => {
          const avatarUrl = post.profiles?.avatarUrl || "/placeholder.svg"
          const username = post.profiles?.username || "user"
          const imageUrl = post.post_media?.[0]?.publicUrl || "/placeholder.svg"
          
          // Calculate time based on createdAt - current time
          // formatDistanceToNow automatically calculates: currentTime - createdAt
          const createdAt = post.createdAt ? new Date(post.createdAt) : new Date()
          const timeAgo = formatDistanceToNow(createdAt, { addSuffix: true })

          const likesCount = Array.isArray(post.likes) && post.likes.length > 0 ? post.likes[0]?.count ?? 0 : 0
          const commentsCount =
            Array.isArray(post.comments) && post.comments.length > 0 ? post.comments[0]?.count ?? 0 : 0

          const postId = post.postId ?? 0

          return {
            id: postId ? postId.toString() : `${post.userId}-${post.postDate}`,
            postId,
            userId: post.userId,
            avatar: avatarUrl,
            username,
            time: timeAgo,
            image: imageUrl,
            caption: post.caption || "",
            reactions: likesCount,
            comments: commentsCount,
            userReacted: likedSet.has(postId),
            locationName: post.locationName || null,
          }
        }) ?? []

      setPosts(transformed)
    } catch (error) {
      console.error('Error loading feed:', error)
      setFeedError("Couldn't load your friends' posts. Pull to refresh.")
    } finally {
      setIsLoadingFeed(false)
    }
  }, [])

  const handleLikeToggle = async (post: Post) => {
    if (!currentUserId || !post.postId) return

    const optimisticUpdate = (liked: boolean) =>
      setPosts((prev) =>
        prev.map((p) =>
          p.postId === post.postId
            ? {
                ...p,
                userReacted: liked,
                reactions: Math.max(0, p.reactions + (liked ? 1 : -1)),
              }
            : p,
        ),
      )

    const alreadyLiked = post.userReacted
    const nextLiked = !alreadyLiked
    optimisticUpdate(nextLiked)

    try {
      if (nextLiked) {
        const { error } = await supabase.from('likes').insert({
          postId: post.postId,
          userId: currentUserId,
        })
        if (error) {
          throw error
        }
      } else {
        const { error } = await supabase
          .from('likes')
          .delete()
          .eq('postId', post.postId)
          .eq('userId', currentUserId)
        if (error) {
          throw error
        }
      }
    } catch (error) {
      console.error('Error toggling like:', error)
      // revert
      optimisticUpdate(alreadyLiked)
    }
  }

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await loadFeed()
    setIsRefreshing(false)
  }

  useEffect(() => {
    if (hasPostedToday) {
      loadFeed()
    } else {
      setPosts([])
    }
  }, [hasPostedToday, loadFeed])

  if (!hasPostedToday) {
    return (
      <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto">
        <FeedTopBar onRefresh={handleRefresh} isRefreshing={isRefreshing} />

        <main className="flex-1 relative overflow-hidden flex items-center justify-center px-6">
          {/* Blurred background posts grid */}
          <div className="absolute inset-0 grid grid-cols-1 gap-4 p-4 opacity-20 blur-md pointer-events-none">
            {lockedPlaceholders.map((placeholder) => (
              <div key={placeholder} className="aspect-square bg-secondary rounded-2xl" />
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

        <BottomNav activeTab="feed" onNavigate={onNavigate} hasPostedToday={hasPostedToday} onMobileCameraCapture={onMobileCameraCapture} />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto pb-24">
      <FeedTopBar 
        onRefresh={handleRefresh} 
        isRefreshing={isRefreshing} 
        onViewProfile={onViewProfile}
      />

      {/* Feed content */}
      <main className="flex-1 overflow-y-auto px-4 pt-4 pb-8 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {feedError && (
          <div className="text-center text-sm text-destructive bg-destructive/10 border border-destructive/30 rounded-2xl py-3 px-4 mb-4">
            {feedError}
          </div>
        )}
        {isLoadingFeed && posts.length === 0 ? (
          <div className="space-y-4">
            {[1, 2].map((skeleton) => (
              <div key={skeleton} className="bg-card rounded-2xl h-72 animate-pulse" />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="flex items-center justify-center h-full min-h-[60vh]">
            <div className="text-center text-muted-foreground text-sm px-8">
              None of the people you follow have posted today yet. Check back soon!
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onReact={() => handleLikeToggle(post)}
                onComment={() => onNavigateToComments?.(post)}
                onProfileClick={() => onViewProfile?.(post.userId)}
              />
            ))}
          </div>
        )}
      </main>

      {/* Loading bar - positioned directly on top of bottom nav */}
      {isLoadingFeed && (
        <div className="fixed bottom-20 left-0 right-0 max-w-[390px] mx-auto z-50">
          <div className="relative h-1.5 w-full overflow-hidden bg-secondary">
            <div className="absolute h-full w-1/3 animate-loading bg-accent rounded-full" />
          </div>
        </div>
      )}

      <BottomNav activeTab="feed" onNavigate={onNavigate} />
    </div>
  )
}

"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Grid3x3, ArrowLeft, Heart, MessageCircle, UserPlus, UserMinus } from "lucide-react"
import { supabase } from "@/lib/supabase"

interface UserProfileScreenProps {
  userId: string
  onBack: () => void
}

interface UserPost {
  id: string
  postId: number
  image: string
  caption?: string | null
}

interface PostDetail {
  postId: number
  image: string
  caption: string | null
  likes: number
  comments: number
  userLiked: boolean
}

export default function UserProfileScreen({ userId, onBack }: UserProfileScreenProps) {
  const STREAK_RESET_HOURS = 48

  const normalizeStreakValue = async (streakData: any, targetUserId: string): Promise<number> => {
    if (!streakData) return 0
    let value = streakData.currentStreak ?? streakData.currentstreak ?? 0
    const lastPostRaw = streakData.lastPostDate || streakData.lastpostdate
    if (lastPostRaw) {
      const hoursSinceLast = Math.abs(Date.now() - new Date(lastPostRaw).getTime()) / 36e5
      if (hoursSinceLast > STREAK_RESET_HOURS && value !== 0) {
        value = 0
        await supabase
          .from('streaks')
          .update({ currentStreak: 0 })
          .eq('userId', targetUserId)
      }
    }
    return value
  }

  const [user, setUser] = useState<{
    avatar: string
    displayName: string
    username: string
    bio?: string | null
    streak: number
    postsThisWeek: number
    followers: number
    following: number
    isFollowing: boolean
  } | null>(null)
  const [userPosts, setUserPosts] = useState<UserPost[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedPost, setSelectedPost] = useState<PostDetail | null>(null)
  const [loadingPostDetail, setLoadingPostDetail] = useState(false)
  const [isFollowing, setIsFollowing] = useState(false)
  const [isTogglingFollow, setIsTogglingFollow] = useState(false)

  useEffect(() => {
    async function fetchProfile() {
      try {
        // Get current user
        const { data: { user: authUser }, error: authError } = await supabase.auth.getUser()
        
        if (authError || !authUser) {
          console.error('Error getting user:', authError)
          setLoading(false)
          return
        }

        // Fetch profile data
        const [profileResult, streakResult, postsWeekResult, allPostsResult, followersResult, followingResult, followCheckResult] = await Promise.all([
          supabase
            .from('profiles')
            .select('*')
            .eq('userId', userId)
            .single(),
          supabase
            .from('streaks')
            .select('*')
            .eq('userId', userId)
            .single(),
          (async () => {
            const oneWeekAgo = new Date()
            oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)
            const oneWeekAgoStr = oneWeekAgo.toISOString().split('T')[0]
            return supabase
              .from('posts')
              .select('postId')
              .eq('userId', userId)
              .gte('postDate', oneWeekAgoStr)
          })(),
          supabase
            .from('posts')
            .select(`
              postId,
              caption,
              post_media (
                postMediaId,
                publicUrl
              )
            `)
            .eq('userId', userId)
            .order('postDate', { ascending: false }),
          supabase
            .from('follows')
            .select('followingId', { count: 'exact', head: true })
            .eq('followingId', userId),
          supabase
            .from('follows')
            .select('followerId', { count: 'exact', head: true })
            .eq('followerId', userId),
          supabase
            .from('follows')
            .select('followerId')
            .eq('followerId', authUser.id)
            .eq('followingId', userId)
            .single()
        ])

        const { data: profile, error: profileError } = profileResult
        const { data: streak, error: streakError } = streakResult
        const { data: posts, error: postsError } = postsWeekResult
        const { data: allPosts, error: allPostsError } = allPostsResult
        const followersCount = followersResult.count ?? 0
        const followingCount = followingResult.count ?? 0
        const isCurrentlyFollowing = !!followCheckResult.data

        if (profileError) {
          console.error('Error fetching profile:', profileError)
          setLoading(false)
          return
        }

        if (streakError) {
          console.error('Error fetching streak:', streakError)
        }

        if (postsError) {
          console.error('Error fetching posts:', postsError)
        }

        if (allPostsError) {
          console.error('Error fetching all posts:', allPostsError)
        }

        const postsThisWeek = posts?.length || 0
        const currentStreakValue = await normalizeStreakValue(streak, userId)

        // Transform posts data
        const postsWithMedia: UserPost[] = (allPosts || []).map((post: any) => {
          const image = post.post_media && post.post_media.length > 0 
            ? post.post_media[0].publicUrl 
            : "/placeholder.svg"
          
          return {
            id: post.postId.toString(),
            postId: post.postId,
            image: image,
            caption: post.caption || null
          }
        })

        setUserPosts(postsWithMedia)

        // Update user state
        if (profile) {
          const avatarUrl = profile.avatarUrl || profile.avatarurl || null
          
          setUser({
            avatar: avatarUrl || "/user-avatar-1.png",
            displayName: profile.displayName || profile.displayname || profile.username || "User",
            username: `@${profile.username}`,
            bio: profile.bio || null,
            streak: currentStreakValue,
            postsThisWeek: postsThisWeek,
            followers: followersCount,
            following: followingCount,
            isFollowing: isCurrentlyFollowing,
          })
          setIsFollowing(isCurrentlyFollowing)
        }
      } catch (error) {
        console.error('Error fetching profile:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [userId])

  const handleToggleFollow = async () => {
    if (isTogglingFollow || !user) return

    setIsTogglingFollow(true)
    try {
      const { data: { user: authUser }, error: authError } = await supabase.auth.getUser()
      
      if (authError || !authUser) {
        console.error('Error getting user:', authError)
        setIsTogglingFollow(false)
        return
      }

      if (isFollowing) {
        // Unfollow
        const { error } = await supabase
          .from('follows')
          .delete()
          .eq('followerId', authUser.id)
          .eq('followingId', userId)

        if (error) {
          console.error('Error unfollowing:', error)
        } else {
          setIsFollowing(false)
          setUser(prev => prev ? { ...prev, isFollowing: false, followers: prev.followers - 1 } : null)
        }
      } else {
        // Follow
        const { error } = await supabase
          .from('follows')
          .insert({
            followerId: authUser.id,
            followingId: userId
          })

        if (error) {
          console.error('Error following:', error)
        } else {
          setIsFollowing(true)
          setUser(prev => prev ? { ...prev, isFollowing: true, followers: prev.followers + 1 } : null)
        }
      }
    } catch (err) {
      console.error('Error toggling follow:', err)
    } finally {
      setIsTogglingFollow(false)
    }
  }

  const handlePostClick = async (post: UserPost) => {
    setLoadingPostDetail(true)
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser()
      
      const [likesResult, commentsResult] = await Promise.all([
        supabase
          .from('likes')
          .select('*', { count: 'exact', head: false })
          .eq('postId', post.postId),
        supabase
          .from('comments')
          .select('*', { count: 'exact', head: false })
          .eq('postId', post.postId)
      ])

      const likes = likesResult.count || 0
      const comments = commentsResult.count || 0
      
      // Check if current user liked this post
      let userLiked = false
      if (authUser) {
        const { data: userLike } = await supabase
          .from('likes')
          .select('likeId')
          .eq('postId', post.postId)
          .eq('userId', authUser.id)
          .single()
        
        userLiked = !!userLike
      }

      setSelectedPost({
        postId: post.postId,
        image: post.image,
        caption: post.caption || null,
        likes,
        comments,
        userLiked
      })
    } catch (error) {
      console.error('Error fetching post details:', error)
    } finally {
      setLoadingPostDetail(false)
    }
  }

  const handleClosePostDetail = () => {
    setSelectedPost(null)
  }

  if (loading) {
    return (
      <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto">
        <div className="flex items-center justify-center h-full">
          <div className="relative h-1.5 w-full max-w-xs overflow-hidden bg-secondary rounded-full">
            <div className="absolute h-full w-1/3 animate-loading bg-accent rounded-full" />
          </div>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto">
        <header className="bg-secondary border-b border-border px-4 py-4">
          <div className="flex items-center gap-3">
            <button 
              onClick={onBack} 
              className="p-2 hover:bg-background rounded-xl transition-colors" 
              aria-label="Back"
            >
              <ArrowLeft size={24} className="text-foreground" />
            </button>
            <h1 className="text-lg font-bold text-foreground">Profile</h1>
          </div>
        </header>
        <div className="flex items-center justify-center h-full px-6">
          <p className="text-muted-foreground text-center">User not found</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto pb-24">
      {/* Header with Back Button */}
      <header className="bg-secondary border-b border-border px-4 py-4">
        <div className="flex items-center gap-3 mb-4">
          <button 
            onClick={onBack} 
            className="p-2 hover:bg-background rounded-xl transition-colors" 
            aria-label="Back"
          >
            <ArrowLeft size={24} className="text-foreground" />
          </button>
          <h1 className="text-lg font-bold text-foreground">{user.displayName}</h1>
        </div>
      </header>

      {/* Profile Content */}
      <div className="bg-secondary border-b border-border px-6 pt-6 pb-6">
        <div className="flex flex-col">
          <div className="flex items-center gap-4 mb-4 pl-9">
            <img
              src={user.avatar || "/placeholder.svg"}
              alt={user.displayName}
              className="w-16 h-16 rounded-full object-cover bg-muted"
              onError={(e) => {
                e.currentTarget.src = "/user-avatar-1.png"
              }}
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-foreground">{user.displayName}</h1>
                <p className="text-sm text-muted-foreground">{user.username}</p>
              </div>
              {user.bio && (
                <p className="text-sm text-muted-foreground mt-1">{user.bio}</p>
              )}
            </div>
          </div>
          {/* Stats Section */}
          <div className="grid grid-cols-4 gap-2 mt-4">
            {[
              { label: "Posts", value: user.postsThisWeek },
              { label: "Streak", value: user.streak },
              { label: "Followers", value: user.followers },
              { label: "Following", value: user.following },
            ].map((stat) => (
              <div key={stat.label} className="text-center rounded-2xl border border-border/60 py-2 px-1">
                <p className="text-lg font-bold text-foreground">{stat.value}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Follow Button */}
      <section className="px-6 pt-4 flex gap-3 mb-4">
        <Button
          onClick={handleToggleFollow}
          disabled={isTogglingFollow}
          className={`flex-1 h-12 rounded-2xl ${
            isFollowing
              ? 'bg-secondary text-foreground hover:bg-secondary/80 border border-border'
              : 'bg-accent text-accent-foreground hover:bg-accent/90'
          } disabled:opacity-50`}
        >
          {isTogglingFollow ? (
            <>
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
              {isFollowing ? 'Unfollowing...' : 'Following...'}
            </>
          ) : (
            <>
              {isFollowing ? (
                <>
                  <UserMinus size={18} className="mr-2" />
                  Unfollow
                </>
              ) : (
                <>
                  <UserPlus size={18} className="mr-2" />
                  Follow
                </>
              )}
            </>
          )}
        </Button>
      </section>

      {/* Posts Grid */}
      <section className="flex-1 overflow-y-auto">
        <div className="flex items-center justify-center gap-2 mb-4 px-6 border-b-2 border-white pb-2 mx-4">
          <Grid3x3 size={16} className="text-foreground" />
          <h2 className="text-base font-bold text-foreground">Posts</h2>
        </div>
        {userPosts.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">No posts yet</p>
        ) : (
          <div className="grid grid-cols-3 gap-0">
            {userPosts.map((post) => (
              <div
                key={post.id}
                onClick={() => handlePostClick(post)}
                className="aspect-[3/4] overflow-hidden bg-muted hover:opacity-80 transition-opacity cursor-pointer"
              >
                <img src={post.image || "/placeholder.svg"} alt="Post thumbnail" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Post Detail Modal */}
      {selectedPost && (
        <div className="fixed inset-0 bg-background z-50 flex flex-col max-w-[390px] mx-auto">
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-4 border-b border-border">
            <button 
              onClick={handleClosePostDetail} 
              className="p-2 hover:bg-secondary rounded-xl transition-colors" 
              aria-label="Back"
            >
              <ArrowLeft size={24} className="text-foreground" />
            </button>
            <h1 className="text-lg font-bold text-foreground">Post</h1>
          </div>

          {/* Post Preview */}
          <div className="px-4 py-4 border-b border-border">
            <div className="flex gap-3">
              <img
                src={user?.avatar || "/placeholder.svg"}
                alt={user?.displayName || "User"}
                className="w-10 h-10 rounded-full bg-secondary"
              />
              <div className="flex-1">
                <p className="text-sm font-bold text-foreground">{user?.displayName || "User"}</p>
                {selectedPost.caption && (
                  <p className="text-sm text-foreground mt-1 text-balance">{selectedPost.caption}</p>
                )}
              </div>
            </div>
            <div className="mt-3 w-full aspect-[3/4] bg-secondary overflow-hidden">
              <img 
                src={selectedPost.image || "/placeholder.svg"} 
                alt={selectedPost.caption || "Post"} 
                className="w-full h-full object-cover" 
              />
            </div>
          </div>

          {/* Likes and Comments Stats */}
          <div className="px-4 py-4 border-b border-border">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Heart 
                  size={20} 
                  className={selectedPost.userLiked ? "text-accent fill-accent" : "text-foreground"} 
                />
                <span className="text-sm font-semibold text-foreground">{selectedPost.likes}</span>
              </div>
              <div className="flex items-center gap-2">
                <MessageCircle size={20} className="text-foreground" />
                <span className="text-sm font-semibold text-foreground">{selectedPost.comments}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { LogOut, Edit2, Grid3x3, ArrowLeft, Heart, MessageCircle, Send, Loader2, MapPin, Menu } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import BottomNav from "@/components/bottom-nav"
import { supabase } from "@/lib/supabase"
import { cache } from "@/lib/cache"
import { SpotifyConnectButton } from "@/components/spotify-connect-button"
import { useToast } from "@/hooks/use-toast"

interface ProfileScreenProps {
  onNavigate?: (tab: string) => void
  onLogOut?: () => void
  onEditProfile?: () => void
  onViewFollowers?: () => void
  onViewFollowing?: () => void
  onMobileCameraCapture?: (file: File) => void
  hasPostedToday?: boolean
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
  createdAt?: string
  locationName?: string | null
}

interface Comment {
  id: string
  avatar: string
  username: string
  text: string
  time: string
}

export default function ProfileScreen({ onNavigate, onLogOut, onEditProfile, onViewFollowers, onViewFollowing, onMobileCameraCapture, hasPostedToday }: ProfileScreenProps) {
  const { toast } = useToast()
  const STREAK_RESET_HOURS = 48

  const normalizeStreakValue = async (streakData: any, userId: string): Promise<number> => {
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
          .eq('userId', userId)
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
  } | null>(null)
  const [userPosts, setUserPosts] = useState<UserPost[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedPost, setSelectedPost] = useState<PostDetail | null>(null)
  const [loadingPostDetail, setLoadingPostDetail] = useState(false)
  const [comments, setComments] = useState<Comment[]>([])
  const [isLoadingComments, setIsLoadingComments] = useState(false)
  const [newComment, setNewComment] = useState("")
  const [isPostingComment, setIsPostingComment] = useState(false)
  const [currentUserAvatar, setCurrentUserAvatar] = useState<string>("/placeholder.svg")
  const [currentUsername, setCurrentUsername] = useState<string>("you")
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)

  // Handle Spotify OAuth callback
  useEffect(() => {
    if (typeof window === 'undefined') return

    const searchParams = new URLSearchParams(window.location.search)
    const spotifyConnected = searchParams.get('spotify_connected')
    const spotifyError = searchParams.get('spotify_error')

    if (spotifyConnected === 'true') {
      // Show success message
      toast({
        title: 'Spotify Connected',
        description: 'Your Spotify account has been successfully connected!',
      })
      // Clean up URL immediately
      window.history.replaceState({}, '', window.location.pathname)
      // Refresh connection status without full page reload
      // The useSpotify hook will check again on next render
      setTimeout(() => {
        // Trigger a small delay to allow database write to complete
        window.location.reload()
      }, 1000)
    } else if (spotifyError) {
      // Show error message
      const errorMessages: Record<string, string> = {
        'access_denied': 'Spotify connection was cancelled',
        'invalid_state': 'Security validation failed. Please try again.',
        'no_code': 'Authorization failed. Please try again.',
        'token_exchange_failed': 'Failed to complete connection. Please try again.',
        'no_user_session': 'Please log in to connect Spotify',
        'db_error': 'Failed to save connection. Please try again.',
        'config_missing': 'Spotify configuration is missing. Please check your environment variables.',
        'supabase_config_missing': 'Supabase configuration is missing.',
      }
      
      toast({
        title: 'Connection Failed',
        description: errorMessages[spotifyError] || 'Failed to connect Spotify account',
        variant: 'destructive',
      })
      // Clean up URL
      window.history.replaceState({}, '', window.location.pathname)
    }
  }, [toast])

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
        
        setCurrentUserId(authUser.id)

        // Try to load cached data first for instant display
        const cachedProfile = cache.getProfile(authUser.id)
        const cachedStreak = cache.getStreak(authUser.id)
        const cachedPosts = cache.getUserPosts(authUser.id)

        if (cachedProfile) {
          const avatarUrl = cachedProfile.avatarUrl || cachedProfile.avatarurl || null
          setUser({
            avatar: avatarUrl || "/user-avatar-1.png",
            displayName: cachedProfile.displayName || cachedProfile.displayname || cachedProfile.username || "User",
            username: `@${cachedProfile.username}`,
            bio: cachedProfile.bio || null,
            streak: cachedStreak?.currentStreak || cachedStreak?.currentstreak || 0,
            postsThisWeek: cachedProfile.postsThisWeek || 0,
            followers: cachedProfile.followersCount || cachedProfile.followers || 0,
            following: cachedProfile.followingCount || cachedProfile.following || 0,
          })
          setLoading(false) // Show cached data immediately
        }

        if (cachedPosts && cachedPosts.length > 0) {
          setUserPosts(cachedPosts)
        }

        // Fetch all data in parallel for fresh data
        const [profileResult, streakResult, postsWeekResult, allPostsResult, followersResult, followingResult] = await Promise.all([
          supabase
            .from('profiles')
            .select('*')
            .eq('userId', authUser.id)
            .single(),
          supabase
            .from('streaks')
            .select('*')
            .eq('userId', authUser.id)
            .single(),
          (async () => {
            const oneWeekAgo = new Date()
            oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)
            const oneWeekAgoStr = oneWeekAgo.toISOString().split('T')[0]
            return supabase
              .from('posts')
              .select('postId')
              .eq('userId', authUser.id)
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
            .eq('userId', authUser.id)
            .order('postDate', { ascending: false }),
          supabase
            .from('follows')
            .select('followingId', { count: 'exact', head: true })
            .eq('followingId', authUser.id),
          supabase
            .from('follows')
            .select('followerId', { count: 'exact', head: true })
            .eq('followerId', authUser.id),
        ])

        const { data: profile, error: profileError } = profileResult
        const { data: streak, error: streakError } = streakResult
        const { data: posts, error: postsError } = postsWeekResult
        const { data: allPosts, error: allPostsError } = allPostsResult
        const followersCount = followersResult.count ?? 0
        const followingCount = followingResult.count ?? 0

        if (profileError) {
          console.error('Error fetching profile:', profileError)
          if (!cachedProfile) {
            setLoading(false)
            return
          }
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

        // Cache the fetched data
        if (profile) {
          cache.setProfile(authUser.id, {
            ...profile,
            followersCount,
            followingCount,
            postsThisWeek,
          })
        }
        const currentStreakValue = await normalizeStreakValue(streak, authUser.id)

        if (streak) {
          cache.setStreak(authUser.id, {
            ...streak,
            currentStreak: currentStreakValue,
          })
        }

        // Transform posts data to match the component's expected format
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

        if (postsWithMedia.length > 0) {
          cache.setUserPosts(authUser.id, postsWithMedia)
          setUserPosts(postsWithMedia)
        }

        // Update user state with fresh data
        if (profile) {
          const avatarUrl = profile.avatarUrl || profile.avatarurl || null
          
          setUser({
            avatar: avatarUrl || "/user-avatar-1.png",
            displayName: profile.displayName || profile.displayname || profile.username || "User",
            username: `@${profile.username}`,
            bio: profile.bio || null,
            streak: currentStreakValue,
            postsThisWeek,
            followers: followersCount,
            following: followingCount,
          })
        }
      } catch (error) {
        console.error('Error fetching profile:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [])

  const handleLogOut = () => {
    onLogOut?.()
  }

  const handlePostClick = async (post: UserPost) => {
    setLoadingPostDetail(true)
    try {
      // Fetch likes count and check if current user liked
      const { data: { user: authUser } } = await supabase.auth.getUser()
      
      const [likesResult, commentsResult, postData] = await Promise.all([
        supabase
          .from('likes')
          .select('*', { count: 'exact', head: false })
          .eq('postId', post.postId),
        supabase
          .from('comments')
          .select('*', { count: 'exact', head: false })
          .eq('postId', post.postId),
        supabase
          .from('posts')
          .select('createdAt, locationName')
          .eq('postId', post.postId)
          .single()
      ])

      const likes = likesResult.count || 0
      const commentsCount = commentsResult.count || 0
      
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
        comments: commentsCount,
        userLiked,
        createdAt: postData.data?.createdAt || undefined,
        locationName: postData.data?.locationName || null
      })
    } catch (error) {
      console.error('Error fetching post details:', error)
    } finally {
      setLoadingPostDetail(false)
    }
  }

  // Load comments when a post is selected
  useEffect(() => {
    const loadComments = async () => {
      if (!selectedPost?.postId) {
        setComments([])
        return
      }

      try {
        setIsLoadingComments(true)

        // Get current user info
        const { data: { user: authUser } } = await supabase.auth.getUser()
        if (authUser) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('avatarUrl, username')
            .eq('userId', authUser.id)
            .single()
          
          if (profile) {
            if (profile.avatarUrl) {
              setCurrentUserAvatar(profile.avatarUrl)
            }
            if (profile.username) {
              setCurrentUsername(profile.username)
            }
          }
        }

        // Fetch comments with user profiles
        const { data: commentsData, error } = await supabase
          .from('comments')
          .select(`
            commentId,
            content,
            createdAt,
            userId,
            profiles (
              username,
              avatarUrl
            )
          `)
          .eq('postId', selectedPost.postId)
          .order('createdAt', { ascending: true })

        if (error) {
          console.error('Error loading comments:', error)
          return
        }

        const transformedComments: Comment[] = (commentsData || []).map((comment: any) => {
          const createdAt = comment.createdAt ? new Date(comment.createdAt) : new Date()
          const avatarUrl = comment.profiles?.avatarUrl || "/placeholder.svg"
          const username = comment.profiles?.username || "user"

          return {
            id: comment.commentId.toString(),
            avatar: avatarUrl,
            username,
            text: comment.content,
            time: formatDistanceToNow(createdAt, { addSuffix: true }),
          }
        })

        setComments(transformedComments)
      } catch (error) {
        console.error('Error loading comments:', error)
      } finally {
        setIsLoadingComments(false)
      }
    }

    loadComments()
  }, [selectedPost?.postId])

  const handlePostComment = async () => {
    if (!newComment.trim() || !selectedPost?.postId) return

    setIsPostingComment(true)
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (!authUser) {
        console.error('User not authenticated')
        setIsPostingComment(false)
        return
      }

      // Insert comment into database
      const { data: newCommentData, error } = await supabase
        .from('comments')
        .insert({
          postId: selectedPost.postId,
          userId: authUser.id,
          content: newComment.trim(),
        })
        .select(`
          commentId,
          content,
          createdAt,
          userId,
          profiles (
            username,
            avatarUrl
          )
        `)
        .single()

      if (error) {
        console.error('Error posting comment:', error)
        throw error
      }

      // Transform and add to comments list
      const createdAt = newCommentData.createdAt ? new Date(newCommentData.createdAt) : new Date()
      const avatarUrl = newCommentData.profiles?.avatarUrl || currentUserAvatar
      const username = newCommentData.profiles?.username || currentUsername

      const comment: Comment = {
        id: newCommentData.commentId.toString(),
        avatar: avatarUrl,
        username,
        text: newCommentData.content,
        time: formatDistanceToNow(createdAt, { addSuffix: true }),
      }

      setComments([...comments, comment])
      setNewComment("")
      
      // Update comment count
      setSelectedPost({
        ...selectedPost,
        comments: selectedPost.comments + 1
      })
    } catch (error) {
      console.error('Error posting comment:', error)
    } finally {
      setIsPostingComment(false)
    }
  }

  const handleClosePostDetail = () => {
    setSelectedPost(null)
  }

  const handleLikeToggle = async () => {
    if (!currentUserId || !selectedPost?.postId) return

    const alreadyLiked = selectedPost.userLiked
    const nextLiked = !alreadyLiked

    // Optimistic update
    setSelectedPost({
      ...selectedPost,
      userLiked: nextLiked,
      likes: Math.max(0, selectedPost.likes + (nextLiked ? 1 : -1)),
    })

    try {
      if (nextLiked) {
        const { error } = await supabase.from('likes').insert({
          postId: selectedPost.postId,
          userId: currentUserId,
        })
        if (error) {
          throw error
        }
      } else {
        const { error } = await supabase
          .from('likes')
          .delete()
          .eq('postId', selectedPost.postId)
          .eq('userId', currentUserId)
        if (error) {
          throw error
        }
      }
    } catch (error) {
      console.error('Error toggling like:', error)
      // Revert on error
      setSelectedPost({
        ...selectedPost,
        userLiked: alreadyLiked,
        likes: selectedPost.likes,
      })
    }
  }

  return (
    <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto pb-24">
      {user ? (
        <>
          {/* Header */}
          <header className="border-b border-border px-4 py-4 pt-safe">
            <div className="flex flex-col gap-4">
              {/* Top app logo + title */}
              <div className="flex items-center justify-between gap-3 pt-5 pb-4 border-b border-border">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-accent rounded-[6px] flex items-center justify-center shadow-lg">
                    <div className="text-lg font-bold text-black">●</div>
                  </div>
                  <h1 className="text-2xl font-bold text-foreground">Profile</h1>
                </div>
                <div className="pr-3">
                  <Menu size={24} className="text-foreground" />
                </div>
              </div>

              <div className="flex items-center gap-4 mb-2 pt-4 pl-6">
                <img
                  src={user.avatar || "/placeholder.svg"}
                  alt={user.displayName}
                  className="w-16 h-16 rounded-full object-cover bg-muted"
                  onError={async (e) => {
                    console.error('Avatar image failed to load:', user.avatar)
                    
                    // Try to verify the URL is correct
                    if (user.avatar && user.avatar.startsWith('http')) {
                      try {
                        const response = await fetch(user.avatar, { method: 'HEAD' })
                        console.log('Avatar URL fetch status:', response.status, response.statusText)
                        if (!response.ok) {
                          console.error('Avatar URL returns error status:', response.status)
                        }
                      } catch (fetchErr) {
                        console.error('Error fetching avatar URL:', fetchErr)
                      }
                    }
                    
                    // Fallback to placeholder if image fails to load
                    e.currentTarget.src = "/user-avatar-1.png"
                  }}
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-xl font-bold text-foreground">{user.displayName}</h1>
                    <SpotifyConnectButton />
                  </div>
                  <p className="text-sm text-muted-foreground">{user.username}</p>
                  {user.bio && (
                    <p className="text-sm text-muted-foreground mt-1">{user.bio}</p>
                  )}
                </div>
              </div>
              {/* Stats Section */}
              <div className="grid grid-cols-4 gap-2 mt-4">
                {[
                  { label: "Posts", value: user.postsThisWeek, onClick: undefined },
                  { label: "Streak", value: user.streak, onClick: undefined },
                  { label: "Followers", value: user.followers, onClick: onViewFollowers },
                  { label: "Following", value: user.following, onClick: onViewFollowing },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    onClick={stat.onClick}
                    className={`text-center rounded-2xl py-2 px-1 ${
                      stat.onClick ? 'cursor-pointer hover:bg-secondary/50 transition-colors' : ''
                    }`}
                  >
                    <p className="text-lg font-bold text-foreground">{stat.value}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </header>

          {/* Action Buttons */}
          <section className="px-6 pt-4 flex gap-3 mb-4">
            <Button
              onClick={onEditProfile}
              variant="outline"
              className="flex-1 h-12 rounded-2xl border-muted-foreground/30 hover:bg-secondary bg-transparent"
            >
              <Edit2 size={18} className="mr-2" />
              Edit Profile
            </Button>
            <Button
              onClick={handleLogOut}
              className="flex-1 h-12 rounded-2xl bg-accent text-accent-foreground hover:bg-accent/90"
            >
              <LogOut size={18} className="mr-2" />
              Log Out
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
        </>
      ) : null}

      {/* Loading bar - positioned directly on top of bottom nav */}
      {loading && (
        <div className="fixed bottom-20 left-0 right-0 max-w-[390px] mx-auto z-50">
          <div className="relative h-1.5 w-full overflow-hidden bg-secondary">
            <div className="absolute h-full w-1/3 animate-loading bg-accent rounded-full" />
          </div>
        </div>
      )}

      {/* Post Detail Modal */}
      {selectedPost && (
        <div className="fixed inset-0 bg-background z-50 flex flex-col max-w-[390px] mx-auto overflow-hidden">
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-4 border-b border-border flex-shrink-0">
            <button 
              onClick={handleClosePostDetail} 
              className="p-2 hover:bg-secondary rounded-xl transition-colors" 
              aria-label="Back"
            >
              <ArrowLeft size={24} className="text-foreground" />
            </button>
            <h1 className="text-lg font-bold text-foreground">Post</h1>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto">
            {/* Post Preview */}
            <div className="px-4 py-4">
              <div className="flex gap-3">
                <img
                  src={user?.avatar || "/placeholder.svg"}
                  alt={user?.displayName || "User"}
                  className="w-10 h-10 rounded-full bg-secondary"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-foreground truncate">{user?.displayName || "User"}</p>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    {selectedPost.createdAt && (
                      <p className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(selectedPost.createdAt), { addSuffix: true })}
                      </p>
                    )}
                    {selectedPost.locationName && (
                      <div className="flex items-center gap-1.5 flex-shrink-0 ml-auto">
                        <MapPin size={14} className="text-muted-foreground" />
                        <p className="text-xs text-muted-foreground truncate max-w-[120px]">{selectedPost.locationName}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-3 w-full aspect-[3/4] bg-secondary overflow-hidden relative">
                <img 
                  src={selectedPost.image || "/placeholder.svg"} 
                  alt={selectedPost.caption || "Post"} 
                  className="w-full h-full object-cover" 
                />
              </div>
              {/* Caption */}
              {selectedPost.caption && (
                <p className="text-sm text-foreground mt-3 px-4 text-balance">{selectedPost.caption}</p>
              )}
              {/* Likes and Comments Stats - Bottom Left */}
              <div className="flex items-center gap-3 mt-3 pl-2">
                <button
                  onClick={handleLikeToggle}
                  className="rounded-full bg-secondary flex items-center justify-center gap-2 px-4 py-2.5 min-w-[80px] hover:opacity-80 transition-opacity"
                  aria-label={selectedPost.userLiked ? "Unlike" : "Like"}
                >
                  <Heart 
                    size={20} 
                    className={selectedPost.userLiked ? "text-accent fill-accent" : "text-foreground"} 
                  />
                  <span className="text-base font-semibold text-foreground">{selectedPost.likes}</span>
                </button>
                <div className="rounded-full bg-secondary flex items-center justify-center gap-2 px-4 py-2.5 min-w-[80px]">
                  <MessageCircle size={20} className="text-foreground" />
                  <span className="text-base font-semibold text-foreground">{selectedPost.comments}</span>
                </div>
              </div>
            </div>

            {/* Comments List */}
            <div className="border-b border-border">
              {isLoadingComments ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 size={24} className="animate-spin text-muted-foreground" />
                </div>
              ) : comments.length === 0 ? (
                <div className="flex items-center justify-center py-8">
                  <p className="text-sm text-muted-foreground">No comments yet. Be the first to comment!</p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {comments.map((comment) => (
                    <div key={comment.id} className="px-4 py-4">
                      <div className="flex gap-3">
                        <img
                          src={comment.avatar || "/placeholder.svg"}
                          alt={comment.username}
                          className="w-10 h-10 rounded-full bg-secondary flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-baseline gap-2">
                            <p className="text-sm font-bold text-foreground">{comment.username}</p>
                            <p className="text-xs text-muted-foreground">{comment.time}</p>
                          </div>
                          <p className="text-sm text-foreground mt-1 text-balance">{comment.text}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Comment Input */}
          <div className="border-t border-border px-4 py-4 bg-card flex-shrink-0">
            <div className="flex gap-2">
              <img src={currentUserAvatar} alt="You" className="w-10 h-10 rounded-full bg-secondary flex-shrink-0" />
              <div className="flex-1 flex gap-2">
                <Input
                  placeholder="Add a comment..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  disabled={isPostingComment}
                  className="h-10 rounded-2xl bg-secondary text-foreground placeholder:text-muted-foreground border-0 focus:ring-2 focus:ring-accent"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault()
                      handlePostComment()
                    }
                  }}
                />
                <button
                  onClick={handlePostComment}
                  disabled={isPostingComment || !newComment.trim()}
                  className="p-2 min-h-[44px] min-w-[44px] bg-accent text-accent-foreground rounded-xl hover:bg-accent/90 transition-colors disabled:opacity-50 flex items-center justify-center"
                  aria-label="Send comment"
                >
                  {isPostingComment ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <BottomNav activeTab="profile" onNavigate={onNavigate} hasPostedToday={hasPostedToday} onMobileCameraCapture={onMobileCameraCapture} />
    </div>
  )
}

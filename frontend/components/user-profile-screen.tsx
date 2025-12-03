"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Grid3x3, ArrowLeft, Heart, MessageCircle, UserPlus, UserMinus, Send, Loader2, MapPin } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import { supabase } from "@/lib/supabase"

interface UserProfileScreenProps {
  userId: string
  onBack: () => void
  viewerHasPostedToday?: boolean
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

export default function UserProfileScreen({ userId, onBack, viewerHasPostedToday = true }: UserProfileScreenProps) {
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
  const [comments, setComments] = useState<Comment[]>([])
  const [isLoadingComments, setIsLoadingComments] = useState(false)
  const [newComment, setNewComment] = useState("")
  const [isPostingComment, setIsPostingComment] = useState(false)
  const [currentUserAvatar, setCurrentUserAvatar] = useState<string>("/placeholder.svg")
  const [currentUsername, setCurrentUsername] = useState<string>("you")
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)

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

  if (loading) {
    return (
      <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto">
        <div className="flex items-center justify-center h-full">
          <Loader2 className="w-8 h-8 animate-spin text-accent" />
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto">
        <header className="bg-background border-b border-border px-4 py-4">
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
      <header className="bg-background border-b border-border px-4 py-4">
        <div className="flex items-center gap-3">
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
      <div className="border-b border-border px-6 pt-6 pb-6">
        <div className="flex flex-col">
          <div className="flex items-center gap-4 mb-2 pt-4 pl-6">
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
              <div key={stat.label} className="text-center rounded-2xl py-2 px-1">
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
          <div className="relative">
            <div className={`grid grid-cols-3 gap-0 ${viewerHasPostedToday ? "" : "filter blur-sm pointer-events-none"}`}>
              {userPosts.map((post) => (
                <div
                  key={post.id}
                  onClick={() => viewerHasPostedToday && handlePostClick(post)}
                  className={`aspect-[3/4] overflow-hidden bg-muted transition-opacity ${
                    viewerHasPostedToday ? "hover:opacity-80 cursor-pointer" : ""
                  }`}
                >
                  <img src={post.image || "/placeholder.svg"} alt="Post thumbnail" className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
            {!viewerHasPostedToday && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="mx-8 rounded-2xl bg-background/85 backdrop-blur px-4 py-3 text-sm text-muted-foreground text-center border border-border">
                  Post today to unlock and view your friends' posts.
                </div>
              </div>
            )}
          </div>
        )}
      </section>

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
              <div className="mt-3 w-full aspect-[3/4] bg-secondary overflow-hidden">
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
    </div>
  )
}


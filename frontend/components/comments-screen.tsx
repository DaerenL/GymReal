"use client"

import { useState, useEffect } from "react"
import { ArrowLeft, Send, Loader2, Heart, MapPin } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import { Input } from "@/components/ui/input"
import { supabase } from "@/lib/supabase"

interface Comment {
  id: string
  avatar: string
  username: string
  text: string
  time: string
}

interface Post {
  id: string
  postId?: number
  avatar: string
  username: string
  image: string
  caption: string
  time?: string
  reactions?: number
  userReacted?: boolean
  locationName?: string | null
}

interface CommentsScreenProps {
  post: Post
  onBack: () => void
}

export default function CommentsScreen({ post, onBack }: CommentsScreenProps) {
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState("")
  const [isPosting, setIsPosting] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [currentUserAvatar, setCurrentUserAvatar] = useState<string>("/placeholder.svg")
  const [currentUsername, setCurrentUsername] = useState<string>("you")
  const [likes, setLikes] = useState<number>(post.reactions || 0)
  const [userLiked, setUserLiked] = useState<boolean>(post.userReacted || false)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)

  // Load comments and current user avatar
  useEffect(() => {
    const loadComments = async () => {
      if (!post.postId) {
        setIsLoading(false)
        return
      }

      try {
        setIsLoading(true)

        // Get current user info
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          setCurrentUserId(user.id)
          
          const { data: profile } = await supabase
            .from('profiles')
            .select('avatarUrl, username')
            .eq('userId', user.id)
            .single()
          
          if (profile) {
            if (profile.avatarUrl) {
              setCurrentUserAvatar(profile.avatarUrl)
            }
            if (profile.username) {
              setCurrentUsername(profile.username)
            }
          }

          // Fetch like status if not already provided
          if (post.reactions === undefined || post.userReacted === undefined) {
            const [likesResult, userLikeResult] = await Promise.all([
              supabase
                .from('likes')
                .select('likeId', { count: 'exact', head: true })
                .eq('postId', post.postId),
              supabase
                .from('likes')
                .select('likeId')
                .eq('postId', post.postId)
                .eq('userId', user.id)
                .maybeSingle()
            ])

            const likesCount = likesResult.count || 0
            const isLiked = !!userLikeResult.data

            setLikes(likesCount)
            setUserLiked(isLiked)
          } else {
            // Use the provided values
            setLikes(post.reactions)
            setUserLiked(post.userReacted)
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
          .eq('postId', post.postId)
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
        setIsLoading(false)
      }
    }

    loadComments()
  }, [post.postId])

  const handlePostComment = async () => {
    if (!newComment.trim() || !post.postId) return

    setIsPosting(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        console.error('User not authenticated')
        setIsPosting(false)
        return
      }

      // Insert comment into database
      const { data: newCommentData, error } = await supabase
        .from('comments')
        .insert({
          postId: post.postId,
          userId: user.id,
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
    } catch (error) {
      console.error('Error posting comment:', error)
    } finally {
      setIsPosting(false)
    }
  }

  const handleLikeToggle = async () => {
    if (!currentUserId || !post.postId) return

    const alreadyLiked = userLiked
    const nextLiked = !alreadyLiked

    // Optimistic update
    setUserLiked(nextLiked)
    setLikes(Math.max(0, likes + (nextLiked ? 1 : -1)))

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
      // Revert on error
      setUserLiked(alreadyLiked)
      setLikes(likes)
    }
  }

  return (
    <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-border">
        <button onClick={onBack} className="p-2 hover:bg-secondary rounded-xl transition-colors" aria-label="Back">
          <ArrowLeft size={24} className="text-foreground" />
        </button>
        <h1 className="text-lg font-bold text-foreground">Comments</h1>
      </div>

      {/* Original Post Preview */}
      <div className="px-4 py-4 border-b border-border">
        <div className="flex gap-3">
          <img
            src={post.avatar || "/placeholder.svg"}
            alt={post.username}
            className="w-10 h-10 rounded-full bg-secondary"
          />
          <div className="flex-1">
            <p className="text-sm font-bold text-foreground">{post.username}</p>
            {post.time && (
              <p className="text-xs text-muted-foreground mt-1">{post.time}</p>
            )}
          </div>
        </div>
        <div className="mt-3 w-full aspect-video bg-secondary rounded-2xl overflow-hidden relative">
          <img src={post.image || "/placeholder.svg"} alt={post.caption} className="w-full h-full object-cover" />
        </div>
        
        {/* Location/Address and Like Button Row */}
        <div className="flex items-center justify-between gap-3 mt-3">
          {/* Location/Address */}
          {post.locationName ? (
            <div className="flex items-start gap-2 flex-1 min-w-0">
              <MapPin size={16} className="text-muted-foreground flex-shrink-0 mt-0.5" />
              <p className="text-sm text-muted-foreground text-balance">{post.locationName}</p>
            </div>
          ) : (
            <div className="flex-1" />
          )}
          
          {/* Like Button - Right Aligned */}
          <button
            onClick={handleLikeToggle}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-all duration-200 flex-shrink-0 ${
              userLiked ? "bg-accent/20 text-accent" : "bg-secondary text-muted-foreground hover:text-foreground"
            }`}
            aria-label={userLiked ? "Unlike" : "Like"}
          >
            <Heart size={18} fill={userLiked ? "currentColor" : "none"} />
            <span className="text-sm font-semibold inline-flex justify-center min-w-[28px] tabular-nums">
              {likes}
            </span>
          </button>
        </div>
        
        {post.caption && (
          <p className="text-sm text-foreground mt-3 text-balance">{post.caption}</p>
        )}
      </div>

      {/* Comments List */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 size={24} className="animate-spin text-accent" />
          </div>
        ) : comments.length === 0 ? (
          <div className="flex items-center justify-center h-full">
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

      {/* Comment Input */}
      <div className="border-t border-border px-4 py-4 pb-safe bg-card">
        <div className="flex gap-2">
          <img src={currentUserAvatar} alt="You" className="w-10 h-10 rounded-full bg-secondary flex-shrink-0" />
          <div className="flex-1 flex gap-2">
            <Input
              placeholder="Add a comment..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              disabled={isPosting}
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
              disabled={isPosting || !newComment.trim()}
              className="p-2 min-h-[44px] min-w-[44px] bg-accent text-accent-foreground rounded-xl hover:bg-accent/90 transition-colors disabled:opacity-50 flex items-center justify-center"
              aria-label="Send comment"
            >
              {isPosting ? <Loader2 size={20} className="animate-spin text-accent-foreground" /> : <Send size={20} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

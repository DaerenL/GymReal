"use client"

import type { KeyboardEvent } from "react"
import { Heart, MessageCircle, MapPin } from "lucide-react"

interface Post {
  id: string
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

interface PostCardProps {
  post: Post
  onReact: () => void
  onComment?: () => void
  onProfileClick?: () => void
}

export default function PostCard({ post, onReact, onComment, onProfileClick }: PostCardProps) {
  const handleHeaderKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!onProfileClick) return
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      onProfileClick()
    }
  }

  return (
    <div className="bg-card rounded-2xl overflow-hidden">
      {/* Header */}
      <div
        className={`flex items-center gap-3 px-4 py-3 transition-colors ${
          onProfileClick ? "cursor-pointer hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" : ""
        }`}
        onClick={onProfileClick}
        role={onProfileClick ? "button" : undefined}
        tabIndex={onProfileClick ? 0 : undefined}
        onKeyDown={handleHeaderKeyDown}
      >
        <img
          src={post.avatar || "/placeholder.svg"}
          alt={post.username}
          className="w-10 h-10 rounded-full bg-secondary"
        />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-foreground truncate">{post.username}</p>
          <div className="flex items-center justify-between gap-2 mt-0.5">
            <p className="text-xs text-muted-foreground">{post.time}</p>
            {post.locationName && (
              <div className="flex items-center gap-1.5 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                <MapPin size={14} className="text-muted-foreground" />
                <p className="text-xs text-muted-foreground truncate max-w-[120px]">{post.locationName}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Image - Full bleed */}
      <div 
        className={`w-full aspect-square bg-secondary overflow-hidden relative ${onComment ? "cursor-pointer" : ""}`}
        onClick={onComment}
        role={onComment ? "button" : undefined}
        tabIndex={onComment ? 0 : undefined}
        onKeyDown={(e) => {
          if (onComment && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault()
            onComment()
          }
        }}
      >
        <img src={post.image || "/placeholder.svg"} alt={post.caption} className="w-full h-full object-cover" />
      </div>

      {/* Likes and Comments */}
      <div className="flex items-center gap-3 pl-2 pr-4 pt-3 pb-2">
        {/* React Button */}
        <button
          onClick={onReact}
          className={`flex items-center gap-2 min-h-[44px] min-w-[44px] px-3 rounded-xl transition-all duration-200 ${
            post.userReacted ? "bg-accent/20 text-accent" : "bg-secondary text-muted-foreground hover:text-foreground"
          }`}
          aria-label={post.userReacted ? "Unlike" : "Like"}
        >
          <Heart size={20} fill={post.userReacted ? "currentColor" : "none"} />
          <span className="text-sm font-semibold inline-flex justify-center min-w-[28px] tabular-nums">
            {post.reactions}
          </span>
        </button>

        {/* Comment Button */}
        <button
          onClick={onComment}
          className="flex items-center gap-2 min-h-[44px] min-w-[44px] px-3 bg-secondary text-muted-foreground rounded-xl hover:text-foreground transition-all duration-200"
          aria-label="Comment"
        >
          <MessageCircle size={20} />
          <span className="text-sm font-semibold inline-flex justify-center min-w-[28px] tabular-nums">
            {post.comments}
          </span>
        </button>
      </div>

      {/* Caption */}
      <div className="px-4 pt-1 pb-3">
        <p className="text-sm text-foreground leading-relaxed text-balance">{post.caption}</p>
      </div>
    </div>
  )
}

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
          <p className="text-xs text-muted-foreground">{post.time}</p>
        </div>
      </div>

      {/* Image - Full bleed */}
      <div className="w-full aspect-square bg-secondary overflow-hidden relative">
        <img src={post.image || "/placeholder.svg"} alt={post.caption} className="w-full h-full object-cover" />
        {/* Location badge - top right */}
        {post.locationName && (
          <div className="absolute top-3 right-3 bg-black/70 backdrop-blur-sm rounded-full px-3 py-1.5 flex items-center gap-1.5 max-w-[160px]">
            <MapPin size={14} className="text-accent" />
            <p className="text-white text-xs font-semibold truncate">{post.locationName}</p>
          </div>
        )}
      </div>

      {/* Caption */}
      <div className="px-4 pt-3 pb-1">
        <p className="text-sm text-foreground leading-relaxed text-balance">{post.caption}</p>
      </div>

      {/* Likes and Comments - Bottom Left */}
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
    </div>
  )
}

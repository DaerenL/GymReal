"use client"

import { useState } from "react"
import { ArrowLeft, Send, Loader2 } from "lucide-react"
import { Input } from "@/components/ui/input"

interface Comment {
  id: string
  avatar: string
  username: string
  text: string
  time: string
}

interface Post {
  id: string
  avatar: string
  username: string
  image: string
  caption: string
}

interface CommentsScreenProps {
  post: Post
  onBack: () => void
}

const mockComments: Comment[] = [
  {
    id: "1",
    avatar: "/user-avatar-1.png",
    username: "jordan.fit",
    text: "This is insane! Great work today 🔥",
    time: "5m ago",
  },
  {
    id: "2",
    avatar: "/diverse-user-avatar-set-2.png",
    username: "active_lifestyle",
    text: "Love the energy! Keep crushing it 💪",
    time: "12m ago",
  },
  {
    id: "3",
    avatar: "/diverse-user-avatars-3.png",
    username: "morning_runs",
    text: "Motivation goals right here",
    time: "28m ago",
  },
]

export default function CommentsScreen({ post, onBack }: CommentsScreenProps) {
  const [comments, setComments] = useState<Comment[]>(mockComments)
  const [newComment, setNewComment] = useState("")
  const [isPosting, setIsPosting] = useState(false)

  const handlePostComment = async () => {
    if (!newComment.trim()) return

    setIsPosting(true)
    await new Promise((resolve) => setTimeout(resolve, 800))

    const comment: Comment = {
      id: String(comments.length + 1),
      avatar: "/user-avatar-1.png",
      username: "you",
      text: newComment,
      time: "now",
    }

    setComments([comment, ...comments])
    setNewComment("")
    setIsPosting(false)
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
            <p className="text-sm text-foreground mt-1 text-balance">{post.caption}</p>
          </div>
        </div>
        <div className="mt-3 w-full aspect-video bg-secondary rounded-2xl overflow-hidden">
          <img src={post.image || "/placeholder.svg"} alt={post.caption} className="w-full h-full object-cover" />
        </div>
      </div>

      {/* Comments List */}
      <div className="flex-1 overflow-y-auto">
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
      </div>

      {/* Comment Input */}
      <div className="border-t border-border px-4 py-4 pb-safe bg-card">
        <div className="flex gap-2">
          <img src="/user-avatar-1.png" alt="You" className="w-10 h-10 rounded-full bg-secondary flex-shrink-0" />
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
              {isPosting ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

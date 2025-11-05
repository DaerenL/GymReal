"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { LogOut, Edit2 } from "lucide-react"
import BottomNav from "@/components/bottom-nav"

interface ProfileScreenProps {
  onNavigate?: (tab: string) => void
  onLogOut?: () => void
}

const userPosts = [
  { id: "1", image: "/athletic-action-shot-running.jpg" },
  { id: "2", image: "/gym-workout-weights.jpg" },
  { id: "3", image: "/nature-outdoor-adventure.jpg" },
  { id: "4", image: "/athletic-action-shot-running.jpg" },
  { id: "5", image: "/gym-workout-weights.jpg" },
  { id: "6", image: "/nature-outdoor-adventure.jpg" },
]

export default function ProfileScreen({ onNavigate, onLogOut }: ProfileScreenProps) {
  const [user] = useState({
    avatar: "/user-avatar-1.png",
    displayName: "Jonathan Estudillo",
    username: "@jonnyboy",
    streak: 12,
    postsThisWeek: 5,
    friends: 234,
  })

  const handleLogOut = () => {
    onLogOut?.()
  }

  return (
    <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto pb-24">
      {/* Header */}
      <header className="bg-secondary border-b border-border px-6 pt-6 pb-6">
        <div className="flex items-start gap-4">
          <img
            src={user.avatar || "/placeholder.svg"}
            alt={user.displayName}
            className="w-16 h-16 rounded-2xl object-cover bg-muted"
          />
          <div className="flex-1">
            <h1 className="text-xl font-bold text-foreground">{user.displayName}</h1>
            <p className="text-sm text-muted-foreground">{user.username}</p>
            <div className="flex items-center gap-2 mt-2">
              <div className="flex items-center gap-1 bg-accent/10 px-3 py-1 rounded-full">
                <span className="text-lg">🔥</span>
                <span className="text-sm font-semibold text-accent">{user.streak}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Stats Section */}
      <section className="px-6 py-6 grid grid-cols-2 gap-4">
        <div className="bg-secondary rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold text-accent">{user.postsThisWeek}</p>
          <p className="text-xs text-muted-foreground mt-1">Posts this week</p>
        </div>
        <div className="bg-secondary rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold text-accent">{user.friends}</p>
          <p className="text-xs text-muted-foreground mt-1">Friends</p>
        </div>
      </section>

      {/* Action Buttons */}
      <section className="px-6 flex gap-3 mb-6">
        <Button
          variant="outline"
          className="flex-1 h-12 rounded-2xl border-muted-foreground/30 hover:bg-secondary bg-transparent"
        >
          <Edit2 size={18} className="mr-2" />
          Edit Profile
        </Button>
        <Button
          onClick={handleLogOut}
          variant="destructive"
          className="flex-1 h-12 rounded-2xl bg-red-600 hover:bg-red-700 text-white"
        >
          <LogOut size={18} className="mr-2" />
          Log Out
        </Button>
      </section>

      {/* Posts Grid */}
      <section className="flex-1 overflow-y-auto px-6">
        <h2 className="text-lg font-bold text-foreground mb-4">Past Posts</h2>
        <div className="grid grid-cols-3 gap-3">
          {userPosts.map((post) => (
            <div
              key={post.id}
              className="aspect-square rounded-2xl overflow-hidden bg-muted border border-border hover:opacity-80 transition-opacity"
            >
              <img src={post.image || "/placeholder.svg"} alt="Post thumbnail" className="w-full h-full object-cover" />
            </div>
          ))}
        </div>
      </section>

      <BottomNav activeTab="profile" onNavigate={onNavigate} />
    </div>
  )
}

"use client"

import { useState, useEffect } from "react"
import { ArrowLeft, Loader2 } from "lucide-react"
import { supabase } from "@/lib/supabase"

interface FollowingListScreenProps {
  onBack: () => void
  onViewProfile?: (userId: string) => void
}

interface Following {
  userId: string
  username: string
  displayName: string
  avatarUrl: string | null
  bio: string | null
}

export default function FollowingListScreen({ onBack, onViewProfile }: FollowingListScreenProps) {
  const [following, setFollowing] = useState<Following[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    async function fetchFollowing() {
      try {
        // Get current user
        const { data: { user: authUser }, error: authError } = await supabase.auth.getUser()
        
        if (authError || !authUser) {
          setError("Failed to load user data")
          setLoading(false)
          return
        }

        // Fetch following - users that the current user is following
        // In the follows table: followerId is the one following, followingId is the one being followed
        // So we want: followerId = current user (they are following others)
        const { data: followsData, error: followsError } = await supabase
          .from('follows')
          .select('followingId')
          .eq('followerId', authUser.id)

        if (followsError) {
          console.error('Error fetching following:', followsError)
          setError("Failed to load following")
          setLoading(false)
          return
        }

        if (!followsData || followsData.length === 0) {
          setFollowing([])
          setLoading(false)
          return
        }

        // Get the following IDs
        const followingIds = followsData.map((follow: any) => follow.followingId)

        // Fetch profiles for all users being followed
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('userId, username, displayName, avatarUrl, bio')
          .in('userId', followingIds)

        if (profilesError) {
          console.error('Error fetching following profiles:', profilesError)
          setError("Failed to load following profiles")
          setLoading(false)
          return
        }

        // Transform the data
        const followingList: Following[] = (profilesData || []).map((profile: any) => ({
          userId: profile.userId,
          username: profile.username,
          displayName: profile.displayName || profile.displayname || profile.username,
          avatarUrl: profile.avatarUrl || profile.avatarurl || null,
          bio: profile.bio || null,
        }))

        setFollowing(followingList)
        setLoading(false)
      } catch (err) {
        console.error('Error fetching following:', err)
        setError("Failed to load following")
        setLoading(false)
      }
    }

    fetchFollowing()
  }, [])

  return (
    <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto">
      {/* Header */}
      <header className="bg-background border-b border-border px-4 py-4">
        <div className="flex items-center gap-3">
          <button 
            onClick={onBack} 
            className="p-2 hover:bg-background rounded-xl transition-colors" 
            aria-label="Back"
          >
            <ArrowLeft size={24} className="text-foreground" />
          </button>
          <h1 className="text-lg font-bold text-foreground">Following</h1>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-8 h-8 animate-spin text-accent" />
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-full px-6">
            <p className="text-muted-foreground text-center">{error}</p>
          </div>
        ) : following.length === 0 ? (
          <div className="flex items-center justify-center h-full px-6">
            <p className="text-muted-foreground text-center">Not following anyone yet</p>
          </div>
        ) : (
          <div className="py-4">
            {following.map((user) => (
              <div
                key={user.userId}
                onClick={() => onViewProfile?.(user.userId)}
                className="flex items-center gap-3 px-6 py-4 border-b border-border/50 hover:bg-secondary/50 transition-colors cursor-pointer"
              >
                <img
                  src={user.avatarUrl || "/user-avatar-1.png"}
                  alt={user.displayName}
                  className="w-12 h-12 rounded-full object-cover bg-muted"
                  onError={(e) => {
                    e.currentTarget.src = "/user-avatar-1.png"
                  }}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-foreground truncate">
                    {user.displayName}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    @{user.username}
                  </p>
                  {user.bio && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                      {user.bio}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}


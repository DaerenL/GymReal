"use client"

import { useState, useEffect } from "react"
import { ArrowLeft, Loader2 } from "lucide-react"
import { supabase } from "@/lib/supabase"

interface FollowersListScreenProps {
  onBack: () => void
  onViewProfile?: (userId: string) => void
}

interface Follower {
  userId: string
  username: string
  displayName: string
  avatarUrl: string | null
  bio: string | null
}

export default function FollowersListScreen({ onBack, onViewProfile }: FollowersListScreenProps) {
  const [followers, setFollowers] = useState<Follower[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    async function fetchFollowers() {
      try {
        // Get current user
        const { data: { user: authUser }, error: authError } = await supabase.auth.getUser()
        
        if (authError || !authUser) {
          setError("Failed to load user data")
          setLoading(false)
          return
        }

        // Fetch followers - users who are following the current user
        // In the follows table: followerId is the one following, followingId is the one being followed
        // So we want: followingId = current user (they are being followed)
        const { data: followsData, error: followsError } = await supabase
          .from('follows')
          .select('followerId')
          .eq('followingId', authUser.id)

        if (followsError) {
          console.error('Error fetching followers:', followsError)
          setError("Failed to load followers")
          setLoading(false)
          return
        }

        if (!followsData || followsData.length === 0) {
          setFollowers([])
          setLoading(false)
          return
        }

        // Get the follower IDs
        const followerIds = followsData.map((follow: any) => follow.followerId)

        // Fetch profiles for all followers
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('userId, username, displayName, avatarUrl, bio')
          .in('userId', followerIds)

        if (profilesError) {
          console.error('Error fetching follower profiles:', profilesError)
          setError("Failed to load follower profiles")
          setLoading(false)
          return
        }

        // Transform the data
        const followersList: Follower[] = (profilesData || []).map((profile: any) => ({
          userId: profile.userId,
          username: profile.username,
          displayName: profile.displayName || profile.displayname || profile.username,
          avatarUrl: profile.avatarUrl || profile.avatarurl || null,
          bio: profile.bio || null,
        }))

        setFollowers(followersList)
        setLoading(false)
      } catch (err) {
        console.error('Error fetching followers:', err)
        setError("Failed to load followers")
        setLoading(false)
      }
    }

    fetchFollowers()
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
          <h1 className="text-lg font-bold text-foreground">Followers</h1>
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
        ) : followers.length === 0 ? (
          <div className="flex items-center justify-center h-full px-6">
            <p className="text-muted-foreground text-center">No followers yet</p>
          </div>
        ) : (
          <div className="py-4">
            {followers.map((follower) => (
              <div
                key={follower.userId}
                onClick={() => onViewProfile?.(follower.userId)}
                className="flex items-center gap-3 px-6 py-4 border-b border-border/50 hover:bg-secondary/50 transition-colors cursor-pointer"
              >
                <img
                  src={follower.avatarUrl || "/user-avatar-1.png"}
                  alt={follower.displayName}
                  className="w-12 h-12 rounded-full object-cover bg-muted"
                  onError={(e) => {
                    e.currentTarget.src = "/user-avatar-1.png"
                  }}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-foreground truncate">
                    {follower.displayName}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    @{follower.username}
                  </p>
                  {follower.bio && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                      {follower.bio}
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


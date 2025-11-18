"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { LogOut, Edit2 } from "lucide-react"
import BottomNav from "@/components/bottom-nav"
import { supabase } from "@/lib/supabase"
import { cache } from "@/lib/cache"

interface ProfileScreenProps {
  onNavigate?: (tab: string) => void
  onLogOut?: () => void
}

interface UserPost {
  id: string
  image: string
}

export default function ProfileScreen({ onNavigate, onLogOut }: ProfileScreenProps) {
  const [user, setUser] = useState<{
    avatar: string
    displayName: string
    username: string
    streak: number
    postsThisWeek: number
    friends: number
  } | null>(null)
  const [userPosts, setUserPosts] = useState<UserPost[]>([])
  const [loading, setLoading] = useState(true)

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
            streak: cachedStreak?.currentStreak || cachedStreak?.currentstreak || 0,
            postsThisWeek: cachedProfile.postsThisWeek || 0,
            friends: 0,
          })
          setLoading(false) // Show cached data immediately
        }

        if (cachedPosts && cachedPosts.length > 0) {
          setUserPosts(cachedPosts)
        }

        // Fetch all data in parallel for fresh data
        const [profileResult, streakResult, postsWeekResult, allPostsResult] = await Promise.all([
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
              post_media (
                postMediaId,
                publicUrl
              )
            `)
            .eq('userId', authUser.id)
            .order('postDate', { ascending: false })
        ])

        const { data: profile, error: profileError } = profileResult
        const { data: streak, error: streakError } = streakResult
        const { data: posts, error: postsError } = postsWeekResult
        const { data: allPosts, error: allPostsError } = allPostsResult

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

        // Cache the fetched data
        if (profile) {
          cache.setProfile(authUser.id, profile)
        }
        if (streak) {
          cache.setStreak(authUser.id, streak)
        }

        const postsThisWeek = posts?.length || 0

        // Transform posts data to match the component's expected format
        const postsWithMedia: UserPost[] = (allPosts || []).map((post: any) => {
          const image = post.post_media && post.post_media.length > 0 
            ? post.post_media[0].publicUrl 
            : "/placeholder.svg"
          
          return {
            id: post.postId.toString(),
            image: image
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
            streak: streak?.currentStreak || streak?.currentstreak || 0,
            postsThisWeek: postsThisWeek,
            friends: 0, // TODO: Calculate from follows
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

  return (
    <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto pb-24">
      {user ? (
        <>
          {/* Header */}
          <header className="bg-secondary border-b border-border px-6 pt-6 pb-6">
            <div className="flex items-start gap-4">
              <img
                src={user.avatar || "/placeholder.svg"}
                alt={user.displayName}
                className="w-16 h-16 rounded-2xl object-cover bg-muted"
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
            {userPosts.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No posts yet</p>
            ) : (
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

      <BottomNav activeTab="profile" onNavigate={onNavigate} />
    </div>
  )
}

"use client"

import { useState, useEffect, useMemo } from "react"
import { RefreshCw, Search, X, UserPlus, Check, Hash, User } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { supabase } from "@/lib/supabase"

interface FeedTopBarProps {
  onRefresh: () => void
  isRefreshing: boolean
}

interface SearchResult {
  userId: string
  username: string
  displayName: string | null
  avatarUrl: string | null
  isFollowing: boolean
}

type SearchMode = "username" | "tag"

export default function FeedTopBar({ onRefresh, isRefreshing }: FeedTopBarProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set())
  const [searchMode, setSearchMode] = useState<SearchMode>("username")

  // Convert Set to stable string for dependency array
  const followingIdsString = useMemo(
    () => Array.from(followingIds).sort().join(','),
    [followingIds]
  )

  // Get current user ID and following list
  useEffect(() => {
    async function loadUserData() {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setCurrentUserId(user.id)
        
        // Load following list
        const { data: follows } = await supabase
          .from('follows')
          .select('followingId')
          .eq('followerId', user.id)
        
        if (follows) {
          setFollowingIds(new Set(follows.map(f => f.followingId)))
        }
      }
    }
    loadUserData()
  }, [])

  // Search for users
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([])
      return
    }

    const searchUsers = async () => {
      setIsSearching(true)
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return

        let query = supabase
          .from('profiles')
          .select('userId, username, displayName, avatarUrl')
          .neq('userId', user.id) // Exclude current user

        // Search by username or displayName (tag) based on mode
        if (searchMode === "username") {
          query = query.ilike('username', `%${searchQuery}%`)
        } else {
          // Search by displayName (tag-like search)
          query = query.ilike('displayName', `%${searchQuery}%`)
        }

        const { data: profiles, error } = await query.limit(10)

        if (error) {
          console.error('Error searching users:', error)
          return
        }

        if (profiles) {
          // Check which users are already being followed
          const results: SearchResult[] = profiles.map(profile => ({
            userId: profile.userId,
            username: profile.username,
            displayName: profile.displayName,
            avatarUrl: profile.avatarUrl,
            isFollowing: followingIds.has(profile.userId)
          }))
          setSearchResults(results)
        }
      } catch (error) {
        console.error('Error searching users:', error)
      } finally {
        setIsSearching(false)
      }
    }

    // Debounce search
    const timeoutId = setTimeout(searchUsers, 300)
    return () => clearTimeout(timeoutId)
  }, [searchQuery, searchMode, followingIdsString])

  const handleFollow = async (userId: string) => {
    if (!currentUserId) return

    try {
      const { error } = await supabase
        .from('follows')
        .insert({
          followerId: currentUserId,
          followingId: userId
        })

      if (error) {
        console.error('Error following user:', error)
        return
      }

      // Update local state
      setFollowingIds(prev => new Set([...prev, userId]))
      setSearchResults(prev =>
        prev.map(result =>
          result.userId === userId ? { ...result, isFollowing: true } : result
        )
      )
    } catch (error) {
      console.error('Error following user:', error)
    }
  }

  const handleUnfollow = async (userId: string) => {
    if (!currentUserId) return

    try {
      const { error } = await supabase
        .from('follows')
        .delete()
        .eq('followerId', currentUserId)
        .eq('followingId', userId)

      if (error) {
        console.error('Error unfollowing user:', error)
        return
      }

      // Update local state
      setFollowingIds(prev => {
        const newSet = new Set(prev)
        newSet.delete(userId)
        return newSet
      })
      setSearchResults(prev =>
        prev.map(result =>
          result.userId === userId ? { ...result, isFollowing: false } : result
        )
      )
    } catch (error) {
      console.error('Error unfollowing user:', error)
    }
  }

  const clearSearch = () => {
    setSearchQuery("")
    setSearchResults([])
  }

  return (
    <div className="sticky top-0 z-40 bg-background border-b border-border max-w-[390px] mx-auto w-full">
      <div className="flex items-center justify-between px-4 py-4 pt-safe">
        <h1 className="text-2xl font-bold text-foreground">Today's Feed</h1>

        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          className="p-2 hover:bg-secondary rounded-2xl transition-all duration-200 disabled:opacity-50"
          aria-label="Refresh feed"
        >
          <RefreshCw size={24} className={`text-accent ${isRefreshing ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Search Section */}
      <div className="px-4 pb-4">
        <div className="flex items-center gap-2 mb-2">
          <label className="text-xs text-muted-foreground">Search by:</label>
          <div className="flex gap-1 bg-secondary rounded-xl p-1">
            <button
              onClick={() => setSearchMode("username")}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors flex items-center gap-1 ${
                searchMode === "username"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <User size={12} />
              Username
            </button>
            <button
              onClick={() => setSearchMode("tag")}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors flex items-center gap-1 ${
                searchMode === "tag"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Hash size={12} />
              Tag
            </button>
          </div>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={18} />
          <Input
            type="text"
            placeholder={searchMode === "username" ? "Search username..." : "Search by tag/name..."}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 pr-10 h-10 rounded-2xl bg-secondary border-border"
          />
          {searchQuery && (
            <button
              onClick={clearSearch}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label="Clear search"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Search Results */}
        {searchQuery && (
          <div className="mt-2 bg-background border border-border rounded-2xl shadow-lg max-h-64 overflow-y-auto">
            {isSearching ? (
              <div className="p-4 text-center text-muted-foreground text-sm">Searching...</div>
            ) : searchResults.length > 0 ? (
              <div className="py-2">
                {searchResults.map((result) => (
                  <div
                    key={result.userId}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-secondary transition-colors"
                  >
                    <img
                      src={result.avatarUrl || "/user-avatar-1.png"}
                      alt={result.username}
                      className="w-10 h-10 rounded-full object-cover bg-muted"
                      onError={(e) => {
                        e.currentTarget.src = "/user-avatar-1.png"
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {result.displayName || result.username}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">@{result.username}</p>
                    </div>
                    <Button
                      onClick={() =>
                        result.isFollowing ? handleUnfollow(result.userId) : handleFollow(result.userId)
                      }
                      variant={result.isFollowing ? "outline" : "default"}
                      size="sm"
                      className="h-8 rounded-xl"
                    >
                      {result.isFollowing ? (
                        <>
                          <Check size={14} className="mr-1" />
                          Following
                        </>
                      ) : (
                        <>
                          <UserPlus size={14} className="mr-1" />
                          Add Friend
                        </>
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 text-center text-muted-foreground text-sm">
                No users found
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

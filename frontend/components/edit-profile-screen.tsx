"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { ArrowLeft, Camera, Trash2, Loader2 } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { cache } from "@/lib/cache"

interface EditProfileScreenProps {
  onBack: () => void
  onProfileUpdated?: () => void
}

interface UserPost {
  id: string
  postId: number
  image: string
  caption?: string | null
  postDate: string
}

export default function EditProfileScreen({ onBack, onProfileUpdated }: EditProfileScreenProps) {
  const [username, setUsername] = useState("")
  const [displayName, setDisplayName] = useState("")
  const [bio, setBio] = useState("")
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [userPosts, setUserPosts] = useState<UserPost[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [deletingPostId, setDeletingPostId] = useState<number | null>(null)
  const [postToDelete, setPostToDelete] = useState<number | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    async function loadProfile() {
      try {
        const { data: { user: authUser }, error: authError } = await supabase.auth.getUser()
        
        if (authError || !authUser) {
          setError("Failed to load user data")
          setLoading(false)
          return
        }

        // Load profile data
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('userId', authUser.id)
          .single()

        if (profileError) {
          console.error('Error loading profile:', profileError)
          setError("Failed to load profile")
          setLoading(false)
          return
        }

        // Set form values
        setUsername(profile.username || "")
        setDisplayName(profile.displayName || profile.displayname || "")
        setBio(profile.bio || "")
        setAvatarUrl(profile.avatarUrl || profile.avatarurl || null)

        // Load user posts
        const { data: posts, error: postsError } = await supabase
          .from('posts')
          .select(`
            postId,
            caption,
            postDate,
            post_media (
              postMediaId,
              publicUrl
            )
          `)
          .eq('userId', authUser.id)
          .order('postDate', { ascending: false })

        if (postsError) {
          console.error('Error loading posts:', postsError)
        } else {
          const postsWithMedia: UserPost[] = (posts || []).map((post: any) => {
            const image = post.post_media && post.post_media.length > 0 
              ? post.post_media[0].publicUrl 
              : "/placeholder.svg"
            
            return {
              id: post.postId.toString(),
              postId: post.postId,
              image: image,
              caption: post.caption || null,
              postDate: post.postDate
            }
          })
          setUserPosts(postsWithMedia)
        }

        setLoading(false)
      } catch (err) {
        console.error('Error loading profile:', err)
        setError("Failed to load profile data")
        setLoading(false)
      }
    }

    loadProfile()
  }, [])

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        setError("Please select an image file")
        return
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError("Image size must be less than 5MB")
        return
      }

      setAvatarFile(file)
      setError("")

      // Create preview
      const reader = new FileReader()
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSave = async () => {
    setError("")
    setSaving(true)

    try {
      const { data: { user: authUser }, error: authError } = await supabase.auth.getUser()
      
      if (authError || !authUser) {
        setError("Failed to authenticate")
        setSaving(false)
        return
      }

      // Validate username
      if (!username.trim()) {
        setError("Username is required")
        setSaving(false)
        return
      }

      // Check if username is already taken (by another user)
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('userId')
        .eq('username', username.trim())
        .neq('userId', authUser.id)
        .single()

      if (existingProfile) {
        setError("Username is already taken")
        setSaving(false)
        return
      }

      let finalAvatarUrl = avatarUrl

      // Upload new avatar if selected
      if (avatarFile) {
        try {
          // Generate filename
          const fileExt = avatarFile.name.split('.').pop()?.toLowerCase() || 'jpg'
          const timestamp = Date.now()
          const randomStr = Math.random().toString(36).substring(2, 9)
          const fileName = `avatar-${timestamp}-${randomStr}.${fileExt}`
          const filePath = fileName

          // Upload avatar
          const { data: uploadData, error: uploadError } = await supabase.storage
            .from('avatars')
            .upload(filePath, avatarFile, {
              cacheControl: '3600',
              upsert: false
            })

          if (uploadError) {
            throw new Error(uploadError.message || "Failed to upload avatar")
          }

          // Get public URL
          const { data: { publicUrl } } = supabase.storage
            .from('avatars')
            .getPublicUrl(uploadData.path)
          
          finalAvatarUrl = publicUrl
        } catch (uploadErr) {
          console.error('Error uploading avatar:', uploadErr)
          setError("Failed to upload avatar. Please try again.")
          setSaving(false)
          return
        }
      }

      // Update profile
      const updateData: any = {
        username: username.trim(),
        displayName: displayName.trim() || null,
        bio: bio.trim() || null,
        updatedAt: new Date().toISOString()
      }

      if (finalAvatarUrl) {
        updateData.avatarUrl = finalAvatarUrl
      }

      const { error: updateError } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('userId', authUser.id)

      if (updateError) {
        console.error('Error updating profile:', updateError)
        setError(updateError.message || "Failed to update profile")
        setSaving(false)
        return
      }

      // Clear cache to force refresh
      cache.clearAll(authUser.id)

      // Callback to refresh profile
      onProfileUpdated?.()

      // Go back to profile
      onBack()
    } catch (err) {
      console.error('Error saving profile:', err)
      setError(err instanceof Error ? err.message : "Failed to save profile")
      setSaving(false)
    }
  }

  const handleDeletePostClick = (postId: number) => {
    setPostToDelete(postId)
  }

  const handleConfirmDelete = async () => {
    if (!postToDelete) return

    setDeletingPostId(postToDelete)
    const postIdToDelete = postToDelete
    setPostToDelete(null)

    try {
      const { data: { user: authUser }, error: authError } = await supabase.auth.getUser()
      
      if (authError || !authUser) {
        setError("Failed to authenticate")
        setDeletingPostId(null)
        return
      }

      // Get post media to delete from storage
      const { data: postMedia } = await supabase
        .from('post_media')
        .select('storagePath')
        .eq('postId', postIdToDelete)

      // Delete post (cascade will delete media records)
      const { error: deleteError } = await supabase
        .from('posts')
        .delete()
        .eq('postId', postIdToDelete)
        .eq('userId', authUser.id)

      if (deleteError) {
        throw new Error(deleteError.message || "Failed to delete post")
      }

      // Delete media files from storage
      if (postMedia && postMedia.length > 0) {
        const pathsToDelete = postMedia
          .map((media: any) => media.storagePath)
          .filter((path: string) => path) // Filter out any null/undefined paths

        if (pathsToDelete.length > 0) {
          const { error: storageError } = await supabase.storage
            .from('post-images')
            .remove(pathsToDelete)

          if (storageError) {
            console.error('Error deleting media from storage:', storageError)
            // Continue even if storage deletion fails - post is already deleted
          }
        }
      }

      // Remove from local state
      setUserPosts(prev => prev.filter(post => post.postId !== postIdToDelete))

      // Clear cache
      cache.clearAll(authUser.id)

      setDeletingPostId(null)
    } catch (err) {
      console.error('Error deleting post:', err)
      setError(err instanceof Error ? err.message : "Failed to delete post")
      setDeletingPostId(null)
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

  return (
    <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto pb-24">
      {/* Header */}
      <header className="bg-secondary border-b border-border px-4 py-4">
        <div className="flex items-center gap-3">
          <button 
            onClick={onBack} 
            className="p-2 hover:bg-background rounded-xl transition-colors" 
            aria-label="Back"
          >
            <ArrowLeft size={24} className="text-foreground" />
          </button>
          <h1 className="text-lg font-bold text-foreground">Edit Profile</h1>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
            {error}
          </div>
        )}

        {/* Profile Picture */}
        <div className="mb-6">
          <label className="text-sm font-medium text-foreground block mb-2">
            Profile Picture
          </label>
          <div className="flex items-center gap-4">
            <div className="relative">
              <img
                src={avatarPreview || avatarUrl || "/user-avatar-1.png"}
                alt="Profile"
                className="w-20 h-20 rounded-full object-cover bg-muted"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 p-2 bg-accent text-accent-foreground rounded-full hover:bg-accent/90 transition-colors"
                aria-label="Change profile picture"
              >
                <Camera size={16} />
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
              disabled={saving}
            />
            <div className="flex-1">
              <p className="text-xs text-muted-foreground">
                Tap the camera icon to change your profile picture
              </p>
            </div>
          </div>
        </div>

        {/* Username */}
        <div className="mb-4">
          <label htmlFor="username" className="text-sm font-medium text-foreground block mb-2">
            Username <span className="text-destructive">*</span>
          </label>
          <Input
            id="username"
            type="text"
            placeholder="johndoe"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={saving}
            className="h-12 rounded-2xl bg-secondary text-foreground placeholder:text-muted-foreground border-0 focus:ring-2 focus:ring-accent"
          />
        </div>

        {/* Display Name */}
        <div className="mb-4">
          <label htmlFor="displayName" className="text-sm font-medium text-foreground block mb-2">
            Display Name
          </label>
          <Input
            id="displayName"
            type="text"
            placeholder="John Doe"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            disabled={saving}
            className="h-12 rounded-2xl bg-secondary text-foreground placeholder:text-muted-foreground border-0 focus:ring-2 focus:ring-accent"
          />
        </div>

        {/* Bio */}
        <div className="mb-6">
          <label htmlFor="bio" className="text-sm font-medium text-foreground block mb-2">
            Bio
          </label>
          <Textarea
            id="bio"
            placeholder="Tell us about yourself..."
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            disabled={saving}
            className="min-h-24 rounded-2xl bg-secondary text-foreground placeholder:text-muted-foreground border-0 focus:ring-2 focus:ring-accent resize-none"
            maxLength={150}
          />
          <p className="text-xs text-muted-foreground mt-1">
            {bio.length}/150 characters
          </p>
        </div>

        {/* Posts Section */}
        <div className="mb-6">
          <h2 className="text-base font-bold text-foreground mb-4">Your Posts</h2>
          {userPosts.length === 0 ? (
            <p className="text-muted-foreground text-sm text-center py-4">No posts yet</p>
          ) : (
            <div className="space-y-3">
              {userPosts.map((post) => (
                <div
                  key={post.id}
                  className="flex items-center gap-3 p-3 rounded-xl bg-secondary border border-border"
                >
                  <img
                    src={post.image || "/placeholder.svg"}
                    alt="Post"
                    className="w-16 h-16 rounded-lg object-cover bg-muted"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground font-medium truncate">
                      {post.caption || "No caption"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(post.postDate).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeletePostClick(post.postId)}
                    disabled={deletingPostId === post.postId || saving}
                    className="p-2 text-destructive hover:bg-destructive/10 rounded-lg transition-colors disabled:opacity-50"
                    aria-label="Delete post"
                  >
                    {deletingPostId === post.postId ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <Trash2 size={18} />
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Save Button */}
        <Button
          onClick={handleSave}
          disabled={saving || !username.trim()}
          className="w-full h-12 rounded-2xl bg-accent text-accent-foreground hover:bg-accent/90 disabled:opacity-50"
        >
          {saving ? (
            <>
              <Loader2 size={18} className="mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            "Save Changes"
          )}
        </Button>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={postToDelete !== null} onOpenChange={(open) => !open && setPostToDelete(null)}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)]">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Post</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this post? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-accent text-accent-foreground hover:bg-accent/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}


'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { supabase } from '@/lib/supabase'
import { Loader2, Upload, CheckCircle2, XCircle } from 'lucide-react'

export default function ManualPostPage() {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [caption, setCaption] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imageUrl, setImageUrl] = useState('')
  const [uploading, setUploading] = useState(false)
  const [creating, setCreating] = useState(false)
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setImageFile(file)
      setImageUrl('')
    }
  }

  const uploadImage = async () => {
    if (!imageFile) {
      setResult({ success: false, message: 'Please select an image file' })
      return
    }

    setUploading(true)
    setResult(null)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        throw new Error('Not logged in')
      }

      const fileName = `${Date.now()}_${imageFile.name}`
      const filePath = `${user.id}/${fileName}`

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('post-images')
        .upload(filePath, imageFile, {
          cacheControl: '3600',
          upsert: false,
          contentType: imageFile.type
        })

      if (uploadError) {
        throw uploadError
      }

      const { data: { publicUrl } } = supabase.storage
        .from('post-images')
        .getPublicUrl(uploadData.path)

      setImageUrl(publicUrl)
      setResult({ success: true, message: 'Image uploaded successfully!' })
    } catch (err: any) {
      setResult({ success: false, message: err.message || 'Failed to upload image' })
    } finally {
      setUploading(false)
    }
  }

  const createPost = async () => {
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setResult({ success: false, message: 'Invalid date format. Use YYYY-MM-DD' })
      return
    }

    if (!imageUrl && !imageFile) {
      setResult({ success: false, message: 'Please upload an image or provide an image URL' })
      return
    }

    setCreating(true)
    setResult(null)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        throw new Error('Not logged in')
      }

      // If we have a file but no URL, upload it first
      let finalImageUrl = imageUrl
      if (imageFile && !imageUrl) {
        const fileName = `${Date.now()}_${imageFile.name}`
        const filePath = `${user.id}/${fileName}`

        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('post-images')
          .upload(filePath, imageFile, {
            cacheControl: '3600',
            upsert: false,
            contentType: imageFile.type
          })

        if (uploadError) {
          throw uploadError
        }

        const { data: { publicUrl } } = supabase.storage
          .from('post-images')
          .getPublicUrl(uploadData.path)

        finalImageUrl = publicUrl
      }

      if (!finalImageUrl) {
        throw new Error('No image URL available')
      }

      // Check if post already exists for this date
      const { data: existingPost } = await supabase
        .from('posts')
        .select('postId')
        .eq('userId', user.id)
        .eq('postDate', date)
        .single()

      if (existingPost) {
        setResult({ 
          success: false, 
          message: `Post already exists for ${date}. PostId: ${existingPost.postId}` 
        })
        setCreating(false)
        return
      }

      // Create the post
      const { data: postData, error: postError } = await supabase
        .from('posts')
        .insert({
          userId: user.id,
          postDate: date,
          caption: caption || null
        })
        .select()
        .single()

      if (postError) {
        throw postError
      }

      // Create post_media entry
      const { error: mediaError } = await supabase
        .from('post_media')
        .insert({
          postId: postData.postId,
          storagePath: finalImageUrl,
          publicUrl: finalImageUrl,
          width: 0,
          height: 0
        })

      if (mediaError) {
        throw mediaError
      }

      setResult({ 
        success: true, 
        message: `✅ Post created successfully for ${date}! PostId: ${postData.postId}` 
      })
      
      // Reset form
      setCaption('')
      setImageFile(null)
      setImageUrl('')
    } catch (err: any) {
      setResult({ success: false, message: err.message || 'Failed to create post' })
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="min-h-screen bg-background p-6 max-w-2xl mx-auto">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Manual Post Injection</h1>
          <p className="text-muted-foreground">
            Create posts for any date. Useful for testing or backfilling previous days.
          </p>
        </div>

        <div className="space-y-4 bg-card p-6 rounded-lg border">
          {/* Date Input */}
          <div>
            <label className="block text-sm font-medium mb-2">Date (YYYY-MM-DD)</label>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full"
            />
          </div>

          {/* Caption Input */}
          <div>
            <label className="block text-sm font-medium mb-2">Caption (Optional)</label>
            <Textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Enter post caption..."
              className="w-full"
              rows={3}
            />
          </div>

          {/* Image Upload */}
          <div className="space-y-2">
            <label className="block text-sm font-medium">Image</label>
            
            <div className="flex gap-2">
              <Input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="flex-1"
              />
              <Button
                onClick={uploadImage}
                disabled={!imageFile || uploading}
                variant="outline"
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Upload
                  </>
                )}
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">OR</p>

            <Input
              type="url"
              placeholder="Or paste an image URL here"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="w-full"
            />
          </div>

          {/* Result Message */}
          {result && (
            <div className={`p-4 rounded-lg flex items-center gap-2 ${
              result.success 
                ? 'bg-green-500/10 text-green-600 border border-green-500/20' 
                : 'bg-red-500/10 text-red-600 border border-red-500/20'
            }`}>
              {result.success ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : (
                <XCircle className="h-5 w-5" />
              )}
              <p className="text-sm">{result.message}</p>
            </div>
          )}

          {/* Create Post Button */}
          <Button
            onClick={createPost}
            disabled={creating || (!imageUrl && !imageFile)}
            className="w-full"
            size="lg"
          >
            {creating ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Creating Post...
              </>
            ) : (
              'Create Post'
            )}
          </Button>
        </div>

        {/* Instructions */}
        <div className="bg-muted/50 p-4 rounded-lg text-sm space-y-2">
          <h3 className="font-semibold">Instructions:</h3>
          <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
            <li>Select a date (can be any past or future date)</li>
            <li>Enter an optional caption</li>
            <li>Either upload an image file or paste an image URL</li>
            <li>Click "Create Post"</li>
            <li>The post will be created for the specified date</li>
          </ol>
        </div>
      </div>
    </div>
  )
}



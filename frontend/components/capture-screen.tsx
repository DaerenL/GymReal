"use client"

import { useState, useEffect, useRef } from "react"
import { ArrowLeft, Camera, Loader2, RotateCw, Send, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import BottomNav from "@/components/bottom-nav"
import { supabase } from "@/lib/supabase"

interface CaptureScreenProps {
  onPostSuccess: () => void
  onBack: () => void
  onNavigate: (tab: string) => void
}

export default function CaptureScreen({ onPostSuccess, onBack, onNavigate }: CaptureScreenProps) {
  const [caption, setCaption] = useState("")
  const [isPosting, setIsPosting] = useState(false)
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user")
  const [photoTaken, setPhotoTaken] = useState(false)
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null)
  const [error, setError] = useState<string>("")
  const [cameraError, setCameraError] = useState<string>("")
  
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Initialize camera on mount and when facing mode changes
  useEffect(() => {
    startCamera()
    return () => {
      stopCamera()
      // Clean up captured photo URL
      if (capturedPhoto) {
        URL.revokeObjectURL(capturedPhoto)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facingMode])

  const startCamera = async () => {
    try {
      setCameraError("")
      stopCamera() // Stop any existing stream

      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      }

      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      streamRef.current = stream
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.play()
      }
    } catch (err) {
      console.error('Error accessing camera:', err)
      setCameraError("Could not access camera. Please check permissions.")
    }
  }

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }

  const handleTakePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return

    const video = videoRef.current
    const canvas = canvasRef.current
    const context = canvas.getContext('2d')

    if (!context) return

    // Set canvas dimensions to match video
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight

    // Draw video frame to canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height)

    // Convert to blob and create preview URL
    canvas.toBlob((blob) => {
      if (blob) {
        const photoUrl = URL.createObjectURL(blob)
        setCapturedPhoto(photoUrl)
        setPhotoTaken(true)
        stopCamera()
      }
    }, 'image/jpeg', 0.9)
  }

  const handleRetake = () => {
    setCaption("")
    setPhotoTaken(false)
    if (capturedPhoto) {
      URL.revokeObjectURL(capturedPhoto)
    }
    setCapturedPhoto(null)
    setError("")
    startCamera()
  }

  const handleFlipCamera = () => {
    setFacingMode(prev => prev === "user" ? "environment" : "user")
  }

  const handlePost = async () => {
    if (!photoTaken || !capturedPhoto || !canvasRef.current) return

    setIsPosting(true)
    setError("")

    try {
      // Get current user
      const { data: { user: authUser }, error: authError } = await supabase.auth.getUser()
      
      if (authError || !authUser) {
        setError("You must be logged in to post")
        setIsPosting(false)
        return
      }

      // Convert canvas to blob for upload
      const blob = await new Promise<Blob | null>((resolve) => {
        canvasRef.current?.toBlob(resolve, 'image/jpeg', 0.9)
      })

      if (!blob) {
        setError("Failed to process image")
        setIsPosting(false)
        return
      }

      // Generate filename
      const timestamp = Date.now()
      const randomStr = Math.random().toString(36).substring(2, 9)
      const fileName = `post-${timestamp}-${randomStr}.jpg`
      const filePath = `${authUser.id}/${fileName}`

      // Upload to Supabase storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('post-images')
        .upload(filePath, blob, {
          cacheControl: '3600',
          upsert: false,
          contentType: 'image/jpeg'
        })

      if (uploadError) {
        console.error('Upload error:', uploadError)
        setError(uploadError.message || "Failed to upload image")
        setIsPosting(false)
        return
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('post-images')
        .getPublicUrl(uploadData.path)

      // Get today's date in UTC
      const today = new Date().toISOString().split('T')[0]

      // Check if user already posted today
      const { data: existingPost } = await supabase
        .from('posts')
        .select('postId')
        .eq('userId', authUser.id)
        .eq('postDate', today)
        .single()

      if (existingPost) {
        setError("You've already posted today!")
        setIsPosting(false)
        return
      }

      // Get image dimensions
      const img = new Image()
      img.src = capturedPhoto
      await new Promise((resolve) => {
        img.onload = resolve
      })
      const width = img.width
      const height = img.height

      // Create post
      const { data: postData, error: postError } = await supabase
        .from('posts')
        .insert({
          userId: authUser.id,
          postDate: today,
          caption: caption || null
        })
        .select()
        .single()

      if (postError) {
        console.error('Post creation error:', postError)
        setError(postError.message || "Failed to create post")
        setIsPosting(false)
        return
      }

      // Create post_media entry
      const { error: mediaError } = await supabase
        .from('post_media')
        .insert({
          postId: postData.postId,
          storagePath: uploadData.path,
          publicUrl: publicUrl,
          width: width,
          height: height
        })

      if (mediaError) {
        console.error('Media creation error:', mediaError)
        setError("Post created but failed to save media")
        setIsPosting(false)
        return
      }

      // Success!
      onPostSuccess()
    } catch (err) {
      console.error('Error posting:', err)
      setError("An unexpected error occurred. Please try again.")
      setIsPosting(false)
    }
  }

  return (
    <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto">
      <div className="flex items-center justify-between px-4 py-4 border-b border-border">
        <button onClick={onBack} className="p-2 hover:bg-secondary rounded-xl transition-colors" aria-label="Back">
          <ArrowLeft size={24} className="text-foreground" />
        </button>
        <h1 className="text-lg font-bold text-foreground">New Post</h1>
        <div className="w-10" />
      </div>

      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Camera Preview / Photo Preview */}
        <div className="relative w-full aspect-square bg-secondary overflow-hidden flex-shrink-0">
          {!photoTaken ? (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${facingMode === "user" ? "scale-x-[-1]" : ""}`}
              />
              {cameraError && (
                <div className="absolute inset-0 flex items-center justify-center bg-secondary/90 p-6">
                  <div className="text-center">
                    <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-3" />
                    <p className="text-destructive text-sm font-semibold mb-2">Camera Error</p>
                    <p className="text-muted-foreground text-xs mb-4">{cameraError}</p>
                    <Button
                      onClick={startCamera}
                      variant="outline"
                      className="text-xs"
                    >
                      Try Again
                    </Button>
                  </div>
                </div>
              )}
            </>
          ) : (
            capturedPhoto && (
              <img
                src={capturedPhoto}
                alt="Captured photo"
                className="w-full h-full object-cover"
              />
            )
          )}
          {/* Hidden canvas for photo capture */}
          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* Error Message */}
        {error && (
          <div className="px-4 pt-3">
            <div className="bg-destructive/10 border border-destructive/30 rounded-xl px-4 py-3">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          </div>
        )}

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-card border-t border-border">
          {!photoTaken && (
            <>
              <button
                onClick={handleTakePhoto}
                disabled={isPosting || !!cameraError}
                className="w-full h-12 rounded-2xl bg-accent text-accent-foreground font-semibold hover:bg-accent/90 transition-all duration-200 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Camera size={20} />
                Take Photo
              </button>

              <button
                onClick={handleFlipCamera}
                disabled={isPosting || !!cameraError}
                className="w-full h-12 rounded-2xl bg-secondary text-foreground font-semibold hover:bg-secondary/80 transition-all duration-200 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <RotateCw size={20} />
                Flip Camera
              </button>
            </>
          )}

          <div className="space-y-2">
            <label htmlFor="caption" className="text-sm font-medium text-foreground block">
              Add a caption...
            </label>
            <Textarea
              id="caption"
              placeholder="What's on your mind?"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              disabled={isPosting}
              className="h-16 rounded-2xl bg-secondary text-foreground placeholder:text-muted-foreground border-0 focus:ring-2 focus:ring-accent resize-none"
            />
          </div>
        </div>

        {/* Action Buttons - Fixed at Bottom */}
        <div className="flex-shrink-0 px-4 py-3 bg-card border-t border-border flex gap-3">
          <Button
            onClick={handleRetake}
            disabled={isPosting}
            variant="outline"
            className="flex-1 h-12 rounded-2xl font-semibold bg-transparent"
          >
            Retake
          </Button>
          <Button
            onClick={handlePost}
            disabled={isPosting || !photoTaken}
            className="flex-1 h-12 rounded-2xl bg-accent text-accent-foreground font-semibold hover:bg-accent/90 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isPosting ? (
              <>
                <Loader2 size={20} className="animate-spin" />
                Posting...
              </>
            ) : (
              <>
                <Send size={20} />
                Post
              </>
            )}
          </Button>
        </div>
      </div>

      <BottomNav activeTab="capture" onNavigate={onNavigate} />
    </div>
  )
}

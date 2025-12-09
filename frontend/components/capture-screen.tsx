"use client"

import { useState, useEffect, useRef } from "react"
import { ArrowLeft, Camera, Loader2, RotateCw, Send, AlertCircle, Zap, MapPin } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { supabase } from "@/lib/supabase"

interface CaptureScreenProps {
  onPostSuccess: () => void
  onBack: () => void
  onNavigate: (tab: string) => void
  preloadedPhoto?: string | null
}

export default function CaptureScreen({ onPostSuccess, onBack, onNavigate, preloadedPhoto }: CaptureScreenProps) {
  const [caption, setCaption] = useState("")
  const [isPosting, setIsPosting] = useState(false)
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user")
  const [photoTaken, setPhotoTaken] = useState(false)
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null)
  const [error, setError] = useState<string>("")
  const [cameraError, setCameraError] = useState<string>("")
  const [cameraReady, setCameraReady] = useState(false)
  const [zoomLevel, setZoomLevel] = useState<number>(1)
  const [hasPostedToday, setHasPostedToday] = useState<boolean | null>(null)
  const [checkingPostStatus, setCheckingPostStatus] = useState(true)
  const [location, setLocation] = useState<{ latitude: number; longitude: number; locationName: string | null } | null>(null)
  
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  // Detect if we're on mobile
  const isMobile = typeof window !== 'undefined' && (
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
    (window.matchMedia && window.matchMedia('(max-width: 768px)').matches)
  )

  useEffect(() => {
    async function checkPostedToday() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
          setHasPostedToday(false)
          setCheckingPostStatus(false)
          return
        }

        const today = new Date().toISOString().split("T")[0]
        const { count, error } = await supabase
          .from('posts')
          .select('postId', { count: 'exact', head: true })
          .eq('userId', user.id)
          .eq('postDate', today)

        if (error) {
          console.error('Error checking post status:', error)
          setHasPostedToday(false)
        } else {
          setHasPostedToday((count ?? 0) > 0)
        }
      } catch (err) {
        console.error('Error checking post status:', err)
        setHasPostedToday(false)
      } finally {
        setCheckingPostStatus(false)
      }
    }

    checkPostedToday()
  }, [])

  // Handle preloaded photo from mobile camera
  useEffect(() => {
    if (preloadedPhoto) {
      setCapturedPhoto(preloadedPhoto)
      setPhotoTaken(true)
      
      // Try to get location
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const latitude = position.coords.latitude
          const longitude = position.coords.longitude
          const locationName = await getLocationName(latitude, longitude)
          setLocation({ latitude, longitude, locationName })
        },
        () => {
          // Location is optional
          setLocation(null)
        },
        { enableHighAccuracy: true, timeout: 10000 }
      )
    }
  }, [preloadedPhoto])

  // Start camera immediately on mount - no conditions, just start it
  useEffect(() => {
    // Only skip if we have a preloaded photo (from mobile)
    if (!preloadedPhoto) {
      console.log('Starting camera automatically...')
      // Start camera immediately - no delays, no conditions
      startCamera().catch(err => {
        console.error('Failed to start camera:', err)
      })
      
      return () => {
        console.log('Cleaning up camera')
        stopCamera()
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Stop camera if user already posted today
  useEffect(() => {
    if (!preloadedPhoto && hasPostedToday === true) {
      stopCamera()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasPostedToday])

  // Restart camera when facing mode changes
  useEffect(() => {
    if (!preloadedPhoto && hasPostedToday !== true) {
      // Only restart if camera was already started
      if (streamRef.current || videoRef.current?.srcObject) {
        startCamera() // Restart with new facing mode
        return () => {
          stopCamera()
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facingMode])

  const startCamera = async () => {
    try {
      console.log('startCamera called, facingMode:', facingMode)
      setCameraError("")
      setCameraReady(false)
      stopCamera() // Stop any existing stream

      // Check if getUserMedia is available
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('getUserMedia is not supported in this browser')
      }

      let constraints: MediaStreamConstraints = {
        video: {
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      }

      console.log('Requesting camera access with constraints:', constraints)
      let stream: MediaStream
      
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints)
        console.log('Camera stream obtained:', stream)
      } catch (err: any) {
        // If facingMode fails, try without it (for desktop webcams)
        if (err.name === 'OverconstrainedError' || err.name === 'ConstraintNotSatisfiedError') {
          console.log('facingMode not supported, trying without it')
          constraints = {
            video: {
              width: { ideal: 1280 },
              height: { ideal: 720 }
            },
            audio: false
          }
          stream = await navigator.mediaDevices.getUserMedia(constraints)
          console.log('Camera stream obtained (fallback):', stream)
        } else {
          throw err
        }
      }
      streamRef.current = stream
      
      if (videoRef.current) {
        const video = videoRef.current
        video.srcObject = stream
        
        // Set up event listener for when video starts playing
        const onPlaying = () => {
          setCameraReady(true)
          video.removeEventListener('playing', onPlaying)
        }
        video.addEventListener('playing', onPlaying)
        
        // Also listen for loadedmetadata to try playing
        const onLoadedMetadata = async () => {
          video.removeEventListener('loadedmetadata', onLoadedMetadata)
          try {
            await video.play()
          } catch (err) {
            console.error('Play error:', err)
          }
        }
        video.addEventListener('loadedmetadata', onLoadedMetadata)
        
        // If video is already ready, play it immediately
        if (video.readyState >= 1) {
          try {
            await video.play()
          } catch (err) {
            console.error('Play error:', err)
          }
        }
        
        // Fallback: if stream is active, mark as ready after a delay
        // This ensures we show the feed even if events don't fire
        setTimeout(() => {
          if (videoRef.current && videoRef.current.srcObject === stream && stream.active) {
            setCameraReady(true)
          }
        }, 500)
      }
    } catch (err: any) {
      console.error('Error accessing camera:', err)
      
      // Check if it's a permission denied error
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setCameraError("Camera permission denied. Please allow camera access in your browser settings.")
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setCameraError("No camera found. Please connect a camera device.")
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        setCameraError("Camera is already in use by another application.")
      } else if (err.name === 'OverconstrainedError' || err.name === 'ConstraintNotSatisfiedError') {
        setCameraError("Camera doesn't support the required settings.")
      } else if (window.location.protocol === 'http:' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
        // HTTP access from network (not localhost) - browsers require HTTPS for camera
        setCameraError("Camera requires HTTPS. Mobile browsers block camera access over HTTP. Please use HTTPS or access from localhost on your computer.")
      } else {
        setCameraError("Could not access camera. Please check permissions and try again.")
      }
    }
  }

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.pause()
      videoRef.current.srcObject = null
    }
    setCameraReady(false)
  }

  const getLocationName = async (latitude: number, longitude: number): Promise<string | null> => {
    try {
      const response = await fetch(
        `/api/reverse-geocode?lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`,
        { cache: "no-store" },
      )

      if (!response.ok) {
        return `(${latitude.toFixed(3)}, ${longitude.toFixed(3)})`
      }

      const data = await response.json()
      return data.name || `(${latitude.toFixed(3)}, ${longitude.toFixed(3)})`
    } catch (error) {
      console.error("Error fetching location name:", error)
      return `(${latitude.toFixed(3)}, ${longitude.toFixed(3)})`
    }
  }

  const handleTakePhoto = async () => {
    if (!videoRef.current || !canvasRef.current) return

    const video = videoRef.current
    const canvas = canvasRef.current
    const context = canvas.getContext('2d')

    if (!context) return

    const videoWidth = video.videoWidth || video.clientWidth
    const videoHeight = video.videoHeight || video.clientHeight

    if (videoWidth === 0 || videoHeight === 0) {
      return
    }

    // Set canvas dimensions to match video
    canvas.width = videoWidth
    canvas.height = videoHeight

    // Handle front camera mirroring
    if (facingMode === "user") {
      // Flip horizontally for front camera
      context.translate(canvas.width, 0)
      context.scale(-1, 1)
      context.drawImage(video, 0, 0, canvas.width, canvas.height)
      // Reset transform
      context.setTransform(1, 0, 0, 1, 0, 0)
    } else {
      // Back camera - no flipping needed
      context.drawImage(video, 0, 0, canvas.width, canvas.height)
    }

    // Convert to data URL for immediate display
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9)
    setCapturedPhoto(dataUrl)
    setPhotoTaken(true)
    stopCamera()

    // Get location when photo is taken
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        })
      })

      const latitude = position.coords.latitude
      const longitude = position.coords.longitude
      
      // Get location name (reverse geocoding)
      const locationName = await getLocationName(latitude, longitude)
      
      setLocation({
        latitude,
        longitude,
        locationName
      })
    } catch (error) {
      console.error('Error getting location:', error)
      // Location is optional, so we continue without it
      setLocation(null)
    }
  }

  const handleRetake = () => {
    setCaption("")
    setPhotoTaken(false)
    setCapturedPhoto(null)
    setError("")
    setLocation(null)
    startCamera()
  }

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Validate it's an image
    if (!file.type.startsWith('image/')) {
      setError("Please select an image file")
      return
    }

    // Read file as data URL
    const reader = new FileReader()
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string
      setCapturedPhoto(dataUrl)
      setPhotoTaken(true)
      stopCamera()
      
      // Try to get location
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const latitude = position.coords.latitude
          const longitude = position.coords.longitude
          const locationName = await getLocationName(latitude, longitude)
          setLocation({ latitude, longitude, locationName })
        },
        () => {
          // Location is optional
          setLocation(null)
        },
        { enableHighAccuracy: true, timeout: 10000 }
      )
    }
    reader.onerror = () => {
      setError("Failed to read image file")
    }
    reader.readAsDataURL(file)
    
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleFlipCamera = () => {
    setFacingMode(prev => prev === "user" ? "environment" : "user")
  }

  const updateUserStreak = async (userId: string) => {
    try {
      const now = new Date()
      const nowIso = now.toISOString()

      const { data: streakData, error: streakError } = await supabase
        .from('streaks')
        .select('currentStreak, longestStreak')
        .eq('userId', userId)
        .maybeSingle()

      if (streakError) {
        console.error('Error fetching streak data:', streakError)
      }

      const { data: recentPosts, error: recentPostsError } = await supabase
        .from('posts')
        .select('postId, postDate, createdAt')
        .eq('userId', userId)
        .order('createdAt', { ascending: false })
        .limit(90)

      if (recentPostsError) {
        console.error('Error loading recent posts for streak:', recentPostsError)
        return
      }

      const uniqueDays: { createdAt: string; postDate: string }[] = []
      const seenDates = new Set<string>()

      ;(recentPosts ?? []).forEach((post) => {
        const dateKey = post.postDate || (post.createdAt ? post.createdAt.split('T')[0] : null)
        if (!dateKey || seenDates.has(dateKey)) return
        uniqueDays.push({
          postDate: dateKey,
          createdAt: post.createdAt || `${dateKey}T00:00:00Z`,
        })
        seenDates.add(dateKey)
      })

      if (uniqueDays.length === 0) {
        const { error: upsertError } = await supabase
          .from('streaks')
          .upsert(
            {
              userId,
              currentStreak: 0,
              longestStreak: streakData?.longestStreak ?? 0,
              lastPostDate: null,
              updatedAt: nowIso,
            },
            { onConflict: 'userId' },
          )
        if (upsertError) {
          console.error('Error resetting streak:', upsertError)
        }
        return
      }

      const diffHours = (a: string, b: string) =>
        Math.abs(new Date(a).getTime() - new Date(b).getTime()) / 36e5

      let currentStreak = 1
      for (let i = 1; i < uniqueDays.length; i++) {
        if (diffHours(uniqueDays[i - 1].createdAt, uniqueDays[i].createdAt) <= 48) {
          currentStreak += 1
        } else {
          break
        }
      }

      let longestComputed = uniqueDays.length > 0 ? 1 : 0
      let temp = longestComputed
      for (let i = 1; i < uniqueDays.length; i++) {
        if (diffHours(uniqueDays[i - 1].createdAt, uniqueDays[i].createdAt) <= 48) {
          temp += 1
        } else {
          temp = 1
        }
        longestComputed = Math.max(longestComputed, temp)
      }

      const previousLongest = streakData?.longestStreak ?? 0
      const finalLongest = Math.max(previousLongest, longestComputed)
      const latestCreatedAt = uniqueDays[0].createdAt

      const { error: upsertError } = await supabase
        .from('streaks')
        .upsert(
          {
            userId,
            currentStreak,
            longestStreak: finalLongest,
            lastPostDate: latestCreatedAt,
            updatedAt: nowIso,
          },
          { onConflict: 'userId' },
        )

      if (upsertError) {
        console.error('Error updating streak:', upsertError)
      }
    } catch (error) {
      console.error('Error handling streak update:', error)
    }
  }

  const handlePost = async () => {
    if (!photoTaken || !capturedPhoto) {
      setError("Please take a photo first")
      return
    }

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

      // Convert data URL to blob for upload
      if (!capturedPhoto || !capturedPhoto.startsWith('data:')) {
        setError("Failed to process image")
        setIsPosting(false)
        return
      }

      let blob: Blob
      try {
        // Convert data URL to blob
        const base64Data = capturedPhoto.split(',')[1]
        const byteCharacters = atob(base64Data)
        const byteNumbers = new Array(byteCharacters.length)
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i)
        }
        const byteArray = new Uint8Array(byteNumbers)
        blob = new Blob([byteArray], { type: 'image/jpeg' })

        if (!blob || blob.size === 0) {
          setError("Failed to process image")
          setIsPosting(false)
          return
        }
      } catch (blobError) {
        console.error('Error converting image to blob:', blobError)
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
      let width = 0
      let height = 0
      try {
        const img = new Image()
        img.src = capturedPhoto
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve()
          img.onerror = () => reject(new Error('Failed to load image'))
          // Timeout after 5 seconds
          setTimeout(() => reject(new Error('Image load timeout')), 5000)
        })
        width = img.width
        height = img.height
      } catch (imgError) {
        console.error('Error getting image dimensions:', imgError)
        // Continue with default dimensions if we can't get them
        width = 0
        height = 0
      }

      // Create post
      const { data: postData, error: postError } = await supabase
        .from('posts')
        .insert({
          userId: authUser.id,
          postDate: today,
          caption: caption || null,
          latitude: location?.latitude || null,
          longitude: location?.longitude || null,
          locationName: location?.locationName || null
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

      // Update streak after successful post
      await updateUserStreak(authUser.id)

      // Success!
      onPostSuccess()
    } catch (err) {
      console.error('Error posting:', err)
      setError("An unexpected error occurred. Please try again.")
      setIsPosting(false)
    }
  }

  if (checkingPostStatus || hasPostedToday === null) {
    return (
      <div className="flex items-center justify-center h-screen bg-background max-w-[390px] mx-auto">
        <div className="w-6 h-6 border-[3px] border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (hasPostedToday) {
    return (
      <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto px-6 py-8 text-center space-y-6">
        <div className="flex flex-col items-center justify-center flex-1 space-y-4 px-4">
          <div className="text-6xl">✅</div>
          <h1 className="text-2xl font-bold text-foreground">You've already posted today</h1>
          <p className="text-muted-foreground text-sm leading-relaxed max-w-sm">
            Come back tomorrow to capture another moment and keep your streak going.
          </p>
          <Button onClick={onBack} className="mt-4 rounded-2xl px-6">
            Go Back
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto">
      {!photoTaken ? (
        <>
          {/* Top Bar */}
          <div className="flex items-center justify-between px-4 py-4 bg-black z-10">
            <button 
              onClick={onBack} 
              className="p-2 hover:bg-black/50 rounded-full transition-colors" 
              aria-label="Back"
            >
              <ArrowLeft size={24} className="text-white" />
            </button>
            <h1 className="text-xl font-bold text-white">New Post</h1>
            <div className="w-10" />
          </div>

          {/* Camera Preview or Placeholder */}
          <div className="relative flex-1 overflow-hidden bg-black flex items-center justify-center">
            {/* Capture Frame Box - Shows what will be captured */}
            <div className="relative w-full max-w-sm aspect-[3/4] overflow-hidden">
              {/* Video Feed - Always show live preview */}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`absolute inset-0 w-full h-full object-cover ${facingMode === "user" ? "scale-x-[-1]" : ""}`}
              />

              {/* Error state - only show if there's an actual error */}
              {cameraError && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/90 z-10">
                  <div className="text-center px-4">
                    <p className="text-white text-sm">{cameraError}</p>
                  </div>
                </div>
              )}

              {/* Camera Controls Overlay (only on desktop) */}
              {!isMobile && !cameraError && (
                <div className="absolute bottom-0 left-0 right-0 z-10 flex items-center justify-between px-4 pb-4">
                  {/* Flash icon placeholder - left */}
                  <div className="w-10 h-10" />
                  
                  {/* Zoom indicator placeholder - center */}
                  <div className="w-10 h-10" />
                  
                  {/* Right side placeholder */}
                  <div className="w-10 h-10" />
                </div>
              )}

              {/* Camera Error Overlay (only for non-HTTP errors) */}
              {cameraError && !cameraError.includes('HTTPS') && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/90 p-6 z-20">
                  <div className="text-center max-w-sm">
                    <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-3" />
                    <p className="text-destructive text-sm font-semibold mb-2">Camera Error</p>
                    <p className="text-muted-foreground text-xs mb-4 leading-relaxed">{cameraError}</p>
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
            </div>
          </div>

          {/* Zoom Indicator (only shown on desktop if camera works) */}
          {!isMobile && !cameraError && (
            <div className="bg-black flex items-center justify-center pt-1 mb-0">
              <div className="relative bg-black/50 backdrop-blur-sm rounded-full px-4 py-2 flex items-center justify-center">
                <div className="absolute inset-1 rounded-full bg-white/10"></div>
                <span className="text-accent text-sm font-medium relative z-10">{zoomLevel.toFixed(1)}x</span>
              </div>
            </div>
          )}

          {/* Bottom Control Bar */}
          <div className="bg-black px-4 py-10 flex items-center justify-center gap-6">
            {/* Flash Button (only shown on desktop if camera works) */}
            {!isMobile && !cameraError && (
              <button
                disabled={!!cameraError}
                className="relative w-16 h-16 bg-black/50 backdrop-blur-sm rounded-full hover:bg-black/70 transition-colors disabled:opacity-50 flex items-center justify-center"
                aria-label="Flash"
              >
                <div className="absolute inset-1 rounded-full bg-white/10"></div>
                <Zap size={24} className="text-accent relative z-10" />
              </button>
            )}

            {/* Spacer when mobile or camera doesn't work (left side for centering) */}
            {(isMobile || cameraError) && <div className="w-16 h-16" />}

            {/* Circular Capture Button - Always centered */}
            <button
              onClick={() => {
                // On desktop, always use webcam
                if (videoRef.current && videoRef.current.srcObject && !cameraError) {
                  // Camera is ready, take photo
                  handleTakePhoto()
                } else {
                  handleTakePhoto()
                }
              }}
              className="relative w-20 h-20 rounded-full bg-white/20 border-4 border-white shadow-lg hover:scale-105 active:scale-95 transition-transform flex items-center justify-center group p-1"
              aria-label="Take Photo"
            >
              {/* Inner white circle */}
              <div className="w-full h-full rounded-full bg-white group-active:bg-white/90 transition-colors"></div>
            </button>

            {/* Flip Camera Button (only shown on desktop if camera works) */}
            {!isMobile && !cameraError && (
              <button
                onClick={handleFlipCamera}
                disabled={!!cameraError}
                className="relative w-16 h-16 bg-black/50 backdrop-blur-sm rounded-full hover:bg-black/70 transition-colors disabled:opacity-50 flex items-center justify-center"
                aria-label="Flip Camera"
              >
                <div className="absolute inset-1 rounded-full bg-white/10"></div>
                <RotateCw size={24} className="text-accent relative z-10" />
              </button>
            )}

            {/* Spacer when mobile or camera doesn't work (right side for centering) */}
            {(isMobile || cameraError) && <div className="w-16 h-16" />}
          </div>

          {/* Hidden file input with capture attribute - opens native camera picker on mobile */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture={isMobile ? "environment" : undefined}
            onChange={handleFileUpload}
            className="hidden"
            aria-label="Take photo"
          />
          <canvas ref={canvasRef} className="hidden" />
        </>
      ) : (
        // Photo Preview & Caption View
        <div className="flex flex-col flex-1 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-4 border-b border-border">
            <button onClick={onBack} className="p-2 hover:bg-secondary rounded-xl transition-colors" aria-label="Back">
              <ArrowLeft size={24} className="text-white" />
            </button>
            <h1 className="text-xl font-bold text-foreground">New Post</h1>
            <div className="w-10" />
          </div>

          {/* Photo Preview */}
          <div className="relative w-full aspect-[3/4] bg-secondary overflow-hidden flex-shrink-0">
            {capturedPhoto && (
              <img
                src={capturedPhoto}
                alt="Captured photo"
                className="w-full h-full object-cover"
              />
            )}
          </div>

          {/* Error Message */}
          {error && (
            <div className="px-4 pt-3">
              <div className="bg-destructive/10 border border-destructive/30 rounded-xl px-4 py-3">
                <p className="text-sm text-destructive">{error}</p>
              </div>
            </div>
          )}

          {/* Caption Input */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-card">
            {/* Location Display */}
            {location && location.locationName && (
              <div className="flex items-center gap-2 px-3 py-2 bg-secondary/50 rounded-xl">
                <MapPin size={16} className="text-muted-foreground flex-shrink-0" />
                <p className="text-sm text-muted-foreground truncate">{location.locationName}</p>
              </div>
            )}
            
            <div className="space-y-2">
              <label htmlFor="caption" className="text-sm font-medium text-foreground block">
                What's on your mind?
              </label>
              <Textarea
                id="caption"
                placeholder="Add a caption..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                disabled={isPosting}
                className="min-h-24 rounded-2xl bg-secondary text-foreground placeholder:text-muted-foreground border-0 focus:ring-2 focus:ring-accent resize-none"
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
      )}
    </div>
  )
}

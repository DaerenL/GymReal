"use client"

import { useState } from "react"
import { ArrowLeft, Camera, Loader2, RotateCw, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import BottomNav from "@/components/bottom-nav"

interface CaptureScreenProps {
  onPostSuccess: () => void
  onBack: () => void
  onNavigate: (tab: string) => void
}

export default function CaptureScreen({ onPostSuccess, onBack, onNavigate }: CaptureScreenProps) {
  const [caption, setCaption] = useState("")
  const [isPosting, setIsPosting] = useState(false)
  const [cameraFlipped, setCameraFlipped] = useState(false)
  const [photoTaken, setPhotoTaken] = useState(false)

  const handlePost = async () => {
    if (!photoTaken) return

    setIsPosting(true)
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 2000))
    setIsPosting(false)
    onPostSuccess()
  }

  const handleTakePhoto = () => {
    setPhotoTaken(true)
  }

  const handleRetake = () => {
    setCaption("")
    setCameraFlipped(false)
    setPhotoTaken(false)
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
        {/* Camera Preview */}
        <div
          className={`h-48 bg-secondary relative overflow-hidden flex items-center justify-center flex-shrink-0 ${
            cameraFlipped ? "scale-x-[-1]" : ""
          }`}
        >
          <div className="w-full h-full bg-gradient-to-br from-secondary to-secondary/80 flex items-center justify-center">
            {!photoTaken ? (
              <div className="text-center">
                <div className="w-16 h-16 bg-secondary-foreground/10 rounded-2xl mx-auto mb-3 flex items-center justify-center">
                  <Camera size={32} className="text-muted-foreground" />
                </div>
                <p className="text-muted-foreground text-sm">Ready to capture</p>
              </div>
            ) : (
              <div className="text-center">
                <div className="w-16 h-16 bg-accent/20 rounded-2xl mx-auto mb-3 flex items-center justify-center">
                  <span className="text-3xl">✓</span>
                </div>
                <p className="text-accent text-sm font-semibold">Photo captured</p>
              </div>
            )}
          </div>
        </div>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-card border-t border-border">
          {!photoTaken && (
            <button
              onClick={handleTakePhoto}
              disabled={isPosting}
              className="w-full h-12 rounded-2xl bg-accent text-accent-foreground font-semibold hover:bg-accent/90 transition-all duration-200 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Camera size={20} />
              Take Photo
            </button>
          )}

          <button
            onClick={() => setCameraFlipped(!cameraFlipped)}
            disabled={isPosting || photoTaken}
            className="w-full h-12 rounded-2xl bg-secondary text-foreground font-semibold hover:bg-secondary/80 transition-all duration-200 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <RotateCw size={20} />
            Flip Camera
          </button>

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

"use client"

import { CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"

interface PostConfirmationScreenProps {
  onGoToFeed: () => void
}

export default function PostConfirmationScreen({ onGoToFeed }: PostConfirmationScreenProps) {
  return (
    <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto items-center justify-center px-4 gap-8">
      {/* Large Check Icon with Accent Highlight */}
      <div className="relative">
        <div className="absolute inset-0 bg-accent/20 rounded-full blur-2xl w-32 h-32 mx-auto" />
        <div className="relative flex items-center justify-center">
          <CheckCircle2 size={120} className="text-accent stroke-[1.5]" />
        </div>
      </div>

      {/* Success Message */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-foreground text-balance">Post uploaded successfully!</h1>
        <p className="text-muted-foreground text-sm">Your post is now visible in the feed</p>
      </div>

      {/* Go to Feed Button */}
      <Button
        onClick={onGoToFeed}
        className="w-full h-12 rounded-2xl bg-accent text-accent-foreground font-semibold hover:bg-accent/90 transition-all duration-200"
      >
        Go to Feed
      </Button>
    </div>
  )
}

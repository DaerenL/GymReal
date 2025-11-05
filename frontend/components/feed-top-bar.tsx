"use client"

import { RefreshCw } from "lucide-react"

interface FeedTopBarProps {
  onRefresh: () => void
  isRefreshing: boolean
}

export default function FeedTopBar({ onRefresh, isRefreshing }: FeedTopBarProps) {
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
    </div>
  )
}

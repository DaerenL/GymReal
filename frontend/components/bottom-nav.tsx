"use client"

import type React from "react"
import { useRef } from "react"
import { Home, Camera, Dumbbell, User } from "lucide-react"

interface NavItem {
  id: string
  label: string
  icon: React.ReactNode
}

const navItems: NavItem[] = [
  { id: "feed", label: "Feed", icon: <Home size={24} /> },
  { id: "capture", label: "Capture", icon: <Camera size={24} /> },
  { id: "workouts", label: "Workouts", icon: <Dumbbell size={24} /> },
  { id: "profile", label: "Profile", icon: <User size={24} /> },
]

interface BottomNavProps {
  activeTab?: string
  onNavigate?: (tab: string) => void
  hasPostedToday?: boolean
  onMobileCameraCapture?: (file: File) => void
}

export default function BottomNav({ activeTab = "feed", onNavigate, hasPostedToday, onMobileCameraCapture }: BottomNavProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  // Detect if we're on mobile
  const isMobile = typeof window !== 'undefined' && (
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
    (window.matchMedia && window.matchMedia('(max-width: 768px)').matches)
  )

  const handleCaptureClick = () => {
    // If user already posted today, navigate to capture screen to show the message
    if (hasPostedToday) {
      onNavigate?.("capture")
      return
    }
    
    if (isMobile && onMobileCameraCapture) {
      // On mobile, open native camera directly
      fileInputRef.current?.click()
    } else {
      // On PC, navigate to capture screen
      onNavigate?.("capture")
    }
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file && onMobileCameraCapture) {
      onMobileCameraCapture(file)
    }
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 max-w-[390px] mx-auto bg-secondary border-t border-border z-[110]">
      <div className="flex items-center justify-around h-20 px-4 pb-safe">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => {
              if (item.id === "capture") {
                // For capture button, use special handling
                handleCaptureClick()
              } else {
                // For other buttons, navigate normally
                onNavigate?.(item.id)
              }
            }}
            className={`flex flex-col items-center justify-center gap-1 min-h-[44px] min-w-[44px] transition-all duration-200 ${
              activeTab === item.id ? "text-accent" : "text-muted-foreground hover:text-foreground"
            }`}
            aria-label={item.label}
            aria-current={activeTab === item.id ? "page" : undefined}
          >
            {item.icon}
            <span className="text-xs font-medium">{item.label}</span>
          </button>
        ))}
      </div>
      
      {/* Hidden file input for mobile native camera */}
      {isMobile && (
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Take photo"
        />
      )}
    </nav>
  )
}

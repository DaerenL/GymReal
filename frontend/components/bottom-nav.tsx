"use client"

import type React from "react"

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
}

export default function BottomNav({ activeTab = "feed", onNavigate }: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 max-w-[390px] mx-auto bg-secondary border-t border-border">
      <div className="flex items-center justify-around h-20 px-4 pb-safe">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate?.(item.id)}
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
    </nav>
  )
}

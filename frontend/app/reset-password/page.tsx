"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import ResetPasswordScreen from "@/components/reset-password-screen"

export default function ResetPasswordPage() {
  const router = useRouter()
  const [isClient, setIsClient] = useState(false)

  useEffect(() => {
    setIsClient(true)
  }, [])

  if (!isClient) {
    return (
      <div className="min-h-screen w-full max-w-[390px] mx-auto bg-background flex items-center justify-center">
        <div className="relative h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-secondary">
          <div className="absolute h-full w-1/3 animate-loading bg-accent rounded-full" />
        </div>
      </div>
    )
  }

  return (
    <ResetPasswordScreen
      onBack={() => router.push('/')}
      onSuccess={() => {
        // Redirect to login after successful password reset
        setTimeout(() => {
          router.push('/')
        }, 2000)
      }}
    />
  )
}


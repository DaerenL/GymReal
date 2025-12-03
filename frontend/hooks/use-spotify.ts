'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { disconnectSpotify } from '@/lib/spotify'
import { useToast } from '@/hooks/use-toast'

export function useSpotify() {
  const [isConnected, setIsConnected] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    async function checkConnection() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        
        if (!user) {
          setIsConnected(false)
          setIsLoading(false)
          return
        }

        setUserId(user.id)

        console.log('Checking Spotify connection status for userId:', user.id.substring(0, 8) + '...')
        const response = await fetch(`/api/spotify/status?userId=${user.id}`)
        const data = await response.json()
        
        console.log('Spotify status response:', data)
        setIsConnected(data.connected || false)
      } catch (err) {
        console.error('Error checking Spotify connection:', err)
        setIsConnected(false)
      } finally {
        setIsLoading(false)
      }
    }

    checkConnection()

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      checkConnection()
    })

    // Also check on window focus (useful after OAuth redirect)
    const handleFocus = () => {
      checkConnection()
    }
    window.addEventListener('focus', handleFocus)

    return () => {
      subscription.unsubscribe()
      window.removeEventListener('focus', handleFocus)
    }
  }, [])

  const connect = () => {
    if (!userId) {
      toast({
        title: 'Error',
        description: 'Please log in to connect Spotify',
        variant: 'destructive',
      })
      return
    }
    
    console.log('Connecting to Spotify, userId:', userId)
    
    // Use window.location.replace to prevent back button issues
    // This fully navigates away from the React app
    const connectUrl = `/api/auth/spotify/connect?userId=${userId}`
    console.log('Redirecting to:', connectUrl)
    window.location.replace(connectUrl)
  }

  const disconnect = async () => {
    if (!userId) return

    try {
      const success = await disconnectSpotify(userId)
      
      if (success) {
        setIsConnected(false)
        toast({
          title: 'Disconnected',
          description: 'Spotify account has been disconnected',
        })
      } else {
        toast({
          title: 'Error',
          description: 'Failed to disconnect Spotify account',
          variant: 'destructive',
        })
      }
    } catch (err) {
      console.error('Error disconnecting Spotify:', err)
      toast({
        title: 'Error',
        description: 'Failed to disconnect Spotify account',
        variant: 'destructive',
      })
    }
  }

  return {
    isConnected,
    isLoading,
    userId,
    connect,
    disconnect,
  }
}


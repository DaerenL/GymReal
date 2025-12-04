'use client'

import { useEffect } from 'react'
import { Loader2 } from 'lucide-react'

export default function SpotifyCallbackPage() {
  useEffect(() => {
    // Get URL parameters
    const searchParams = new URLSearchParams(window.location.search)
    const error = searchParams.get('error')
    const success = searchParams.get('success')

    // Check if we're in a popup window
    if (window.opener) {
      if (error) {
        // Send error to parent window
        const errorMessage = error === 'access_denied' 
          ? 'Spotify connection was cancelled' 
          : error === 'state_expired'
          ? 'Authentication session expired. Please try again.'
          : error === 'invalid_state'
          ? 'Invalid authentication state. Please try again.'
          : error === 'no_code'
          ? 'No authorization code received'
          : error === 'config_missing'
          ? 'Spotify configuration is missing'
          : error === 'token_exchange_failed'
          ? 'Failed to exchange authorization code'
          : error === 'user_fetch_failed'
          ? 'Failed to fetch user information from Spotify'
          : error === 'db_error'
          ? 'Failed to save connection to database'
          : `Spotify authentication failed: ${error}`
        
        window.opener.postMessage(
          {
            type: 'SPOTIFY_AUTH_ERROR',
            error: errorMessage
          },
          window.location.origin
        )
      } else if (success === 'true') {
        // Send success to parent window
        window.opener.postMessage(
          {
            type: 'SPOTIFY_AUTH_SUCCESS'
          },
          window.location.origin
        )
      } else {
        // No success or error - something went wrong
        window.opener.postMessage(
          {
            type: 'SPOTIFY_AUTH_ERROR',
            error: 'Unknown error occurred during authentication'
          },
          window.location.origin
        )
      }
      
      // Close the popup after a short delay to ensure message is sent
      setTimeout(() => {
        window.close()
      }, 100)
    } else {
      // Not in a popup, redirect to home page
      const baseUrl = window.location.origin
      if (error) {
        window.location.href = `${baseUrl}/?spotify_error=${encodeURIComponent(error)}&screen=profile`
      } else {
        window.location.href = `${baseUrl}/?spotify_connected=true&screen=profile`
      }
    }
  }, [])

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Completing Spotify connection...</p>
      </div>
    </div>
  )
}

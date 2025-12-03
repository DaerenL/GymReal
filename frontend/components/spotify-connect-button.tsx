'use client'

import { Button } from '@/components/ui/button'
import { useSpotify } from '@/hooks/use-spotify'
import { Music, Loader2, Check } from 'lucide-react'

export function SpotifyConnectButton() {
  const { isConnected, isLoading, connect, disconnect } = useSpotify()

  if (isLoading) {
    return (
      <Button disabled variant="outline" className="min-h-[44px]">
        <Loader2 size={16} className="mr-2 animate-spin" />
        Loading...
      </Button>
    )
  }

  if (isConnected) {
    return (
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          className="min-h-[44px]"
          disabled
        >
          <Music size={16} className="mr-2" />
          <Check size={16} className="mr-2" />
          Spotify Connected
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={disconnect}
          className="min-h-[44px] text-muted-foreground"
        >
          Disconnect
        </Button>
      </div>
    )
  }

  const handleConnect = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    console.log('Connect button clicked')
    connect()
  }

  return (
    <Button onClick={handleConnect} className="min-h-[44px]" type="button">
      <Music size={16} className="mr-2" />
      Connect Spotify
    </Button>
  )
}


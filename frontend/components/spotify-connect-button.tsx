'use client'

import { useSpotify } from '@/hooks/use-spotify'
import { Music, Loader2, PlugZap, X } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'

export function SpotifyConnectButton() {
  const { isConnected, isLoading, connect, disconnect } = useSpotify()

  // Show "Spotify Connected" text when connected, music icon when not
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={`ml-2 flex items-center gap-1 text-xs transition-colors ${
            isLoading
              ? 'text-muted-foreground'
              : isConnected
              ? 'text-accent'
              : 'text-muted-foreground hover:text-foreground'
          }`}
          aria-label={isConnected ? 'Spotify connected' : 'Connect Spotify'}
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Loading...</span>
            </>
          ) : isConnected ? (
            <>
              <Music className="h-3 w-3" />
              <span>Spotify Connected</span>
            </>
          ) : (
            <>
              <Music className="h-3 w-3" />
              <span>Connect Spotify</span>
            </>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="bottom" align="end">
        {isConnected ? (
          <>
            <DropdownMenuItem disabled>
              <Music className="h-4 w-4" />
              <span>Spotify Connected</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => disconnect()}
              variant="destructive"
            >
              <X className="h-4 w-4" />
              <span>Disconnect</span>
            </DropdownMenuItem>
          </>
        ) : (
          <>
            <DropdownMenuItem disabled>
              <Music className="h-4 w-4" />
              <span>No Spotify connection</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => connect()}>
              <PlugZap className="h-4 w-4" />
              <span>Connect Spotify</span>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

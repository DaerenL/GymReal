'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useSpotifyPlayer } from '@/hooks/use-spotify-player'
import { useSpotifyPlaylists } from '@/hooks/use-spotify-playlists'
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Music,
  ChevronDown,
} from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { ScrollArea } from '@/components/ui/scroll-area'
import type { SpotifyPlaylist } from '@/lib/spotify'

interface MusicPlayerProps {
  userId: string | null
  compact?: boolean
}

export function MusicPlayer({ userId, compact = false }: MusicPlayerProps) {
  const { currentlyPlaying, isLoading, togglePlayPause, next, previous, play } =
    useSpotifyPlayer({
      userId,
      autoRefresh: true,
      refreshInterval: 2000,
    })
  const { playlists } = useSpotifyPlaylists(userId)
  const [playlistSheetOpen, setPlaylistSheetOpen] = useState(false)

  const handlePlayPlaylist = async (playlist: SpotifyPlaylist) => {
    const playlistUri = `spotify:playlist:${playlist.id}`
    await play(playlistUri, playlistUri)
    setPlaylistSheetOpen(false)
  }

  if (!userId) {
    return null
  }

  const track = currentlyPlaying?.item
  const isPlaying = currentlyPlaying?.is_playing || false

  // Compact mode - minimal player
  if (compact) {
    return (
      <Card className="rounded-2xl">
        <CardContent className="p-3">
          <div className="flex items-center gap-3">
            {track?.album.images[0] ? (
              <img
                src={track.album.images[0].url}
                alt={track.name}
                className="w-12 h-12 rounded-xl object-cover"
              />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-secondary flex items-center justify-center">
                <Music size={20} className="text-muted-foreground" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              {track ? (
                <>
                  <p className="text-sm font-medium truncate">{track.name}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {track.artists[0]?.name || 'Unknown Artist'}
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">No track playing</p>
              )}
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={previous}
                disabled={isLoading}
                className="h-9 w-9"
              >
                <SkipBack size={16} />
              </Button>
              <Button
                variant="default"
                size="icon"
                onClick={togglePlayPause}
                disabled={isLoading}
                className="h-9 w-9"
              >
                {isPlaying ? (
                  <Pause size={16} />
                ) : (
                  <Play size={16} />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={next}
                disabled={isLoading}
                className="h-9 w-9"
              >
                <SkipForward size={16} />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Full player mode
  return (
    <Card className="rounded-2xl">
      <CardContent className="p-4">
        <div className="space-y-4">
          {/* Track Info */}
          <div className="flex items-center gap-4">
            {track?.album.images[0] ? (
              <img
                src={track.album.images[0].url}
                alt={track.name}
                className="w-16 h-16 rounded-xl object-cover"
              />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-secondary flex items-center justify-center">
                <Music size={24} className="text-muted-foreground" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              {track ? (
                <>
                  <p className="font-semibold text-base truncate">{track.name}</p>
                  <p className="text-sm text-muted-foreground truncate">
                    {track.artists.map((a) => a.name).join(', ')}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {track.album.name}
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">No track playing</p>
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={previous}
              disabled={isLoading}
              className="h-10 w-10"
            >
              <SkipBack size={18} />
            </Button>
            <Button
              variant="default"
              size="icon"
              onClick={togglePlayPause}
              disabled={isLoading}
              className="h-12 w-12"
            >
              {isPlaying ? (
                <Pause size={20} />
              ) : (
                <Play size={20} />
              )}
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={next}
              disabled={isLoading}
              className="h-10 w-10"
            >
              <SkipForward size={18} />
            </Button>
          </div>

          {/* Playlist Selector */}
          <Sheet open={playlistSheetOpen} onOpenChange={setPlaylistSheetOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" className="w-full min-h-[44px]">
                <Music size={16} className="mr-2" />
                Select Playlist
                <ChevronDown size={16} className="ml-auto" />
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="max-h-[80vh]">
              <SheetHeader>
                <SheetTitle>Your Playlists</SheetTitle>
              </SheetHeader>
              <ScrollArea className="h-[60vh] mt-4">
                <div className="space-y-2">
                  {playlists.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">
                      No playlists found
                    </p>
                  ) : (
                    playlists.map((playlist) => (
                      <Button
                        key={playlist.id}
                        variant="ghost"
                        className="w-full justify-start h-auto p-3"
                        onClick={() => handlePlayPlaylist(playlist)}
                      >
                        {playlist.images[0] ? (
                          <img
                            src={playlist.images[0].url}
                            alt={playlist.name}
                            className="w-12 h-12 rounded-lg object-cover mr-3"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-secondary flex items-center justify-center mr-3">
                            <Music size={20} className="text-muted-foreground" />
                          </div>
                        )}
                        <div className="flex-1 text-left">
                          <p className="font-medium">{playlist.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {playlist.tracks.total} tracks
                          </p>
                        </div>
                      </Button>
                    ))
                  )}
                </div>
              </ScrollArea>
            </SheetContent>
          </Sheet>
        </div>
      </CardContent>
    </Card>
  )
}


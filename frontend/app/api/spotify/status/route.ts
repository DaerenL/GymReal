import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const userId = searchParams.get('userId')

  if (!userId) {
    return NextResponse.json(
      { error: 'userId is required' },
      { status: 400 }
    )
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    return NextResponse.json(
      { error: 'Supabase configuration missing' },
      { status: 500 }
    )
  }

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)
    
    console.log('Checking Spotify status for userId:', userId.substring(0, 8) + '...')
    
    const { data, error } = await supabase
      .from('spotify_connections')
      .select('userId, spotifyUserId, isActive, tokenExpiresAt')
      .eq('userId', userId)
      .eq('isActive', true)
      .single()

    if (error) {
      console.error('Database query error:', error)
      console.error('Error code:', error.code, 'Error message:', error.message)
      // If it's a "not found" error (PGRST116), that's expected when not connected
      if (error.code === 'PGRST116') {
        console.log('No Spotify connection found for user')
        return NextResponse.json({ connected: false })
      }
      return NextResponse.json({ connected: false, error: error.message })
    }

    if (!data) {
      console.log('No data returned from database query')
      return NextResponse.json({ connected: false })
    }

    console.log('Found connection:', { 
      spotifyUserId: data.spotifyUserId, 
      isActive: data.isActive,
      tokenExpiresAt: data.tokenExpiresAt 
    })

    // Check if token is still valid (not expired)
    const expiresAt = new Date(data.tokenExpiresAt)
    const isExpired = expiresAt <= new Date()

    console.log('Token expiry check:', { expiresAt, now: new Date(), isExpired })

    return NextResponse.json({
      connected: !isExpired,
      spotifyUserId: data.spotifyUserId,
    })
  } catch (err) {
    console.error('Error checking Spotify status:', err)
    return NextResponse.json({ connected: false, error: String(err) })
  }
}


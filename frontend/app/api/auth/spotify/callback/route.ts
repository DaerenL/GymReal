import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const SPOTIFY_CLIENT_ID = process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID
const SPOTIFY_CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET
const REDIRECT_URI = process.env.NEXT_PUBLIC_SPOTIFY_REDIRECT_URI
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

export async function GET(request: NextRequest) {
  console.log('Spotify callback route called')
  console.log('Full URL:', request.url)
  
  const searchParams = request.nextUrl.searchParams
  const code = searchParams.get('code')
  const error = searchParams.get('error')
  const state = searchParams.get('state')

  console.log('Callback params:', { 
    hasCode: !!code, 
    hasError: !!error, 
    hasState: !!state,
    codeLength: code?.length,
    stateLength: state?.length,
    errorValue: error
  })

  // Get the base URL (root path)
  // Fix: Replace 0.0.0.0 with localhost since browsers can't connect to 0.0.0.0
  let baseUrl = new URL('/', request.url).origin
  if (baseUrl.includes('0.0.0.0')) {
    baseUrl = baseUrl.replace('0.0.0.0', 'localhost')
  }

  // Decode and validate state parameter
  let userId: string | null = null
  let decodedState: string | null = null
  
  if (state) {
    try {
      const stateData = JSON.parse(Buffer.from(state, 'base64url').toString('utf-8'))
      userId = stateData.userId
      decodedState = stateData.state
      
      // Validate timestamp (state should be used within 10 minutes)
      const stateAge = Date.now() - stateData.timestamp
      if (stateAge > 10 * 60 * 1000) {
        console.error('State expired:', stateAge)
        return NextResponse.redirect(
          `${baseUrl}/spotify-callback?error=state_expired`,
          { status: 307 }
        )
      }
      
      console.log('State decoded successfully:', { userId: userId?.substring(0, 8) + '...', stateAge })
    } catch (err) {
      console.error('Failed to decode state:', err)
      return NextResponse.redirect(
        `${baseUrl}/spotify-callback?error=invalid_state`,
        { status: 307 }
      )
    }
  }

  if (!userId || !decodedState) {
    console.error('State validation failed!', { hasUserId: !!userId, hasState: !!decodedState })
    return NextResponse.redirect(
      `${baseUrl}/spotify-callback?error=invalid_state`,
      { status: 307 }
    )
  }

  if (error) {
    console.error('Spotify returned error:', error)
    return NextResponse.redirect(
      `${baseUrl}/spotify-callback?error=${encodeURIComponent(error)}`,
      { status: 307 }
    )
  }

  if (!code) {
    console.error('No authorization code received')
    return NextResponse.redirect(
      `${baseUrl}/spotify-callback?error=no_code`,
      { status: 307 }
    )
  }

  if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET || !REDIRECT_URI) {
    console.error('Spotify configuration missing')
    return NextResponse.redirect(
      `${baseUrl}/spotify-callback?error=config_missing`,
      { status: 307 }
    )
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    console.error('Supabase configuration missing')
    return NextResponse.redirect(
      `${baseUrl}/spotify-callback?error=supabase_config_missing`,
      { status: 307 }
    )
  }

  try {
    // Exchange authorization code for access token
    const tokenResponse = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${Buffer.from(
          `${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`
        ).toString('base64')}`,
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: REDIRECT_URI,
      }),
    })

    const tokens = await tokenResponse.json()

    if (!tokenResponse.ok) {
      console.error('Spotify token exchange error:', tokens)
      return NextResponse.redirect(
        `${baseUrl}/spotify-callback?error=${encodeURIComponent(tokens.error || 'token_exchange_failed')}`,
        { status: 307 }
      )
    }

    // Get user info from Spotify
    const userResponse = await fetch('https://api.spotify.com/v1/me', {
      headers: {
        Authorization: `Bearer ${tokens.access_token}`,
      },
    })

    if (!userResponse.ok) {
      const errorText = await userResponse.text()
      console.error('Failed to fetch Spotify user info:', userResponse.status, userResponse.statusText)
      console.error('Spotify user info response body:', errorText)
      return NextResponse.redirect(
        `${baseUrl}/spotify-callback?error=user_fetch_failed`,
        { status: 307 }
      )
    }

    const spotifyUser = await userResponse.json()

    // userId is already extracted from state parameter above
    // Use service role key to bypass RLS policies
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })
    
    console.log('Processing connection for userId:', userId.substring(0, 8) + '...')
    console.log('Supabase client created with service role key')

    // Calculate token expiry
    const expiresAt = new Date(Date.now() + tokens.expires_in * 1000)

    // Store connection in database
    // NOTE: In production, encrypt tokens before storing!
    console.log('Attempting to save connection to database...')
    console.log('Connection data:', {
      userId: userId.substring(0, 8) + '...',
      spotifyUserId: spotifyUser.id,
      tokenExpiresAt: expiresAt.toISOString(),
      isActive: true
    })
    
    const { data: dbData, error: dbError } = await supabase
      .from('spotify_connections')
      .upsert({
        userId: userId,
        spotifyUserId: spotifyUser.id,
        accessToken: tokens.access_token, // TODO: Encrypt this in production
        refreshToken: tokens.refresh_token, // TODO: Encrypt this in production
        tokenExpiresAt: expiresAt.toISOString(),
        isActive: true,
        updatedAt: new Date().toISOString(),
      }, {
        onConflict: 'userId'
      })

    if (dbError) {
      console.error('Database error:', dbError)
      console.error('Database error code:', dbError.code)
      console.error('Database error message:', dbError.message)
      console.error('Database error details:', JSON.stringify(dbError, null, 2))
      return NextResponse.redirect(
        `${baseUrl}/spotify-callback?error=db_error`,
        { status: 307 }
      )
    }

    console.log('Database write successful!', dbData ? 'Data returned' : 'No data returned')
    
    // Verify the write by reading it back
    const { data: verifyData, error: verifyError } = await supabase
      .from('spotify_connections')
      .select('userId, spotifyUserId, isActive')
      .eq('userId', userId)
      .single()
    
    if (verifyError) {
      console.error('Verification query failed:', verifyError)
    } else {
      console.log('Verification successful - connection exists:', verifyData)
    }

    console.log('Spotify connection successful!')
    console.log('Redirecting to:', `${baseUrl}/spotify-callback?success=true`)
    return NextResponse.redirect(
      `${baseUrl}/spotify-callback?success=true`,
      { status: 307 }
    )
  } catch (err) {
    console.error('Spotify callback error:', err)
    return NextResponse.redirect(
      `${baseUrl}/spotify-callback?error=unknown`,
      { status: 307 }
    )
  }
}


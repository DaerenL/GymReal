import { NextRequest, NextResponse } from 'next/server'

const SPOTIFY_CLIENT_ID = process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID
// Spotify requires explicit loopback address (127.0.0.1) instead of localhost
const REDIRECT_URI = process.env.NEXT_PUBLIC_SPOTIFY_REDIRECT_URI

export async function GET(request: NextRequest) {
  console.log('Spotify connect route called')
  
  // Debug: Log what we're getting (don't log actual secrets in production)
  const hasClientId = !!SPOTIFY_CLIENT_ID
  const hasRedirectUri = !!REDIRECT_URI
  
  console.log('Environment check:', { hasClientId, hasRedirectUri })
  
  // Get base URL for error redirects
  // Fix: Replace 0.0.0.0 with localhost since browsers can't connect to 0.0.0.0
  let baseUrl = new URL('/', request.url).origin
  if (baseUrl.includes('0.0.0.0')) {
    baseUrl = baseUrl.replace('0.0.0.0', 'localhost')
  }
  
  if (!SPOTIFY_CLIENT_ID || !REDIRECT_URI) {
    console.error('Spotify configuration missing!')
    // Redirect to home with error instead of returning JSON
    // This prevents the app from getting stuck on the API route
    return NextResponse.redirect(
      `${baseUrl}/?spotify_error=config_missing&screen=profile`,
      { status: 307 }
    )
  }

  // Get userId from query parameter (passed from client)
  const searchParams = request.nextUrl.searchParams
  const userId = searchParams.get('userId')

  // Required scopes for the app
  const scopes = [
    'user-read-private',
    'user-read-email',
    'user-read-playback-state',
    'user-modify-playback-state',
    'user-read-currently-playing',
    'playlist-read-private',
    'playlist-read-collaborative',
    'streaming', // Required for Web Playback SDK
  ].join(' ')

  if (!userId) {
    console.error('No userId provided')
    return NextResponse.redirect(
      `${baseUrl}/?spotify_error=no_user_id&screen=profile`,
      { status: 307 }
    )
  }

  // Generate state parameter for CSRF protection
  const randomState = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
  
  // Encode userId and state together in the state parameter
  // This avoids cookie issues with cross-site redirects
  const stateData = {
    userId: userId,
    state: randomState,
    timestamp: Date.now()
  }
  const encodedState = Buffer.from(JSON.stringify(stateData)).toString('base64url')

  // Trim any whitespace from Client ID (common issue)
  const cleanClientId = SPOTIFY_CLIENT_ID.trim()
  
  // Validate Client ID format (Spotify Client IDs are typically 32 characters)
  if (cleanClientId.length !== 32) {
    console.warn(`Warning: Client ID length is ${cleanClientId.length}, expected 32`)
  }

  try {
    const authUrl = `https://accounts.spotify.com/authorize?` +
      `client_id=${cleanClientId}&` +
      `response_type=code&` +
      `redirect_uri=${encodeURIComponent(REDIRECT_URI)}&` +
      `scope=${encodeURIComponent(scopes)}&` +
      `state=${encodedState}&` +
      // Always show the Spotify consent/authorization screen so users must agree before connecting
      `show_dialog=true`

    console.log('Redirecting to Spotify OAuth:', authUrl.substring(0, 100) + '...')
    
    // Use 307 (Temporary Redirect) to ensure browser follows redirect
    // Use absolute URL to ensure proper redirect
    return NextResponse.redirect(authUrl, { status: 307 })
  } catch (err) {
    console.error('Error building Spotify auth URL:', err)
    // Fallback: redirect to home with error
    return NextResponse.redirect(
      `${baseUrl}/?spotify_error=redirect_failed&screen=profile`,
      { status: 307 }
    )
  }
}


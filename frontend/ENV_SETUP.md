# Environment Variables Setup for Spotify Integration

## Quick Setup

1. Create a file named `.env.local` in the `frontend` directory
2. Add the following variables:

```env
# Spotify OAuth Configuration
NEXT_PUBLIC_SPOTIFY_CLIENT_ID=your_client_id_here
SPOTIFY_CLIENT_SECRET=your_client_secret_here
# IMPORTANT: Spotify requires 127.0.0.1 (not localhost) for loopback addresses
NEXT_PUBLIC_SPOTIFY_REDIRECT_URI=http://127.0.0.1:3000/api/auth/spotify/callback
```

## How to Get Spotify Credentials

1. Go to https://developer.spotify.com/dashboard
2. Log in with your Spotify account
3. Click "Create an app"
4. Fill in:
   - **App name**: GymReal (or any name)
   - **App description**: Fitness app with music integration
   - **Redirect URI**: `http://127.0.0.1:3000/api/auth/spotify/callback` (Spotify requires explicit loopback address, not localhost)
   - **Website**: Your app URL (optional)
5. Click "Save"
6. Copy your **Client ID** and **Client Secret**
7. Paste them into your `.env.local` file

## Important Notes

- The `.env.local` file should be in the `frontend` directory (same level as `package.json`)
- **Restart your Next.js dev server** after adding/changing environment variables
- Never commit `.env.local` to git (it should be in `.gitignore`)
- For production, update the redirect URI to your production URL

## File Location

```
frontend/
  ├── .env.local          ← Create this file here
  ├── package.json
  ├── next.config.mjs
  └── ...
```


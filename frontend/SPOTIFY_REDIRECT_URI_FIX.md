# Fix: Invalid Redirect URI Error

## The Problem
Spotify is saying "INVALID_CLIENT: Invalid redirect URI" because the redirect URI in your code doesn't match what's configured in your Spotify app.

## Solution Steps

### 1. Check Your Current Redirect URI
Look at your `.env.local` file (or wherever you have `NEXT_PUBLIC_SPOTIFY_REDIRECT_URI`). 

**IMPORTANT:** Spotify no longer allows `localhost`. You must use the explicit loopback address `127.0.0.1`:

```
NEXT_PUBLIC_SPOTIFY_REDIRECT_URI=http://127.0.0.1:3000/api/auth/spotify/callback
```

### 2. Go to Spotify Developer Dashboard
1. Visit https://developer.spotify.com/dashboard
2. Log in
3. Click on your app (the one you created for GymReal)

### 3. Add/Update Redirect URI
1. Click **"Edit Settings"** button
2. Scroll down to **"Redirect URIs"** section
3. Click **"Add URI"**
4. **IMPORTANT: Type this manually** (don't copy-paste to avoid hidden characters):
   ```
   http://127.0.0.1:3000/api/auth/spotify/callback
   ```
   - Start with: `http://` (lowercase, no spaces)
   - Then: `127.0.0.1` (explicit IPv4 loopback address - Spotify requires this, NOT localhost)
   - Then: `:3000` (colon followed by 3000)
   - Then: `/api/auth/spotify/callback` (forward slash, all lowercase)
   - **No trailing slash** at the end
5. Click **"Add"**
6. Click **"Save"** at the bottom

**Why 127.0.0.1 instead of localhost?** Spotify's security requirements no longer allow `localhost`. You must use the explicit loopback address `127.0.0.1` (IPv4) or `[::1]` (IPv6).

### 4. Important Notes
- The URI must match **EXACTLY** (including `http://` vs `https://`, trailing slashes, etc.)
- No trailing slash: `http://localhost:3000/api/auth/spotify/callback` ✅
- Not: `http://localhost:3000/api/auth/spotify/callback/` ❌
- Case sensitive: must be lowercase

### 5. Verify Your .env.local File
Make sure your `.env.local` file in the `frontend/` directory has:
```env
NEXT_PUBLIC_SPOTIFY_REDIRECT_URI=http://127.0.0.1:3000/api/auth/spotify/callback
```

**Important:** Use `127.0.0.1` NOT `localhost` - Spotify requires the explicit loopback address.

### 6. Restart Your Dev Server
After making changes:
1. Stop your dev server (Ctrl+C)
2. Start it again: `npm run dev`

## Common Mistakes
- ❌ Using `localhost` instead of `127.0.0.1` (Spotify no longer allows localhost)
- ❌ Using `https://` instead of `http://` for loopback address
- ❌ Adding a trailing slash
- ❌ Using a different port (must be 3000)
- ❌ Typos in the path
- ❌ Not saving in Spotify Dashboard

## Testing
After fixing, try connecting again. The redirect should work!


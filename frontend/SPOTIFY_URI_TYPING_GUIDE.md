# How to Type the Redirect URI Correctly

## The Exact URI to Type

Type this **character by character** in the Spotify Dashboard:

```
http://127.0.0.1:3000/api/auth/spotify/callback
```

**IMPORTANT:** Spotify no longer allows `localhost`. You MUST use `127.0.0.1` (the explicit IPv4 loopback address).

## Step-by-Step Typing Guide

1. Type: `http://` (lowercase, two slashes)
2. Type: `127.0.0.1` (explicit IPv4 loopback - NOT localhost)
3. Type: `:3000` (colon, then 3000, no spaces)
4. Type: `/api/auth/spotify/callback` (forward slash, all lowercase, no spaces)

## Common Copy-Paste Issues

Copy-pasting can sometimes introduce:
- Hidden spaces
- Non-breaking spaces
- Zero-width characters
- Wrong quotes (curly quotes instead of straight quotes)

**Solution:** Always type it manually to avoid these issues.

## Why 127.0.0.1 Instead of localhost?

Spotify's security requirements state:
- ❌ `localhost` is **not allowed** as a redirect URI
- ✅ You must use explicit loopback addresses: `127.0.0.1` (IPv4) or `[::1]` (IPv6)
- ✅ HTTP is permitted for loopback addresses (no HTTPS needed for local development)

This is a security requirement from Spotify - they want explicit IP addresses, not hostnames.

## Verify It's Correct

After typing, check:
- No spaces anywhere
- All lowercase
- Starts with `http://` (not `https://` for loopback)
- Uses `127.0.0.1` (NOT `localhost`)
- Ends with `/callback` (no trailing slash)
- Port is `:3000` (matches your dev server)

## Your .env.local Should Match

Make sure your `.env.local` file has the **exact same URI**:

```env
NEXT_PUBLIC_SPOTIFY_REDIRECT_URI=http://127.0.0.1:3000/api/auth/spotify/callback
```

**Remember:** Use `127.0.0.1`, not `localhost`!


# Environment Variables Checklist

## Required Variables

Make sure your `.env.local` file in the `frontend` directory has these **exact** variable names:

```env
NEXT_PUBLIC_SPOTIFY_CLIENT_ID=your_client_id_here
SPOTIFY_CLIENT_SECRET=your_client_secret_here
NEXT_PUBLIC_SPOTIFY_REDIRECT_URI=http://localhost:3000/api/auth/spotify/callback
```

## Common Issues

### 1. File Location
- ✅ `.env.local` should be in the `frontend/` directory (same level as `package.json`)
- ❌ NOT in the root `gymReal/` directory

### 2. Variable Names (Must Match Exactly)
- ✅ `NEXT_PUBLIC_SPOTIFY_CLIENT_ID` (with underscores, no spaces)
- ✅ `NEXT_PUBLIC_SPOTIFY_REDIRECT_URI` (with underscores, no spaces)
- ✅ `SPOTIFY_CLIENT_SECRET` (no NEXT_PUBLIC prefix for secrets)

### 3. File Name
- ✅ `.env.local` (Next.js automatically loads this)
- ❌ `.env` (might not work in development)
- ❌ `.env.development` (won't work)

### 4. Restart Required
After adding/changing environment variables:
1. Stop your dev server (Ctrl+C)
2. Start it again (`npm run dev`)

## Quick Test

Add this to your `.env.local` to verify it's being read:

```env
# Test variable
NEXT_PUBLIC_TEST=hello
```

Then in your browser console, check:
```javascript
console.log(process.env.NEXT_PUBLIC_TEST)
```

If it shows `undefined`, the .env file isn't being read.

## File Structure Should Be:

```
gymReal/
  ├── frontend/
  │   ├── .env.local          ← Your env file HERE
  │   ├── package.json
  │   ├── next.config.mjs
  │   └── ...
  └── ...
```



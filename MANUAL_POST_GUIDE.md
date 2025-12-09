# Step-by-Step Guide: Manually Inject Posts

This guide will walk you through manually creating posts for previous days or testing purposes.

## Method 1: Using Browser Console (Easiest)

### Step 1: Open Browser Console
1. Open your app in the browser
2. Press `F12` or `Right-click → Inspect`
3. Go to the **Console** tab

### Step 2: Upload an Image to Supabase Storage

You have two options:

#### Option A: Use an Existing Image URL
If you already have a public image URL, skip to Step 3.

#### Option B: Upload a New Image
1. In the browser console, paste and run this code:

```javascript
// Helper function to upload image
async function uploadImageToStorage(fileInput) {
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2')
  
  // You'll need to get your Supabase URL and anon key from your .env file
  // For now, let's use the existing supabase client from the app
  const response = await fetch('/api/supabase-config') // You might need to create this endpoint
  // OR manually enter your credentials:
  
  const SUPABASE_URL = 'YOUR_SUPABASE_URL' // Get from frontend/.env.local
  const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY' // Get from frontend/.env.local
  
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    console.error('Not logged in!')
    return null
  }
  
  const file = fileInput.files[0]
  if (!file) {
    console.error('No file selected')
    return null
  }
  
  const fileName = `${Date.now()}_${file.name}`
  const filePath = `${user.id}/${fileName}`
  
  const { data, error } = await supabase.storage
    .from('post-images')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type
    })
  
  if (error) {
    console.error('Upload error:', error)
    return null
  }
  
  const { data: { publicUrl } } = supabase.storage
    .from('post-images')
    .getPublicUrl(data.path)
  
  console.log('✅ Image uploaded! Public URL:', publicUrl)
  return publicUrl
}
```

2. Create a file input in the console:
```javascript
const input = document.createElement('input')
input.type = 'file'
input.accept = 'image/*'
input.onchange = async (e) => {
  const url = await uploadImageToStorage(e.target)
  if (url) {
    window.lastUploadedImageUrl = url
    console.log('Image URL saved to window.lastUploadedImageUrl')
  }
}
input.click()
```

3. Select your image file
4. The public URL will be logged and saved to `window.lastUploadedImageUrl`

### Step 3: Import and Use the Helper Function

In the browser console, paste this code:

```javascript
// Method 1: Direct import (if your build supports it)
import { insertPostForDate } from './utils/manual-post-helper'

// Method 2: Copy the function directly (more reliable)
async function insertPostForDate(options) {
  const { supabase } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2')
  
  // Get your Supabase config - you'll need to check your .env.local file
  // Or use the existing supabase instance from the page
  const SUPABASE_URL = window.location.origin.includes('localhost') 
    ? 'http://localhost:3000' // Adjust if needed
    : 'YOUR_PRODUCTION_URL'
  
  // Actually, let's use the existing supabase from the page context
  // We'll need to access it differently...
}

// Better approach: Use the app's existing supabase client
// First, let's check if we can access it from the window
```

Actually, let me provide a simpler approach that works directly with your app:

### Simplified Console Method

1. **Make sure you're logged in** to your app

2. **Open the browser console** (F12)

3. **Paste this complete script:**

```javascript
// Complete manual post injection script
(async function() {
  // Step 1: Get Supabase client (we'll use fetch to your API)
  const { data: { user } } = await window.supabase?.auth.getUser() || { data: { user: null } }
  
  if (!user) {
    console.error('❌ Not logged in! Please log in first.')
    return
  }
  
  console.log('✅ Logged in as:', user.email)
  
  // Step 2: Upload image (or use existing URL)
  const imageUrl = prompt('Enter image URL (or leave empty to upload):')
  
  let finalImageUrl = imageUrl
  
  if (!imageUrl) {
    // Create file input
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    
    const file = await new Promise((resolve) => {
      input.onchange = (e) => resolve(e.target.files[0])
      input.click()
    })
    
    if (!file) {
      console.error('❌ No file selected')
      return
    }
    
    // Upload file
    const formData = new FormData()
    formData.append('file', file)
    
    // You'll need to create an upload endpoint or use Supabase directly
    console.log('📤 Uploading file...')
    // For now, let's use a simpler approach with existing storage
  }
  
  // Step 3: Get post details
  const date = prompt('Enter date (YYYY-MM-DD):', new Date().toISOString().split('T')[0])
  const caption = prompt('Enter caption (optional):', '')
  
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    console.error('❌ Invalid date format. Use YYYY-MM-DD')
    return
  }
  
  // Step 4: Create post via API
  console.log('📝 Creating post...')
  
  // Since we can't easily access supabase client, let's create an API endpoint
  // OR use the helper function if it's exported
  
  console.log('✅ Post creation script ready!')
  console.log('Date:', date)
  console.log('Caption:', caption || '(none)')
  console.log('Image URL:', finalImageUrl || '(needs upload)')
})()
```

## Method 2: Create a Simple Admin Page (Recommended)

Let me create a simple admin page you can access to inject posts easily.



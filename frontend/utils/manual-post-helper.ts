/**
 * Helper utility to manually insert posts for previous days
 * 
 * Usage:
 * 1. Open browser console
 * 2. Import this function or copy the code
 * 3. Call: await insertPostForDate('2024-01-15', 'path/to/image.jpg', 'Optional caption')
 * 
 * Or use the helper function in the console:
 * 
 * import { insertPostForDate } from './utils/manual-post-helper'
 * await insertPostForDate('2024-01-15', 'https://example.com/image.jpg', 'My caption')
 */

import { supabase } from '@/lib/supabase'

interface InsertPostOptions {
  date: string // Format: 'YYYY-MM-DD'
  imageUrl: string // Public URL to the image
  caption?: string
  latitude?: number
  longitude?: number
  locationName?: string
}

/**
 * Manually insert a post for a specific date
 * @param options Post options including date, imageUrl, and optional fields
 * @returns The created post data or error
 */
export async function insertPostForDate(options: InsertPostOptions) {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      throw new Error('User not authenticated')
    }

    const { date, imageUrl, caption, latitude, longitude, locationName } = options

    // Validate date format
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new Error('Invalid date format. Use YYYY-MM-DD')
    }

    // Check if post already exists for this date
    const { data: existingPost } = await supabase
      .from('posts')
      .select('postId')
      .eq('userId', user.id)
      .eq('postDate', date)
      .single()

    if (existingPost) {
      console.warn(`Post already exists for ${date}. PostId: ${existingPost.postId}`)
      return { post: existingPost, error: null, alreadyExists: true }
    }

    // Create the post
    const { data: postData, error: postError } = await supabase
      .from('posts')
      .insert({
        userId: user.id,
        postDate: date,
        caption: caption || null,
        latitude: latitude || null,
        longitude: longitude || null,
        locationName: locationName || null
      })
      .select()
      .single()

    if (postError) {
      console.error('Error creating post:', postError)
      return { post: null, error: postError }
    }

    // Create post_media entry
    // For manual posts, we'll use the provided imageUrl directly
    const { error: mediaError } = await supabase
      .from('post_media')
      .insert({
        postId: postData.postId,
        storagePath: imageUrl, // Store the URL as storage path for manual posts
        publicUrl: imageUrl,
        width: 0, // You can specify dimensions if known
        height: 0
      })

    if (mediaError) {
      console.error('Error creating post media:', mediaError)
      // Post was created but media failed - you might want to delete the post
      return { post: postData, error: mediaError, mediaError: true }
    }

    console.log(`✅ Post created successfully for ${date}! PostId: ${postData.postId}`)
    return { post: postData, error: null }
  } catch (err) {
    console.error('Error in insertPostForDate:', err)
    return { post: null, error: err }
  }
}

/**
 * Insert multiple posts for a date range
 * @param startDate Start date (YYYY-MM-DD)
 * @param endDate End date (YYYY-MM-DD)
 * @param imageUrl Image URL to use for all posts
 * @param caption Optional caption
 */
export async function insertPostsForDateRange(
  startDate: string,
  endDate: string,
  imageUrl: string,
  caption?: string
) {
  const start = new Date(startDate)
  const end = new Date(endDate)
  const results = []

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split('T')[0]
    const result = await insertPostForDate({ date: dateStr, imageUrl, caption })
    results.push({ date: dateStr, ...result })
    // Small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 100))
  }

  return results
}

/**
 * Example usage in browser console:
 * 
 * // Single post
 * const { insertPostForDate } = await import('./utils/manual-post-helper')
 * await insertPostForDate({
 *   date: '2024-01-15',
 *   imageUrl: 'https://example.com/image.jpg',
 *   caption: 'My post caption'
 * })
 * 
 * // Multiple posts
 * const { insertPostsForDateRange } = await import('./utils/manual-post-helper')
 * await insertPostsForDateRange(
 *   '2024-01-01',
 *   '2024-01-07',
 *   'https://example.com/image.jpg',
 *   'Week of posts'
 * )
 */



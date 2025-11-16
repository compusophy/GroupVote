import { NextRequest, NextResponse } from 'next/server'
import { redis } from '@/lib/redis'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { imageUrl } = body

    if (!imageUrl) {
      return NextResponse.json(
        { error: 'Missing imageUrl' },
        { status: 400 }
      )
    }

    // Update the current image URL
    await redis.set('current:image', imageUrl)

    return NextResponse.json({ success: true, imageUrl })
  } catch (error) {
    console.error('Set current image error:', error)
    return NextResponse.json(
      { error: 'Failed to set current image' },
      { status: 500 }
    )
  }
}


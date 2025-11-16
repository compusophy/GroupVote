import { NextRequest, NextResponse } from 'next/server'
import { redis } from '@/lib/redis'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { title } = body

    if (!title) {
      return NextResponse.json(
        { error: 'Missing title' },
        { status: 400 }
      )
    }

    // Update the current title
    await redis.set('current:title', title)

    return NextResponse.json({ success: true, title })
  } catch (error) {
    console.error('Set current title error:', error)
    return NextResponse.json(
      { error: 'Failed to set current title' },
      { status: 500 }
    )
  }
}


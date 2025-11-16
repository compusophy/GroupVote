import { NextRequest, NextResponse } from 'next/server'
import { redis } from '@/lib/redis'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { link } = body

    if (!link) {
      return NextResponse.json(
        { error: 'Missing link' },
        { status: 400 }
      )
    }

    // Update the current link
    await redis.set('current:link', link)

    return NextResponse.json({ success: true, link })
  } catch (error) {
    console.error('Set current link error:', error)
    return NextResponse.json(
      { error: 'Failed to set current link' },
      { status: 500 }
    )
  }
}


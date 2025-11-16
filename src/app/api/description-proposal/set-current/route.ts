import { NextRequest, NextResponse } from 'next/server'
import { redis } from '@/lib/redis'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { description } = body

    if (!description) {
      return NextResponse.json(
        { error: 'Missing description' },
        { status: 400 }
      )
    }

    // Update the current description
    await redis.set('current:description', description)

    return NextResponse.json({ success: true, description })
  } catch (error) {
    console.error('Set current description error:', error)
    return NextResponse.json(
      { error: 'Failed to set current description' },
      { status: 500 }
    )
  }
}


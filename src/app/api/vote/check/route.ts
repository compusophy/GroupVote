import { NextRequest, NextResponse } from 'next/server'
import { redis } from '@/lib/redis'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const voteId = searchParams.get('voteId')
    const address = searchParams.get('address')

    if (!voteId || !address) {
      return NextResponse.json(
        { error: 'Missing voteId or address' },
        { status: 400 }
      )
    }

    // Check if user has voted
    const hasVoted = await redis.exists(`vote:${voteId}:user:${address}`)
    
    if (hasVoted) {
      const vote = await redis.get(`vote:${voteId}:user:${address}`)
      return NextResponse.json({
        hasVoted: true,
        vote: vote as string,
      })
    }

    return NextResponse.json({ hasVoted: false })
  } catch (error) {
    console.error('Check vote error:', error)
    return NextResponse.json(
      { error: 'Failed to check vote' },
      { status: 500 }
    )
  }
}


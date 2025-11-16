import { NextRequest, NextResponse } from 'next/server'
import { redis } from '@/lib/redis'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { voteId, address } = body

    if (!voteId || !address) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Determine vote type from voteId prefix (title:, description:, image:)
    const voteType = voteId.split(':')[0]
    const userVoteKey = `user:${address}:vote:${voteType}`

    // Check if user has already voted for a different proposal of the same type
    const previousVoteId = await redis.get(userVoteKey)
    
    if (previousVoteId && previousVoteId !== voteId) {
      // Remove vote from previous proposal
      const prevVotes = await redis.get(`vote:${previousVoteId}:count`) || 0
      if (Number(prevVotes) > 0) {
        await redis.decr(`vote:${previousVoteId}:count`)
      }
      await redis.del(`vote:${previousVoteId}:user:${address}`)
    }

    // Check if user already voted for this proposal
    const hasVoted = await redis.exists(`vote:${voteId}:user:${address}`)
    
    if (!hasVoted) {
      // Record the vote
      await redis.set(`vote:${voteId}:user:${address}`, '1')
      
      // Increment vote count for this proposal
      await redis.incr(`vote:${voteId}:count`)
      
      // Track which proposal user voted for (by type)
      await redis.set(userVoteKey, voteId)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Vote error:', error)
    return NextResponse.json(
      { error: 'Failed to record vote' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const voteId = searchParams.get('voteId')

    if (!voteId) {
      return NextResponse.json(
        { error: 'Missing voteId' },
        { status: 400 }
      )
    }

    // Get vote count for this title
    const votes = await redis.get(`vote:${voteId}:count`) || 0

    return NextResponse.json({
      votes: Number(votes),
    })
  } catch (error) {
    console.error('Get votes error:', error)
    return NextResponse.json(
      { error: 'Failed to get votes' },
      { status: 500 }
    )
  }
}

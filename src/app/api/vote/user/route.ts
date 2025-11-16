import { NextRequest, NextResponse } from 'next/server'
import { redis } from '@/lib/redis'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const address = searchParams.get('address')
    const voteType = searchParams.get('voteType') // Optional: title, description, image, link

    if (!address) {
      return NextResponse.json(
        { error: 'Missing address' },
        { status: 400 }
      )
    }

    if (voteType) {
      // Get vote for specific type
      const voteId = await redis.get(`user:${address}:vote:${voteType}`)
      return NextResponse.json({
        voteId: voteId || null,
      })
    } else {
      // Get all votes for user
      const titleVote = await redis.get(`user:${address}:vote:title`)
      const descriptionVote = await redis.get(`user:${address}:vote:description`)
      const imageVote = await redis.get(`user:${address}:vote:image`)
      const linkVote = await redis.get(`user:${address}:vote:link`)
      
      return NextResponse.json({
        title: titleVote || null,
        description: descriptionVote || null,
        image: imageVote || null,
        link: linkVote || null,
      })
    }
  } catch (error) {
    console.error('Get user vote error:', error)
    return NextResponse.json(
      { error: 'Failed to get user vote' },
      { status: 500 }
    )
  }
}


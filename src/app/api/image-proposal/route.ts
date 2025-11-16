import { NextRequest, NextResponse } from 'next/server'
import { redis } from '@/lib/redis'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { proposedImageUrl, address } = body

    if (!proposedImageUrl || !address) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Validate URL format
    try {
      new URL(proposedImageUrl)
    } catch {
      return NextResponse.json(
        { error: 'Invalid URL format' },
        { status: 400 }
      )
    }

    // Create a vote ID based on the image URL (hash it)
    const voteId = `image:${Buffer.from(proposedImageUrl.trim()).toString('base64').slice(0, 30)}`
    
    // Check if proposal already exists
    const existing = await redis.get(`proposal:${voteId}`)
    if (existing) {
      return NextResponse.json(
        { error: 'This image has already been proposed' },
        { status: 400 }
      )
    }
    
    // Store the proposal
    await redis.set(`proposal:${voteId}`, JSON.stringify({
      proposedImageUrl: proposedImageUrl.trim(),
      proposer: address,
      timestamp: Date.now(),
    }))

    // Initialize vote count if it doesn't exist
    await redis.setnx(`vote:${voteId}:count`, 0)

    return NextResponse.json({ voteId, success: true })
  } catch (error) {
    console.error('Proposal error:', error)
    return NextResponse.json(
      { error: 'Failed to create proposal' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    // Get current image URL (stored as 'current:image')
    const currentImageUrl = await redis.get('current:image') || ''
    
    // Get all image proposals
    const keys = await redis.keys('proposal:image:*')
    const proposals = await Promise.all(
      keys.map(async (key) => {
        const proposalData = await redis.get(key)
        const proposal = typeof proposalData === 'string' ? JSON.parse(proposalData) : proposalData
        const voteId = key.replace('proposal:', '')
        const votes = await redis.get(`vote:${voteId}:count`) || 0
        return {
          ...proposal,
          voteId,
          votes: Number(votes),
        }
      })
    )

    return NextResponse.json({
      currentImageUrl: currentImageUrl as string,
      proposals,
    })
  } catch (error) {
    console.error('Get proposals error:', error)
    return NextResponse.json(
      { error: 'Failed to get proposals' },
      { status: 500 }
    )
  }
}


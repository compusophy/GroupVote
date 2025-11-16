'use client'

import { useState, useEffect } from 'react'
import { useAccount } from 'wagmi'
import { Loader2, Plus, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface DescriptionVotingModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentDescription: string
  onDescriptionUpdate?: (newDescription: string) => void
}

interface Proposal {
  voteId: string
  proposedDescription: string
  proposer: string
  timestamp: number
  votes: number
}

export function DescriptionVotingModal({
  open,
  onOpenChange,
  currentDescription,
  onDescriptionUpdate,
}: DescriptionVotingModalProps) {
  const account = useAccount()
  const address = account?.addresses?.[0]
  const [proposals, setProposals] = useState<Proposal[]>([])
  const [newDescription, setNewDescription] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isProposing, setIsProposing] = useState(false)
  const [votingOn, setVotingOn] = useState<string | null>(null)
  const [userVote, setUserVote] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const DESCRIPTION_MAX_LENGTH = 140

  // Fetch all proposals when modal opens
  useEffect(() => {
    if (open) {
      fetchProposals()
    }
  }, [open])

  // Check user vote after proposals are loaded
  useEffect(() => {
    if (open && address && proposals.length > 0) {
      checkUserVote()
    }
  }, [open, address, proposals.length])

  const fetchProposals = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/description-proposal')
      const data = await response.json()
      
      if (response.ok) {
        // Sort by votes descending
        const sorted = (data.proposals || []).sort((a: Proposal, b: Proposal) => {
          return b.votes - a.votes
        })
        setProposals(sorted)
      }
    } catch (err) {
      console.error('Error fetching proposals:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const checkUserVote = async () => {
    if (!address) return

    try {
      // Check if user voted for any description proposal
      const response = await fetch(`/api/vote/user?address=${address}&voteType=description`)
      const data = await response.json()
      if (data.voteId) {
        setUserVote(data.voteId)
      }
    } catch (err) {
      console.error('Error checking user vote:', err)
    }
  }

  const handleProposeDescription = async () => {
    if (!address) {
      setError('Please connect your wallet first')
      return
    }

    if (!newDescription.trim() || newDescription === currentDescription) {
      setError('Please enter a different description')
      return
    }

    if (newDescription.trim().length > DESCRIPTION_MAX_LENGTH) {
      setError(`Description must be ${DESCRIPTION_MAX_LENGTH} characters or less`)
      return
    }

    // Check if description already exists
    if (proposals.some(p => p.proposedDescription.toLowerCase() === newDescription.toLowerCase())) {
      setError('This description has already been proposed')
      return
    }

    setIsProposing(true)
    setError(null)

    try {
      const response = await fetch('/api/description-proposal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          proposedDescription: newDescription.trim(),
          address,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create proposal')
      }

      setNewDescription('')
      await fetchProposals()
    } catch (err: any) {
      setError(err.message || 'Failed to create proposal')
    } finally {
      setIsProposing(false)
    }
  }

  const handleVote = async (voteId: string) => {
    if (!address) {
      setError('Please connect your wallet first')
      return
    }

    setVotingOn(voteId)
    setError(null)

    try {
      const response = await fetch('/api/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          voteId,
          address,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to record vote')
      }

      setUserVote(voteId)
      await fetchProposals()
      await updateCurrentDescriptionIfWinning()
    } catch (err: any) {
      setError(err.message || 'Failed to record vote')
    } finally {
      setVotingOn(null)
    }
  }

  const updateCurrentDescriptionIfWinning = async () => {
    if (proposals.length === 0) return

    // Get updated proposals to find the winner
    const response = await fetch('/api/description-proposal')
    const data = await response.json()
    
    if (response.ok && data.proposals && data.proposals.length > 0) {
      // Sort by votes descending
      const sorted = [...data.proposals].sort((a: Proposal, b: Proposal) => {
        return b.votes - a.votes
      })

      const leadingProposal = sorted[0]

      // Update current description if there's a clear winner with at least 1 vote
      if (leadingProposal.votes > 0 && leadingProposal.proposedDescription !== currentDescription) {
        try {
          await fetch('/api/description-proposal/set-current', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              description: leadingProposal.proposedDescription,
            }),
          })
          
          // Update parent component via callback
          if (onDescriptionUpdate) {
            onDescriptionUpdate(leadingProposal.proposedDescription)
          } else {
            // Fallback to reload if no callback provided
            window.location.reload()
          }
        } catch (err) {
          console.error('Failed to update current description:', err)
        }
      }
    }
  }

  const handleClose = () => {
    onOpenChange(false)
    setTimeout(() => {
      setNewDescription('')
      setError(null)
      setVotingOn(null)
    }, 200)
  }

  const totalVotes = proposals.reduce((sum, p) => sum + p.votes, 0)
  const leadingProposal = proposals.length > 0 ? proposals[0] : null

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent 
        className="sm:max-w-[700px] max-h-[85vh] overflow-hidden flex flex-col"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <DialogHeader className="border-b pb-4">
          <DialogTitle className="text-2xl font-light tracking-wide">
            Description Selection
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground font-light">
            Cast your vote for the description that best represents this project
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex-1 overflow-y-auto space-y-6 py-6 px-1">
          {/* Current Description */}
          <div className="space-y-2">
            <div className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
              Current Description
            </div>
            <div className="px-4 py-3 bg-muted/50 rounded-lg border border-border/50">
              <div className="text-sm font-light tracking-wide leading-relaxed">{currentDescription}</div>
            </div>
          </div>

          {/* Propose New Description */}
          <div className="space-y-2">
            <div className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
              Propose New Description
            </div>
            <div className="space-y-2">
              <div className="flex gap-2 pl-0.5">
                <Input
                  placeholder="Enter description proposal..."
                  value={newDescription}
                  onChange={(e) => {
                    if (e.target.value.length <= DESCRIPTION_MAX_LENGTH) {
                      setNewDescription(e.target.value)
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newDescription.trim() && !isProposing) {
                      handleProposeDescription()
                    }
                  }}
                  disabled={isProposing}
                  maxLength={DESCRIPTION_MAX_LENGTH}
                  autoFocus={false}
                  className="font-light focus-visible:ring-offset-0"
                />
                <Button
                  onClick={handleProposeDescription}
                  disabled={!newDescription.trim() || newDescription === currentDescription || isProposing || newDescription.trim().length > DESCRIPTION_MAX_LENGTH}
                  variant="outline"
                  className="shrink-0"
                >
                  {isProposing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Plus className="h-4 w-4 mr-2" />
                      Add
                    </>
                  )}
                </Button>
              </div>
              <div className="text-xs text-muted-foreground font-light pl-0.5">
                {newDescription.length}/{DESCRIPTION_MAX_LENGTH} characters
              </div>
            </div>
          </div>

          {error && (
            <div className="px-4 py-3 text-sm text-destructive bg-destructive/10 rounded-lg border border-destructive/20">
              {error}
            </div>
          )}

          {/* Proposals List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
                Description Pool
              </div>
              {totalVotes > 0 && (
                <div className="text-xs text-muted-foreground font-light">
                  {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'} total
                </div>
              )}
            </div>
            
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : proposals.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground text-sm font-light">
                No proposals yet. Be the first to propose a description.
              </div>
            ) : (
              <div className="space-y-2">
                {proposals.map((proposal, index) => {
                  const hasVoted = userVote === proposal.voteId
                  const isVoting = votingOn === proposal.voteId
                  const isLeading = index === 0 && proposal.votes > 0
                  const votePercentage = totalVotes > 0 
                    ? Math.round((proposal.votes / totalVotes) * 100) 
                    : 0

                  return (
                    <div
                      key={proposal.voteId}
                      className={`group relative p-4 rounded-lg border transition-all ${
                        hasVoted
                          ? 'bg-primary/5 border-primary/30'
                          : 'bg-background border-border hover:border-primary/30 hover:bg-muted/30'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className={`text-sm font-light tracking-wide mb-2 leading-relaxed ${
                            isLeading ? 'text-primary' : ''
                          }`}>
                            {proposal.proposedDescription}
                          </div>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground font-light">
                            <span>{proposal.votes} {proposal.votes === 1 ? 'vote' : 'votes'}</span>
                            {votePercentage > 0 && (
                              <span className="text-muted-foreground/70">
                                {votePercentage}%
                              </span>
                            )}
                            {isLeading && (
                              <span className="text-primary font-medium">Leading</span>
                            )}
                          </div>
                          {votePercentage > 0 && (
                            <div className="mt-2 h-1 bg-muted rounded-full overflow-hidden">
                              <div
                                className="h-full bg-primary transition-all duration-500"
                                style={{ width: `${votePercentage}%` }}
                              />
                            </div>
                          )}
                        </div>
                        
                        <div className="shrink-0">
                          {hasVoted ? (
                            <div className="flex items-center gap-2 px-3 py-1.5 bg-primary/10 text-primary rounded-md text-sm font-light">
                              <CheckCircle2 className="h-4 w-4" />
                              <span>Voted</span>
                            </div>
                          ) : (
                            <Button
                              onClick={() => handleVote(proposal.voteId)}
                              variant={isLeading ? "default" : "outline"}
                              disabled={isVoting || !address}
                              size="sm"
                              className="font-light"
                            >
                              {isVoting ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                'Vote'
                              )}
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}


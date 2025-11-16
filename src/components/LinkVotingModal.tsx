'use client'

import { useState, useEffect } from 'react'
import { useAccount } from 'wagmi'
import { Loader2, Plus, CheckCircle2, ExternalLink, Link as LinkIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface LinkVotingModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentLink: string
  onLinkUpdate?: (newLink: string) => void
}

interface Proposal {
  voteId: string
  proposedLink: string
  proposer: string
  timestamp: number
  votes: number
}

export function LinkVotingModal({
  open,
  onOpenChange,
  currentLink,
  onLinkUpdate,
}: LinkVotingModalProps) {
  const account = useAccount()
  const address = account?.addresses?.[0]
  const [proposals, setProposals] = useState<Proposal[]>([])
  const [newLink, setNewLink] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isProposing, setIsProposing] = useState(false)
  const [votingOn, setVotingOn] = useState<string | null>(null)
  const [userVote, setUserVote] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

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
      const response = await fetch('/api/link-proposal')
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
      // Check if user voted for any link proposal
      const response = await fetch(`/api/vote/user?address=${address}&voteType=link`)
      const data = await response.json()
      if (data.voteId) {
        setUserVote(data.voteId)
      }
    } catch (err) {
      console.error('Error checking user vote:', err)
    }
  }

  const validateUrl = (url: string): boolean => {
    try {
      new URL(url)
      return true
    } catch {
      return false
    }
  }

  const handleProposeLink = async () => {
    if (!address) {
      setError('Please connect your wallet first')
      return
    }

    if (!newLink.trim() || newLink === currentLink) {
      setError('Please enter a different link')
      return
    }

    if (!validateUrl(newLink.trim())) {
      setError('Please enter a valid URL (e.g., https://example.com)')
      return
    }

    // Check if link already exists
    if (proposals.some(p => p.proposedLink.toLowerCase() === newLink.toLowerCase())) {
      setError('This link has already been proposed')
      return
    }

    setIsProposing(true)
    setError(null)

    try {
      const response = await fetch('/api/link-proposal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          proposedLink: newLink.trim(),
          address,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create proposal')
      }

      setNewLink('')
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
      await updateCurrentLinkIfWinning()
    } catch (err: any) {
      setError(err.message || 'Failed to record vote')
    } finally {
      setVotingOn(null)
    }
  }

  const updateCurrentLinkIfWinning = async () => {
    if (proposals.length === 0) return

    // Get updated proposals to find the winner
    const response = await fetch('/api/link-proposal')
    const data = await response.json()
    
    if (response.ok && data.proposals && data.proposals.length > 0) {
      // Sort by votes descending
      const sorted = [...data.proposals].sort((a: Proposal, b: Proposal) => {
        return b.votes - a.votes
      })

      const leadingProposal = sorted[0]

      // Update current link if there's a clear winner with at least 1 vote
      if (leadingProposal.votes > 0 && leadingProposal.proposedLink !== currentLink) {
        try {
          await fetch('/api/link-proposal/set-current', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              link: leadingProposal.proposedLink,
            }),
          })
          
          // Update parent component via callback
          if (onLinkUpdate) {
            onLinkUpdate(leadingProposal.proposedLink)
          } else {
            // Fallback to reload if no callback provided
            window.location.reload()
          }
        } catch (err) {
          console.error('Failed to update current link:', err)
        }
      }
    }
  }

  const handleClose = () => {
    onOpenChange(false)
    setTimeout(() => {
      setNewLink('')
      setError(null)
      setVotingOn(null)
    }, 200)
  }

  const totalVotes = proposals.reduce((sum, p) => sum + p.votes, 0)
  const leadingProposal = proposals.length > 0 ? proposals[0] : null

  // Helper function to remove protocol from URL for display
  const removeProtocol = (url: string): string => {
    try {
      const urlObj = new URL(url)
      return urlObj.hostname + urlObj.pathname + urlObj.search + urlObj.hash
    } catch {
      return url.replace(/^https?:\/\//, '')
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent 
        className="sm:max-w-[700px] max-h-[85vh] overflow-hidden flex flex-col"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <DialogHeader className="border-b pb-4">
          <DialogTitle className="text-2xl font-light tracking-wide">
            Link Selection
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground font-light">
            Cast your vote for the link that best represents this project
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex-1 overflow-y-auto space-y-6 py-6 px-1">
          {/* Current Link */}
          <div className="space-y-2">
            <div className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
              Current Link
            </div>
            <div className="px-4 py-3 bg-muted/50 rounded-lg border border-border/50">
              {currentLink ? (
                <a
                  href={currentLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-light tracking-wide text-primary hover:underline flex items-center gap-2"
                >
                  <LinkIcon className="h-3 w-3 shrink-0" />
                  {removeProtocol(currentLink)}
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
              ) : (
                <div className="text-sm font-light tracking-wide text-muted-foreground">No link</div>
              )}
            </div>
          </div>

          {/* Propose New Link */}
          <div className="space-y-2">
            <div className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
              Propose New Link
            </div>
            <div className="flex gap-2 pl-0.5">
              <Input
                placeholder="https://example.com"
                value={newLink}
                onChange={(e) => setNewLink(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newLink.trim() && !isProposing) {
                    handleProposeLink()
                  }
                }}
                disabled={isProposing}
                autoFocus={false}
                className="font-light focus-visible:ring-offset-0"
              />
              <Button
                onClick={handleProposeLink}
                disabled={!newLink.trim() || newLink === currentLink || isProposing || !validateUrl(newLink.trim())}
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
                Link Pool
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
                No proposals yet. Be the first to propose a link.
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
                          <a
                            href={proposal.proposedLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`text-sm font-light tracking-wide mb-2 leading-relaxed hover:underline flex items-center gap-2 ${
                              isLeading ? 'text-primary' : ''
                            }`}
                          >
                            <LinkIcon className="h-3 w-3 shrink-0" />
                            {removeProtocol(proposal.proposedLink)}
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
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


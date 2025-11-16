'use client'

import { useState } from 'react'
import { CheckCircle2, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface VotingModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  question?: string
}

export function VotingModal({
  open,
  onOpenChange,
  question = 'Do you approve this proposal?',
}: VotingModalProps) {
  const [selectedVote, setSelectedVote] = useState<'yes' | 'no' | null>(null)
  const [hasVoted, setHasVoted] = useState(false)

  const handleVote = (vote: 'yes' | 'no') => {
    setSelectedVote(vote)
    setHasVoted(true)
    // Here you would typically submit the vote to a smart contract or API
    // For now, we'll just show a confirmation
  }

  const handleClose = () => {
    onOpenChange(false)
    // Reset state when modal closes
    setTimeout(() => {
      setSelectedVote(null)
      setHasVoted(false)
    }, 200)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Cast Your Vote</DialogTitle>
          <DialogDescription>{question}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          {!hasVoted ? (
            <div className="flex gap-3">
              <Button
                onClick={() => handleVote('yes')}
                className="flex-1 h-20 flex-col gap-2"
                variant="outline"
              >
                <CheckCircle2 className="h-6 w-6 text-green-500" />
                <span className="text-lg font-semibold">Yes</span>
              </Button>
              <Button
                onClick={() => handleVote('no')}
                className="flex-1 h-20 flex-col gap-2"
                variant="outline"
              >
                <XCircle className="h-6 w-6 text-red-500" />
                <span className="text-lg font-semibold">No</span>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-center gap-2 p-4 bg-muted rounded-lg">
                {selectedVote === 'yes' ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                    <span className="font-semibold">You voted: Yes</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-red-500" />
                    <span className="font-semibold">You voted: No</span>
                  </>
                )}
              </div>
              <Button onClick={handleClose} className="w-full">
                Close
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}


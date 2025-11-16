'use client'

import { useState } from 'react'
import { Wallet, Vote } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { WalletModal } from '@/components/WalletModal'
import { VotingModal } from '@/components/VotingModal'

export function Header() {
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false)
  const [isVotingModalOpen, setIsVotingModalOpen] = useState(false)

  return (
    <>
      {/* Wallet button - hidden for now, will re-enable later */}
      {false && (
        <header className="fixed top-0 right-0 z-40 pt-5 pr-5">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setIsWalletModalOpen(true)}
            className="h-10 w-10"
          >
            <Wallet className="h-5 w-5" />
            <span className="sr-only">Open wallet</span>
          </Button>
        </header>
      )}
      {/* Vote button - hidden for now, will re-enable later */}
      {false && (
        <div className="fixed bottom-0 right-0 z-40 pb-6 pr-6">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setIsVotingModalOpen(true)}
            className="h-12 w-12"
          >
            <Vote className="h-6 w-6" />
            <span className="sr-only">Open voting</span>
          </Button>
        </div>
      )}
      <WalletModal
        open={isWalletModalOpen}
        onOpenChange={setIsWalletModalOpen}
      />
      <VotingModal
        open={isVotingModalOpen}
        onOpenChange={setIsVotingModalOpen}
      />
    </>
  )
}


'use client'

import { useAccount, useConnect, useDisconnect } from 'wagmi'
import { Wallet, LogOut, Copy, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useState } from 'react'

interface WalletModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function WalletModal({ open, onOpenChange }: WalletModalProps) {
  const account = useAccount()
  const { connectors, connect, status, error } = useConnect()
  const { disconnect } = useDisconnect()
  const [copied, setCopied] = useState(false)

  const address = account.addresses?.[0]

  const copyAddress = () => {
    if (address) {
      navigator.clipboard.writeText(address)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`
  }

  const handleDisconnect = () => {
    disconnect()
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5" />
            {account.status === 'connected' ? 'Account' : 'Connect Wallet'}
          </DialogTitle>
          <DialogDescription>
            {account.status === 'connected'
              ? 'Your connected wallet information'
              : 'Choose a wallet to connect to your account'}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {account.status === 'connected' ? (
            <>
              <div className="space-y-3">
                <div className="flex items-center justify-between py-2">
                  <span className="text-sm font-medium text-muted-foreground">
                    Status
                  </span>
                  <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-500/10 text-green-500">
                    Connected
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-sm font-medium text-muted-foreground">
                    Address
                  </span>
                  <div className="flex items-center gap-2">
                    <code className="px-2 py-1 text-sm bg-muted rounded">
                      {address ? formatAddress(address) : 'N/A'}
                    </code>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={copyAddress}
                      className="h-8 w-8"
                    >
                      {copied ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-sm font-medium text-muted-foreground">
                    Chain ID
                  </span>
                  <span className="text-sm font-mono">{account.chainId}</span>
                </div>
              </div>
              <Button
                variant="destructive"
                className="w-full"
                onClick={handleDisconnect}
              >
                <LogOut className="mr-2 h-4 w-4" />
                Disconnect
              </Button>
            </>
          ) : (
            <>
              <div className="space-y-2">
                {connectors.map((connector) => (
                  <Button
                    key={connector.uid}
                    onClick={() => connect({ connector })}
                    className="w-full justify-start"
                    variant="outline"
                    disabled={status === 'pending'}
                  >
                    <Wallet className="mr-2 h-4 w-4" />
                    {connector.name}
                  </Button>
                ))}
              </div>
              {status === 'pending' && (
                <p className="text-sm text-muted-foreground text-center py-2">
                  Connecting...
                </p>
              )}
              {error && (
                <div className="p-3 text-sm text-destructive bg-destructive/10 rounded-md">
                  {error.message}
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}


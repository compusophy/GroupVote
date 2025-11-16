'use client'

import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { useAccount } from 'wagmi'
import { Vote, Link as LinkIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { sdk } from '@farcaster/miniapp-sdk'

const TitleVotingModal = dynamic(
  () => import('@/components/TitleVotingModal').then((mod) => mod.TitleVotingModal),
  { ssr: false }
)

const DescriptionVotingModal = dynamic(
  () => import('@/components/DescriptionVotingModal').then((mod) => mod.DescriptionVotingModal),
  { ssr: false }
)

const ImageVotingModal = dynamic(
  () => import('@/components/ImageVotingModal').then((mod) => mod.ImageVotingModal),
  { ssr: false }
)

const LinkVotingModal = dynamic(
  () => import('@/components/LinkVotingModal').then((mod) => mod.LinkVotingModal),
  { ssr: false }
)

export default function Home() {
  const account = useAccount()
  const [isTitleVoteModalOpen, setIsTitleVoteModalOpen] = useState(false)
  const [isDescriptionVoteModalOpen, setIsDescriptionVoteModalOpen] = useState(false)
  const [isImageVoteModalOpen, setIsImageVoteModalOpen] = useState(false)
  const [isLinkVoteModalOpen, setIsLinkVoteModalOpen] = useState(false)
  const [currentTitle, setCurrentTitle] = useState<string | null>(null)
  const [currentDescription, setCurrentDescription] = useState<string | null>(null)
  const [currentImageUrl, setCurrentImageUrl] = useState<string | null>(null)
  const [currentLink, setCurrentLink] = useState<string | null>(null)
  const [isLoadingTitle, setIsLoadingTitle] = useState(true)
  const [isLoadingDescription, setIsLoadingDescription] = useState(true)
  const [isLoadingImage, setIsLoadingImage] = useState(true)
  const [isLoadingLink, setIsLoadingLink] = useState(true)

  // Helper function to remove protocol from URL for display
  const removeProtocol = (url: string): string => {
    try {
      const urlObj = new URL(url)
      return urlObj.hostname + urlObj.pathname + urlObj.search + urlObj.hash
    } catch {
      return url.replace(/^https?:\/\//, '')
    }
  }

  useEffect(() => {
    // Fetch current title, description, and image from API
    const fetchData = async () => {
      try {
        const [titleResponse, descResponse, imageResponse, linkResponse] = await Promise.all([
          fetch('/api/title-proposal'),
          fetch('/api/description-proposal'),
          fetch('/api/image-proposal'),
          fetch('/api/link-proposal'),
        ])
        
        const titleData = await titleResponse.json()
        const descData = await descResponse.json()
        const imageData = await imageResponse.json()
        const linkData = await linkResponse.json()
        
        if (titleResponse.ok && titleData.currentTitle) {
          setCurrentTitle(titleData.currentTitle)
        } else {
          setCurrentTitle('Web3 Wallet')
        }
        
        if (descResponse.ok && descData.currentDescription) {
          setCurrentDescription(descData.currentDescription)
        } else {
          setCurrentDescription('Click the wallet icon in the top right to connect your wallet')
        }
        
        if (imageResponse.ok && imageData.currentImageUrl) {
          setCurrentImageUrl(imageData.currentImageUrl)
        } else {
          setCurrentImageUrl('')
        }
        
        if (linkResponse.ok && linkData.currentLink) {
          setCurrentLink(linkData.currentLink)
        } else {
          setCurrentLink('')
        }
      } catch (err) {
        console.error('Error fetching data:', err)
        setCurrentTitle('Web3 Wallet')
        setCurrentDescription('Click the wallet icon in the top right to connect your wallet')
        setCurrentImageUrl('')
        setCurrentLink('')
      } finally {
        setIsLoadingTitle(false)
        setIsLoadingDescription(false)
        setIsLoadingImage(false)
        setIsLoadingLink(false)
      }
    }
    fetchData()
  }, [])

  // Call ready() to clear the splash screen once the app is loaded
  useEffect(() => {
    // Wait for all data to be loaded before calling ready
    if (!isLoadingTitle && !isLoadingDescription && !isLoadingImage && !isLoadingLink) {
      sdk.actions.ready().catch((err) => {
        // Silently fail if not in a Mini App context (e.g., regular web browser)
        if (process.env.NODE_ENV === 'development') {
          console.log('SDK ready() called (may fail in non-Mini App contexts):', err)
        }
      })
    }
  }, [isLoadingTitle, isLoadingDescription, isLoadingImage, isLoadingLink])

  return (
    <div className="min-h-screen p-4 md:p-8 flex items-center justify-center">
      <div className="mx-auto max-w-2xl w-full">
        <div className="flex flex-col items-center space-y-10">
          {/* Image */}
          <div className="relative">
            <div className="border-2 border-dashed border-border rounded-lg p-6">
              {isLoadingImage ? (
                <div className="w-24 h-24 bg-muted/50 animate-pulse rounded-full" />
              ) : (
                <>
                  {currentImageUrl ? (
                    <img
                      src={currentImageUrl}
                      alt="Project"
                      className="w-24 h-24 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center">
                      <span className="text-xs text-muted-foreground">No image</span>
                    </div>
                  )}
                  {!isLoadingImage && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setIsImageVoteModalOpen(true)}
                      className="absolute -top-5 -right-5 h-10 w-10 p-0 border border-border bg-background"
                    >
                      <Vote className="h-5 w-5" />
                      <span className="sr-only">Vote on editing image</span>
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>
          
          {/* Title */}
          <div className="relative">
            <div className="border-2 border-dashed border-border rounded-lg p-6">
              {isLoadingTitle ? (
                <div className="h-10 w-64 bg-muted/50 animate-pulse rounded" />
              ) : (
                <>
                  <h1 className="text-4xl font-bold tracking-tight">{currentTitle}</h1>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsTitleVoteModalOpen(true)}
                    className="absolute -top-5 -right-5 h-10 w-10 p-0 border border-border bg-background"
                  >
                    <Vote className="h-5 w-5" />
                    <span className="sr-only">Vote on editing title</span>
                  </Button>
                </>
              )}
            </div>
          </div>
          
          {/* Description */}
          <div className="relative">
            <div className="border-2 border-dashed border-border rounded-lg p-6">
              {isLoadingDescription ? (
                <div className="h-6 w-96 bg-muted/50 animate-pulse rounded" />
              ) : (
                <>
                  <p className="text-muted-foreground">{currentDescription}</p>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsDescriptionVoteModalOpen(true)}
                    className="absolute -top-5 -right-5 h-10 w-10 p-0 border border-border bg-background"
                  >
                    <Vote className="h-5 w-5" />
                    <span className="sr-only">Vote on editing description</span>
                  </Button>
                </>
              )}
            </div>
          </div>
          
          {/* Link */}
          <div className="relative">
            <div className="border-2 border-dashed border-border rounded-lg p-6">
              {isLoadingLink ? (
                <div className="h-6 w-96 bg-muted/50 animate-pulse rounded" />
              ) : (
                <>
                  {currentLink ? (
                    <a
                      href={currentLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-muted-foreground hover:text-primary hover:underline flex items-center gap-2"
                    >
                      <LinkIcon className="h-4 w-4 shrink-0" />
                      {removeProtocol(currentLink)}
                    </a>
                  ) : (
                    <p className="text-muted-foreground">No link</p>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsLinkVoteModalOpen(true)}
                    className="absolute -top-5 -right-5 h-10 w-10 p-0 border border-border bg-background"
                  >
                    <Vote className="h-5 w-5" />
                    <span className="sr-only">Vote on editing link</span>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      {currentTitle && (
        <TitleVotingModal
          open={isTitleVoteModalOpen}
          onOpenChange={setIsTitleVoteModalOpen}
          currentTitle={currentTitle}
          onTitleUpdate={(newTitle) => {
            setCurrentTitle(newTitle)
            setIsLoadingTitle(false)
          }}
        />
      )}
      {currentDescription && (
        <DescriptionVotingModal
          open={isDescriptionVoteModalOpen}
          onOpenChange={setIsDescriptionVoteModalOpen}
          currentDescription={currentDescription}
          onDescriptionUpdate={(newDescription) => {
            setCurrentDescription(newDescription)
            setIsLoadingDescription(false)
          }}
        />
      )}
      {currentImageUrl !== null && (
        <ImageVotingModal
          open={isImageVoteModalOpen}
          onOpenChange={setIsImageVoteModalOpen}
          currentImageUrl={currentImageUrl || ''}
          onImageUpdate={(newImageUrl) => {
            setCurrentImageUrl(newImageUrl)
            setIsLoadingImage(false)
          }}
        />
      )}
      {currentLink !== null && (
        <LinkVotingModal
          open={isLinkVoteModalOpen}
          onOpenChange={setIsLinkVoteModalOpen}
          currentLink={currentLink || ''}
          onLinkUpdate={(newLink) => {
            setCurrentLink(newLink)
            setIsLoadingLink(false)
          }}
        />
      )}
    </div>
  )
}

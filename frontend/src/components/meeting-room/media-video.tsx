import { useEffect, useRef, type RefObject } from 'react'
import { cn } from '@/lib/utils'

export function StreamVideo({
  stream,
  muted = true,
  mirrored = false,
  className,
  videoRef,
}: {
  stream: MediaStream | null
  muted?: boolean
  mirrored?: boolean
  className?: string
  videoRef?: RefObject<HTMLVideoElement | null>
}) {
  const internalRef = useRef<HTMLVideoElement | null>(null)

  useEffect(() => {
    const element = internalRef.current
    if (!element) return
    element.srcObject = stream ?? null
    if (stream) {
      const playPromise = element.play()
      if (playPromise) void playPromise.catch(() => {})
    }
    return () => {
      element.srcObject = null
    }
  }, [stream])

  return (
    <video
      ref={(node) => {
        internalRef.current = node
        if (videoRef) videoRef.current = node
      }}
      autoPlay
      playsInline
      muted={muted}
      className={cn('size-full object-cover', mirrored && '-scale-x-100', className)}
    />
  )
}

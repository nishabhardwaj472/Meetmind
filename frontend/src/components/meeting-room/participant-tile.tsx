import type { RefObject } from 'react'
import { MicOff } from 'lucide-react'
import { cn } from '@/lib/utils'
import { initialsOf } from '@/lib/format'
import { StreamVideo } from './media-video'
import type { RoomParticipant } from './types'

const TONES = [
  {
    backdrop: 'from-primary/35 via-primary/10 to-transparent',
    avatar: 'bg-primary/25 text-primary',
    bar: 'bg-primary',
  },
  {
    backdrop: 'from-chart-2/35 via-chart-2/10 to-transparent',
    avatar: 'bg-chart-2/25 text-chart-2',
    bar: 'bg-chart-2',
  },
  {
    backdrop: 'from-chart-3/30 via-chart-3/10 to-transparent',
    avatar: 'bg-chart-3/20 text-chart-3',
    bar: 'bg-chart-3',
  },
  {
    backdrop: 'from-success/25 via-success/10 to-transparent',
    avatar: 'bg-success/20 text-success',
    bar: 'bg-success',
  },
  {
    backdrop: 'from-warning/25 via-warning/10 to-transparent',
    avatar: 'bg-warning/20 text-warning',
    bar: 'bg-warning',
  },
]

function toneFor(name: string) {
  const sum = name.split('').reduce((total, char) => total + char.charCodeAt(0), 0)
  return TONES[sum % TONES.length]
}

function SpeakingBars({ barClass }: { barClass: string }) {
  return (
    <span className="flex h-5 items-end gap-[3px]" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((index) => (
        <span
          key={index}
          className={cn('animate-wave w-[3px] rounded-full', barClass)}
          style={{
            height: `${[55, 100, 70, 90, 45][index]}%`,
            animationDelay: `${index * 0.13}s`,
            animationDuration: `${0.9 + (index % 3) * 0.22}s`,
          }}
        />
      ))}
    </span>
  )
}

export function ParticipantTile({
  participant,
  stream,
  isSpeaking,
  videoRef,
  compact = false,
  className,
}: {
  participant: RoomParticipant
  stream?: MediaStream | null
  isSpeaking: boolean
  videoRef?: RefObject<HTMLVideoElement | null>
  compact?: boolean
  className?: string
}) {
  const tone = toneFor(participant.name)
  const showVideo = participant.isLocal && participant.cameraOn && Boolean(stream)

  return (
    <div
      className={cn(
        'relative isolate aspect-video w-full overflow-hidden rounded-2xl border bg-[#0d0b16] transition-all duration-300',
        isSpeaking
          ? 'border-primary/70 shadow-[0_0_0_1px_var(--primary),0_22px_50px_-28px_var(--primary)]'
          : 'border-border/70',
        className,
      )}
    >
      {showVideo ? (
        <StreamVideo
          stream={stream ?? null}
          muted
          mirrored
          videoRef={videoRef}
          className="absolute inset-0 size-full"
        />
      ) : (
        <div
          className={cn(
            'absolute inset-0 flex items-center justify-center bg-gradient-to-br to-background',
            tone.backdrop,
          )}
        >
          <div aria-hidden="true" className="bg-grid-subtle absolute inset-0 opacity-70" />
          <div className="relative flex flex-col items-center gap-2.5">
            <span
              className={cn(
                'flex items-center justify-center rounded-full font-semibold ring-1 ring-white/10 ring-inset transition-transform',
                tone.avatar,
                compact ? 'size-10 text-xs' : 'size-16 text-lg sm:size-20 sm:text-xl',
                isSpeaking && 'scale-105',
              )}
            >
              {initialsOf(participant.name)}
            </span>
            {isSpeaking && <SpeakingBars barClass={tone.bar} />}
          </div>
        </div>
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-background/95 via-background/40 to-transparent"
      />

      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
        {participant.isHost && (
          <span className="bg-warning/20 text-warning rounded-md px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase backdrop-blur">
            Host
          </span>
        )}
        {isSpeaking && (
          <span className="bg-primary/85 text-primary-foreground inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold backdrop-blur">
            <span aria-hidden="true" className="bg-primary-foreground size-1.5 rounded-full" />
            Speaking
          </span>
        )}
      </div>

      <div className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2">
        <span className="bg-background/75 text-foreground inline-flex min-w-0 items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium backdrop-blur">
          {!participant.micOn && (
            <>
              <MicOff className="text-destructive size-3.5 shrink-0" aria-hidden="true" />
              <span className="sr-only">Muted</span>
            </>
          )}
          <span className="truncate">
            {participant.name}
            {participant.isLocal ? ' (You)' : ''}
          </span>
        </span>
        {participant.isLocal && !participant.cameraOn && (
          <span className="bg-background/75 text-muted-foreground rounded-md px-1.5 py-0.5 text-[10px] font-medium backdrop-blur">
            Camera off
          </span>
        )}
        {!participant.isLocal && !participant.cameraOn && (
          <span className="bg-background/75 text-muted-foreground rounded-md px-1.5 py-0.5 text-[10px] font-medium backdrop-blur">
            Camera off
          </span>
        )}
      </div>
    </div>
  )
}

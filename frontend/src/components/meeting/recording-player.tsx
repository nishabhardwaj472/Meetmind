import { useEffect, useRef, useState } from 'react'
import {
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { formatClock } from '@/lib/format'
import type { Meeting } from '@/data/types'

const SPEEDS = [1, 1.25, 1.5, 2]

export function RecordingPlayer({ meeting }: { meeting: Meeting }) {
  const [videoFailed, setVideoFailed] = useState(false)
  const recording = meeting.recording
  const videoUrl = recording?.blobUrl
  const duration = Math.max(1, recording?.durationSec || meeting.durationSec || 1)

  useEffect(() => {
    setVideoFailed(false)
  }, [videoUrl])

  if (videoUrl && !videoFailed) {
    return (
      <div className="border-border/70 overflow-hidden rounded-2xl border bg-black">
        <video
          src={videoUrl}
          controls
          playsInline
          preload="metadata"
          className="aspect-video w-full bg-black"
          onError={() => setVideoFailed(true)}
        >
          <track kind="captions" />
        </video>
      </div>
    )
  }

  return <SimulatedPlayer meeting={meeting} duration={duration} />
}

function SimulatedPlayer({ meeting, duration }: { meeting: Meeting; duration: number }) {
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [speed, setSpeed] = useState(1)
  const [muted, setMuted] = useState(false)
  const surfaceRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      setCurrent((value) => Math.min(duration, value + 0.25 * speed))
    }, 250)
    return () => window.clearInterval(timer)
  }, [duration, playing, speed])

  useEffect(() => {
    if (playing && current >= duration) setPlaying(false)
  }, [current, duration, playing])

  function togglePlay() {
    if (!playing && current >= duration) setCurrent(0)
    setPlaying((value) => !value)
  }

  function seek(value: number) {
    setCurrent(Math.max(0, Math.min(duration, value)))
  }

  async function toggleFullscreen() {
    const element = surfaceRef.current
    if (!element) return
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await element.requestFullscreen()
    } catch {
      // Fullscreen can be blocked inside embedded previews; playback continues inline.
    }
  }

  const activeSegment = playing
    ? meeting.transcript.find((segment) => current >= segment.startSec && current <= segment.endSec)
    : undefined
  const progressPercent = (current / duration) * 100

  return (
    <div className="border-border/70 bg-card/60 overflow-hidden rounded-2xl border">
      <div
        ref={surfaceRef}
        className="relative isolate aspect-video w-full overflow-hidden bg-[#0b0914]"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(139,92,246,0.32),transparent_58%),radial-gradient(ellipse_at_bottom_left,rgba(99,102,241,0.22),transparent_55%)]"
        />
        <div aria-hidden="true" className="bg-grid-subtle absolute inset-0 opacity-70" />

        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary" className="bg-background/70 text-foreground backdrop-blur">
            Recording playback
          </Badge>
          <Badge
            variant="outline"
            className="border-primary/30 bg-primary/10 text-primary backdrop-blur"
          >
            Preview mode
          </Badge>
        </div>

        <div className="absolute top-3 right-3 hidden items-center gap-2 sm:flex">
          <span className="bg-background/70 text-muted-foreground rounded-md px-2 py-1 font-mono text-[11px] backdrop-blur">
            {meeting.recording?.format ?? 'WebM · 720p'} · {formatClock(duration)}
          </span>
        </div>

        <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 px-6 pb-12 text-center">
          <div className="flex flex-col gap-1.5">
            <span className="text-primary text-[11px] font-semibold tracking-[0.16em] uppercase">
              {meeting.type} · Automatically recorded
            </span>
            <h3 className="font-display max-w-2xl text-balance text-lg leading-snug font-semibold text-foreground sm:text-2xl">
              {meeting.title}
            </h3>
          </div>

          <div className="flex h-10 items-end gap-[3px]" aria-hidden="true">
            {Array.from({ length: 34 }).map((_, index) => {
              const base = 28 + Math.abs(Math.sin(index * 0.9)) * 62
              return (
                <span
                  key={index}
                  className={cn(
                    'w-[3px] rounded-full bg-gradient-to-t from-chart-2 to-chart-3',
                    playing && 'animate-wave',
                  )}
                  style={{
                    height: `${base}%`,
                    animationDelay: `${(index % 7) * 0.12}s`,
                    animationDuration: `${1.2 + (index % 5) * 0.18}s`,
                  }}
                />
              )
            })}
          </div>

        </div>

        {!playing && current === 0 && (
          <button
            type="button"
            onClick={togglePlay}
            aria-label="Play recording"
            className="bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:ring-ring/50 absolute top-1/2 left-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full shadow-[0_18px_45px_-18px_var(--primary)] transition-transform outline-none hover:scale-105 focus-visible:ring-3"
          >
            <Play className="ml-0.5 size-7" aria-hidden="true" />
          </button>
        )}

        {activeSegment && (
          <div className="absolute inset-x-3 bottom-3 mx-auto max-w-2xl rounded-xl bg-black/65 px-3.5 py-2 text-center backdrop-blur">
            <p className="text-[11px] font-semibold tracking-wide text-primary uppercase">
              {activeSegment.speaker}
            </p>
            <p className="line-clamp-2 text-xs leading-relaxed text-foreground/90 sm:text-sm">
              {activeSegment.text}
            </p>
          </div>
        )}
      </div>

      <div className="border-border/70 flex flex-col gap-2 border-t px-3 py-3 sm:px-4">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground w-11 shrink-0 font-mono text-xs tabular-nums">
            {formatClock(current)}
          </span>
          <div className="relative flex flex-1 items-center">
            <div
              aria-hidden="true"
              className="bg-muted pointer-events-none absolute right-0 left-0 h-1 rounded-full"
            >
              <div
                className="bg-primary h-full rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <label htmlFor="recording-seek" className="sr-only">
              Seek recording playback
            </label>
            <input
              id="recording-seek"
              type="range"
              min={0}
              max={duration}
              step={0.1}
              value={current}
              onChange={(event) => seek(Number(event.target.value))}
              className="accent-primary relative z-10 h-4 w-full cursor-pointer opacity-90"
              aria-valuetext={`${formatClock(current)} of ${formatClock(duration)}`}
            />
          </div>
          <span className="text-muted-foreground w-11 shrink-0 text-right font-mono text-xs tabular-nums">
            {formatClock(duration)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={togglePlay}
              aria-label={playing ? 'Pause recording' : 'Play recording'}
            >
              {playing ? <Pause /> : <Play />}
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => {
                setCurrent(0)
                setPlaying(false)
              }}
              aria-label="Restart recording"
            >
              <RotateCcw />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setMuted((value) => !value)}
              aria-label={muted ? 'Unmute playback' : 'Mute playback'}
              aria-pressed={muted}
            >
              {muted ? <VolumeX /> : <Volume2 />}
            </Button>
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSpeed((value) => SPEEDS[(SPEEDS.indexOf(value) + 1) % SPEEDS.length])}
              aria-label={`Playback speed ${speed}x. Change speed`}
              className="font-mono text-xs"
            >
              {speed}x
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => void toggleFullscreen()}
              aria-label="Toggle fullscreen"
            >
              <Maximize2 />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

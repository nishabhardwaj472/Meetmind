import { useEffect, useMemo, useRef, useState } from 'react'
import { MessageSquareText, Search, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { PersonAvatar } from '@/components/shared/basics'
import { cn } from '@/lib/utils'
import { formatTimestamp } from '@/lib/format'
import type { Meeting, TranscriptSegment } from '@/data/types'

const SPEAKER_DOTS = [
  'bg-chart-1',
  'bg-chart-2',
  'bg-chart-3',
  'bg-success',
  'bg-warning',
]

function findHighlightIndex(segments: TranscriptSegment[], highlightSec: number | null) {
  if (highlightSec === null || segments.length === 0) return -1
  const containingIndex = segments.findIndex(
    (segment) => highlightSec >= segment.startSec && highlightSec <= segment.endSec,
  )
  if (containingIndex !== -1) return containingIndex

  let bestIndex = 0
  let bestDistance = Number.POSITIVE_INFINITY
  segments.forEach((segment, index) => {
    const distance = Math.abs(segment.startSec - highlightSec)
    if (distance < bestDistance) {
      bestDistance = distance
      bestIndex = index
    }
  })
  return bestIndex
}

export function TranscriptPanel({
  meeting,
  highlightSec,
}: {
  meeting: Meeting
  highlightSec: number | null
}) {
  const [query, setQuery] = useState('')
  const highlightRef = useRef<HTMLDivElement | null>(null)

  const speakers = useMemo(
    () => Array.from(new Set(meeting.transcript.map((segment) => segment.speaker))),
    [meeting.transcript],
  )

  const highlightIndex = useMemo(
    () => findHighlightIndex(meeting.transcript, highlightSec),
    [meeting.transcript, highlightSec],
  )

  const cleanQuery = query.trim().toLowerCase()
  const visibleSegments = useMemo(
    () =>
      meeting.transcript
        .map((segment, index) => ({ segment, index }))
        .filter(
          ({ segment }) =>
            !cleanQuery ||
            segment.text.toLowerCase().includes(cleanQuery) ||
            segment.speaker.toLowerCase().includes(cleanQuery),
        ),
    [meeting.transcript, cleanQuery],
  )

  useEffect(() => {
    if (highlightIndex < 0 || cleanQuery) return
    const target = document.getElementById(`transcript-segment-${highlightIndex}`)
    if (!target) return
    const timer = window.setTimeout(() => {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 220)
    return () => window.clearTimeout(timer)
  }, [highlightIndex, cleanQuery])

  if (meeting.transcript.length === 0) {
    return (
      <Empty className="border border-dashed border-border py-14">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <MessageSquareText />
          </EmptyMedia>
          <EmptyTitle>No transcript available</EmptyTitle>
          <EmptyDescription>
            This meeting doesn&apos;t have a transcript yet. Check back after processing completes.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <div className="flex flex-col gap-4" ref={highlightRef}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="secondary">{meeting.transcript.length} lines</Badge>
          <span>{speakers.length} speakers</span>
          <span className="text-muted-foreground/40">·</span>
          <span>Full transcript</span>
        </div>
        <div className="w-full sm:w-72">
          <label htmlFor="transcript-search" className="sr-only">
            Search this transcript
          </label>
          <InputGroup className="h-9">
            <InputGroupAddon>
              <Search className="size-4" />
            </InputGroupAddon>
            <InputGroupInput
              id="transcript-search"
              placeholder="Search in this transcript…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {query && (
              <InputGroupAddon align="inline-end">
                <InputGroupButton size="icon-xs" onClick={() => setQuery('')} aria-label="Clear transcript search">
                  <X />
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>
        </div>
      </div>

      {visibleSegments.length === 0 ? (
        <Empty className="border border-dashed border-border py-10">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Search />
            </EmptyMedia>
            <EmptyTitle>No lines match “{query.trim()}”</EmptyTitle>
            <EmptyDescription>
              Try a different keyword, or clear the search to read the full transcript.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ol className="flex flex-col gap-1">
          {visibleSegments.map(({ segment, index }) => {
            const isHighlighted = index === highlightIndex
            const speakerIndex = Math.max(speakers.indexOf(segment.speaker), 0)
            return (
              <li
                key={segment.id}
                id={`transcript-segment-${index}`}
                className={cn(
                  'flex scroll-mt-28 items-start gap-3 rounded-xl px-3 py-3.5 transition-colors sm:gap-4',
                  isHighlighted
                    ? 'bg-primary/[0.09] ring-1 ring-primary/30'
                    : 'hover:bg-muted/40',
                )}
              >
                <span
                  className={cn(
                    'mt-0.5 hidden w-[52px] shrink-0 font-mono text-xs text-muted-foreground sm:block',
                    isHighlighted && 'font-medium text-primary',
                  )}
                >
                  {formatTimestamp(segment.startSec)}
                </span>
                <PersonAvatar name={segment.speaker} size="sm" className="mt-0.5" />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
                      <span
                        aria-hidden="true"
                        className={cn('size-1.5 rounded-full', SPEAKER_DOTS[speakerIndex % SPEAKER_DOTS.length])}
                      />
                      {segment.speaker}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground sm:hidden">
                      {formatTimestamp(segment.startSec)}
                    </span>
                    {isHighlighted && (
                      <span className="rounded-md bg-primary/15 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                        Referenced moment
                      </span>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed text-foreground/85">{segment.text}</p>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}

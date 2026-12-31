import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  CheckCircle2,
  Clock,
  ListChecks,
  MessageSquareText,
  Search,
  ScanSearch,
  Sparkles,
  X,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  Empty,
  EmptyContent,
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
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { ErrorState, PageHeader } from '@/components/shared/basics'
import { SEARCH_SUGGESTIONS } from '@/data/mock-data'
import type { SearchResult, SearchResultType } from '@/data/types'
import * as api from '@/services/meetmind-api'
import { useMeetMind } from '@/store/meetmind-store'
import { formatDate, formatTimestamp, splitHighlight } from '@/lib/format'
import { cn } from '@/lib/utils'

type TypeFilter = 'all' | SearchResultType

const TYPE_META: Record<
  SearchResultType,
  { label: string; icon: typeof Search; className: string }
> = {
  transcript: {
    label: 'Transcript',
    icon: MessageSquareText,
    className: 'border-primary/25 bg-primary/10 text-primary',
  },
  summary: {
    label: 'Summary',
    icon: Sparkles,
    className: 'border-chart-2/30 bg-chart-2/10 text-chart-2',
  },
  decision: {
    label: 'Decision',
    icon: CheckCircle2,
    className: 'border-success/25 bg-success/10 text-success',
  },
  action: {
    label: 'Action item',
    icon: ListChecks,
    className: 'border-warning/25 bg-warning/10 text-warning',
  },
}

const TYPE_FILTERS: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: 'Everything' },
  { value: 'transcript', label: 'Transcripts' },
  { value: 'summary', label: 'Summaries' },
  { value: 'decision', label: 'Decisions' },
  { value: 'action', label: 'Action items' },
]

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { meetings, tasks, isLoadingMeetings, isLoadingTasks } = useMeetMind()
  const initialQuery = searchParams.get('q') ?? ''

  const [input, setInput] = useState(initialQuery)
  const [submitted, setSubmitted] = useState(initialQuery.trim())
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [results, setResults] = useState<SearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [retryNonce, setRetryNonce] = useState(0)
  const requestRef = useRef(0)

  // Keep the URL shareable: ?q=<query>
  useEffect(() => {
    const next = new URLSearchParams(searchParams)
    if (submitted) next.set('q', submitted)
    else next.delete('q')
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitted])

  // Debounce typing into a submitted query
  useEffect(() => {
    const timer = window.setTimeout(() => setSubmitted(input.trim()), 320)
    return () => window.clearTimeout(timer)
  }, [input])

  useEffect(() => {
    const requestId = ++requestRef.current
    if (!submitted) {
      setResults([])
      setIsSearching(false)
      setError(null)
      return
    }

    setIsSearching(true)
    setError(null)
    api
      .searchMeetings(submitted, typeFilter)
      .then((nextResults) => {
        if (requestRef.current !== requestId) return
        setResults(nextResults)
      })
      .catch(() => {
        if (requestRef.current !== requestId) return
        setError('Search is unavailable right now. Please try again in a moment.')
      })
      .finally(() => {
        if (requestRef.current === requestId) setIsSearching(false)
      })
  }, [submitted, typeFilter, retryNonce])

  const indexStats = useMemo(() => {
    const completed = meetings.filter((meeting) => meeting.status === 'completed')
    return {
      transcripts: completed.filter((meeting) => meeting.transcript.length > 0).length,
      decisions: completed.reduce((sum, meeting) => sum + meeting.decisions.length, 0),
      actions: tasks.length,
    }
  }, [meetings, tasks])

  const typeCounts = useMemo(() => {
    const counts: Record<SearchResultType, number> = {
      transcript: 0,
      summary: 0,
      decision: 0,
      action: 0,
    }
    results.forEach((result) => {
      counts[result.type] += 1
    })
    return counts
  }, [results])

  function runSearch(value: string) {
    setInput(value)
    setSubmitted(value.trim())
  }

  function clearSearch() {
    setInput('')
    setSubmitted('')
    setTypeFilter('all')
    setError(null)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Memory"
        title="Search"
        description="Search everything your team has said — transcripts, summaries, decisions, and action items — with the exact meeting and timestamp for every hit."
      />

      <div className="flex flex-col gap-4 rounded-2xl border border-border/70 bg-card/50 p-4 sm:p-5">
        <div className="relative">
          <label htmlFor="global-search" className="sr-only">
            Search across all meetings
          </label>
          <InputGroup className="h-12 rounded-xl bg-background/70">
            <InputGroupAddon>
              <ScanSearch className="size-5 text-primary" />
            </InputGroupAddon>
            <InputGroupInput
              id="global-search"
              placeholder="Search for a decision, customer, feature, or deadline…"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              className="text-base"
              autoComplete="off"
            />
            {isSearching && (
              <InputGroupAddon align="inline-end">
                <span className="size-4 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
              </InputGroupAddon>
            )}
            {input && !isSearching && (
              <InputGroupAddon align="inline-end">
                <InputGroupButton size="icon-xs" onClick={clearSearch} aria-label="Clear search">
                  <X />
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <ToggleGroup
            value={[typeFilter]}
            onValueChange={(value) => {
              const next = value[0] as TypeFilter | undefined
              if (next) setTypeFilter(next)
            }}
            variant="outline"
            spacing={0}
            aria-label="Filter search results by type"
          >
            {TYPE_FILTERS.map((item) => (
              <ToggleGroupItem key={item.value} value={item.value} className="px-3 text-xs sm:text-sm">
                {item.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <span className="text-xs text-muted-foreground">
            {isLoadingMeetings || isLoadingTasks
              ? 'Building search index…'
              : `Indexed: ${indexStats.transcripts} transcripts · ${indexStats.decisions} decisions · ${indexStats.actions} action items`}
          </span>
        </div>
      </div>

      {!submitted ? (
        <Empty className="border border-dashed border-border bg-card/30 py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Search />
            </EmptyMedia>
            <EmptyTitle>Search your meeting memory</EmptyTitle>
            <EmptyDescription>
              Ask in plain language. MeetMind looks across transcripts, summaries, decisions, and
              action items, then shows you where each match came from.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <div className="flex flex-wrap justify-center gap-2">
              {SEARCH_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => runSearch(suggestion)}
                  className="rounded-full border border-border/80 bg-background/60 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </EmptyContent>
        </Empty>
      ) : isSearching && results.length === 0 ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex flex-col gap-2.5 rounded-xl bg-card p-5 ring-1 ring-foreground/10">
              <div className="animate-shimmer h-4 w-40 rounded-md" />
              <div className="animate-shimmer h-4 w-full rounded-md" />
              <div className="animate-shimmer h-4 w-3/4 rounded-md" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState description={error} onRetry={() => setRetryNonce((current) => current + 1)} />
      ) : results.length === 0 ? (
        <Empty className="border border-dashed border-border bg-card/30 py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Search />
            </EmptyMedia>
            <EmptyTitle>No matches for “{submitted}”</EmptyTitle>
            <EmptyDescription>
              Try a broader phrase, a customer or project name, or a single keyword. You can also
              ask the AI Assistant to interpret the question for you.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <div className="flex flex-wrap justify-center gap-2">
              {SEARCH_SUGGESTIONS.slice(0, 4).map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => runSearch(suggestion)}
                  className="rounded-full border border-border/80 bg-background/60 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  {suggestion}
                </button>
              ))}
            </div>
            <Link
              to={`/app/assistant?q=${encodeURIComponent(submitted)}`}
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Ask the AI Assistant instead
            </Link>
          </EmptyContent>
        </Empty>
      ) : (
        <section aria-label="Search results" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{results.length}</span>{' '}
              {results.length === 1 ? 'result' : 'results'} for{' '}
              <span className="font-medium text-foreground">“{submitted}”</span>
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {(['transcript', 'summary', 'decision', 'action'] as SearchResultType[])
                .filter((type) => typeCounts[type] > 0)
                .map((type) => (
                  <span key={type} className="rounded-md bg-muted px-2 py-0.5">
                    {TYPE_META[type].label}: {typeCounts[type]}
                  </span>
                ))}
            </div>
          </div>

          <ul className={cn('flex flex-col gap-3 transition-opacity', isSearching && 'opacity-60')}>
            {results.map((result) => (
              <SearchResultRow key={result.id} result={result} query={submitted} />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function SearchResultRow({ result, query }: { result: SearchResult; query: string }) {
  const meta = TYPE_META[result.type]
  const Icon = meta.icon
  const parts = splitHighlight(result.text, query)
  const href =
    result.timestampSec !== undefined && result.type !== 'action'
      ? `/app/meetings/${result.meetingId}?tab=transcript&t=${result.timestampSec}`
      : `/app/meetings/${result.meetingId}?tab=${result.type === 'action' ? 'actions' : 'overview'}`

  return (
    <li>
      <Link
        to={href}
        className="group block rounded-xl border border-border/70 bg-card/60 px-5 py-4 transition-all outline-none hover:border-primary/35 hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <Badge variant="outline" className={cn('shrink-0', meta.className)}>
              <Icon />
              {meta.label}
            </Badge>
            <span className="min-w-0 truncate text-sm font-medium text-foreground transition-colors group-hover:text-primary">
              {result.meetingTitle}
            </span>
            <span className="text-xs text-muted-foreground">
              {formatDate(result.meetingDate, { year: undefined })}
            </span>
            {result.timestampSec !== undefined && (
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-primary">
                <Clock className="size-3" />
                {formatTimestamp(result.timestampSec)}
              </span>
            )}
            {result.speaker && (
              <span className="text-xs text-muted-foreground">· {result.speaker}</span>
            )}
          </div>
          <p className="line-clamp-3 text-sm leading-relaxed text-foreground/85">
            {parts.map((part, index) =>
              part.match ? (
                <mark key={index} className="rounded bg-primary/20 px-0.5 font-medium text-foreground">
                  {part.text}
                </mark>
              ) : (
                <span key={index}>{part.text}</span>
              ),
            )}
          </p>
        </div>
      </Link>
    </li>
  )
}

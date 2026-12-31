import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowUpRight,
  CalendarClock,
  CalendarDays,
  Copy,
  Disc3,
  LayoutGrid,
  List,
  MapPin,
  MonitorSmartphone,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Users,
  Video,
  X,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { AvatarStack, ErrorState, PageHeader } from '@/components/shared/basics'
import { MeetingCard, MeetingCardSkeleton } from '@/components/shared/meeting-card'
import { CreateMeetingDialog } from '@/components/meeting/create-meeting-dialog'
import { MEETING_TYPES } from '@/data/mock-data'
import { useMeetMind } from '@/store/meetmind-store'
import {
  aiStatusOf,
  inviteLink,
  isOnlineMeeting,
  meetingJoinPath,
  meetingLocationLabel,
  recordingStatusOf,
} from '@/lib/meeting'
import { formatDate, formatTime } from '@/lib/format'

type DateFilter = 'any' | '7d' | '30d' | '90d'
type LocationFilter = 'all' | 'online' | 'venue'
type RecordingFilter = 'all' | 'available' | 'scheduled' | 'none'
type AiFilter = 'all' | 'ready' | 'processing' | 'not_started' | 'failed'
type ViewMode = 'grid' | 'list'
type SortMode = 'newest' | 'oldest' | 'longest' | 'shortest' | 'title'

interface Option {
  value: string
  label: string
}

const DATE_OPTIONS: Option[] = [
  { value: 'any', label: 'Any time' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
]

const LOCATION_OPTIONS: Option[] = [
  { value: 'all', label: 'Any location' },
  { value: 'online', label: 'Online' },
  { value: 'venue', label: 'In-person venue' },
]

const RECORDING_OPTIONS: Option[] = [
  { value: 'all', label: 'Any recording' },
  { value: 'available', label: 'Recording saved' },
  { value: 'scheduled', label: 'Auto-record on' },
  { value: 'none', label: 'Not recorded' },
]

const AI_OPTIONS: Option[] = [
  { value: 'all', label: 'Any AI status' },
  { value: 'ready', label: 'AI report ready' },
  { value: 'processing', label: 'AI processing' },
  { value: 'not_started', label: 'AI not started' },
  { value: 'failed', label: 'AI failed' },
]

const TYPE_OPTIONS: Option[] = [
  { value: 'all', label: 'All types' },
  ...MEETING_TYPES.map((type) => ({ value: type, label: type })),
]

const SORT_OPTIONS: Option[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'longest', label: 'Longest duration' },
  { value: 'shortest', label: 'Shortest duration' },
  { value: 'title', label: 'Title A–Z' },
]

const DATE_WINDOW_DAYS: Record<Exclude<DateFilter, 'any'>, number> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string
  value: string
  options: Option[]
  onChange: (value: string) => void
  className?: string
}) {
  return (
    <Select
      items={options}
      value={value}
      onValueChange={(next) => onChange((next as string | null) ?? options[0].value)}
    >
      <SelectTrigger className={className ?? 'min-w-[142px]'} aria-label={label}>
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

function SummaryTile({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon
  label: string
  value: string | number
}) {
  return (
    <Card className="flex-row items-center gap-3 px-4 py-3">
      <span className="bg-primary/12 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="flex min-w-0 flex-col">
        <span className="font-display text-lg leading-none font-semibold tabular-nums">{value}</span>
        <span className="text-muted-foreground mt-1 truncate text-xs">{label}</span>
      </div>
    </Card>
  )
}

export function MeetingsPage() {
  const { meetings, isLoadingMeetings, meetingsError, refreshMeetings, preferences } = useMeetMind()
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [dateFilter, setDateFilter] = useState<DateFilter>('any')
  const [locationFilter, setLocationFilter] = useState<LocationFilter>('all')
  const [recordingFilter, setRecordingFilter] = useState<RecordingFilter>('all')
  const [aiFilter, setAiFilter] = useState<AiFilter>('all')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [sort, setSort] = useState<SortMode>('newest')
  const [view, setView] = useState<ViewMode>(preferences.defaultView)
  const [createOpen, setCreateOpen] = useState(false)

  useEffect(() => {
    if (searchParams.get('new') === '1') setCreateOpen(true)
  }, [searchParams])

  function handleCreateOpenChange(open: boolean) {
    setCreateOpen(open)
    if (!open && searchParams.has('new')) {
      const next = new URLSearchParams(searchParams)
      next.delete('new')
      setSearchParams(next, { replace: true })
    }
  }

  const summary = useMemo(() => {
    const upcoming = meetings.filter((meeting) => meeting.status === 'scheduled')
    const recorded = meetings.filter((meeting) => recordingStatusOf(meeting) === 'available')
    const aiReady = meetings.filter((meeting) => aiStatusOf(meeting) === 'ready')
    return { upcoming: upcoming.length, recorded: recorded.length, aiReady: aiReady.length }
  }, [meetings])

  const nextUp = useMemo(() => {
    const scheduled = meetings
      .filter((meeting) => meeting.status === 'scheduled')
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    return scheduled[0] ?? null
  }, [meetings])

  const hasActiveFilters =
    query.trim().length > 0 ||
    dateFilter !== 'any' ||
    locationFilter !== 'all' ||
    recordingFilter !== 'all' ||
    aiFilter !== 'all' ||
    typeFilter !== 'all'

  const filteredMeetings = useMemo(() => {
    const now = Date.now()
    const cleanQuery = query.trim().toLowerCase()
    const filtered = meetings.filter((meeting) => {
      if (typeFilter !== 'all' && meeting.type !== typeFilter) return false
      if (locationFilter !== 'all') {
        const kind = meeting.location?.kind ?? 'online'
        if (kind !== locationFilter) return false
      }
      if (recordingFilter !== 'all' && recordingStatusOf(meeting) !== recordingFilter) return false
      if (aiFilter !== 'all') {
        const ai = aiStatusOf(meeting)
        if (aiFilter === 'processing') {
          if (ai !== 'processing' && ai !== 'queued') return false
        } else if (ai !== aiFilter) {
          return false
        }
      }
      if (dateFilter !== 'any') {
        const time = new Date(meeting.date).getTime()
        const windowMs = DATE_WINDOW_DAYS[dateFilter] * 86_400_000
        if (time > now) return false
        if (now - time > windowMs) return false
      }
      if (cleanQuery) {
        const haystack = [
          meeting.title,
          meeting.type,
          meeting.summary,
          meeting.roomCode ?? '',
          meetingLocationLabel(meeting),
          meeting.location?.address ?? '',
          ...meeting.tags,
          ...meeting.participants.map((person) => person.name),
        ]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(cleanQuery)) return false
      }
      return true
    })

    return [...filtered].sort((a, b) => {
      switch (sort) {
        case 'oldest':
          return new Date(a.date).getTime() - new Date(b.date).getTime()
        case 'longest':
          return b.durationSec - a.durationSec
        case 'shortest':
          return a.durationSec - b.durationSec
        case 'title':
          return a.title.localeCompare(b.title)
        default:
          return new Date(b.date).getTime() - new Date(a.date).getTime()
      }
    })
  }, [aiFilter, dateFilter, locationFilter, meetings, query, recordingFilter, sort, typeFilter])

  function clearFilters() {
    setQuery('')
    setDateFilter('any')
    setLocationFilter('all')
    setRecordingFilter('all')
    setAiFilter('all')
    setTypeFilter('all')
  }

  async function copyInvite(meeting: NonNullable<typeof nextUp>) {
    const link = inviteLink(meeting)
    try {
      await navigator.clipboard.writeText(link)
      toast.success('Invitation link copied', {
        description: 'Share it with participants so they can join the lobby.',
      })
    } catch {
      toast.error('Couldn’t access the clipboard', { description: `Copy this link manually: ${link}` })
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Library"
        title="Meeting history"
        description="Every meeting in your workspace — recordings, transcripts, AI reports, decisions, and action items, all in one searchable library."
        actions={
          <>
            <Button variant="outline" render={<Link to="/app/join" />}>
              <Video data-icon="inline-start" />
              Join meeting
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus data-icon="inline-start" />
              New meeting
            </Button>
          </>
        }
      />

      {isLoadingMeetings ? (
        <section aria-label="Library summary" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="animate-shimmer h-[62px] rounded-xl" />
          ))}
        </section>
      ) : (
        <section aria-label="Library summary" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <SummaryTile icon={CalendarDays} label="Meetings" value={meetings.length} />
          <SummaryTile icon={CalendarClock} label="Upcoming" value={summary.upcoming} />
          <SummaryTile icon={Disc3} label="Recordings" value={summary.recorded} />
          <SummaryTile icon={Sparkles} label="AI reports" value={summary.aiReady} />
        </section>
      )}

      {nextUp && (
        <Card className="from-primary/15 relative gap-4 overflow-hidden bg-gradient-to-br via-card to-card px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div
            aria-hidden="true"
            className="bg-primary/20 pointer-events-none absolute -top-24 -right-12 size-56 rounded-full blur-3xl"
          />
          <div className="relative flex min-w-0 flex-col gap-2">
            <span className="text-primary inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] uppercase">
              <CalendarClock className="size-3.5" aria-hidden="true" />
              Next up
            </span>
            <h2 className="font-display text-lg leading-snug font-semibold text-balance">
              <Link
                to={`/app/meetings/${nextUp.id}`}
                className="focus-visible:ring-ring/50 rounded-md outline-none hover:text-primary focus-visible:ring-3"
              >
                {nextUp.title}
              </Link>
            </h2>
            <p className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className="text-foreground/85 font-medium">
                {formatDate(nextUp.date, { year: undefined })} · {formatTime(nextUp.date)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                {isOnlineMeeting(nextUp) ? (
                  <MonitorSmartphone className="size-3.5" aria-hidden="true" />
                ) : (
                  <MapPin className="size-3.5" aria-hidden="true" />
                )}
                {meetingLocationLabel(nextUp)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-3.5" aria-hidden="true" />
                {nextUp.participants.length} participants
              </span>
            </p>
            <div className="flex items-center gap-2">
              <AvatarStack
                names={nextUp.participants.map((person) => person.name)}
                max={5}
                size="xs"
              />
              <span className="text-muted-foreground truncate text-xs">
                {nextUp.participants.map((person) => person.name).join(', ')}
              </span>
            </div>
          </div>
          <div className="relative flex shrink-0 flex-wrap items-center gap-2">
            {isOnlineMeeting(nextUp) ? (
              <Button render={<Link to={meetingJoinPath(nextUp)} />}>
                <Video data-icon="inline-start" />
                Join room
              </Button>
            ) : null}
            <Button variant="outline" onClick={() => void copyInvite(nextUp)}>
              <Copy data-icon="inline-start" />
              Copy invite
            </Button>
            <Button
              variant="ghost"
              size="icon"
              render={<Link to={`/app/meetings/${nextUp.id}`} />}
              aria-label={`Open details for ${nextUp.title}`}
            >
              <ArrowUpRight />
            </Button>
          </div>
        </Card>
      )}

      <div className="border-border/70 bg-card/50 flex flex-col gap-3 rounded-xl border p-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex-1">
            <label htmlFor="meetings-search" className="sr-only">
              Search meeting history
            </label>
            <InputGroup className="h-10">
              <InputGroupAddon>
                <Search className="size-4" />
              </InputGroupAddon>
              <InputGroupInput
                id="meetings-search"
                placeholder="Search by title, participant, location, tag, or summary…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              {query && (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton size="icon-xs" onClick={() => setQuery('')} aria-label="Clear search">
                    <X />
                  </InputGroupButton>
                </InputGroupAddon>
              )}
            </InputGroup>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <FilterSelect
              label="Sort meetings"
              value={sort}
              options={SORT_OPTIONS}
              onChange={(value) => setSort(value as SortMode)}
              className="min-w-[150px]"
            />
            <ToggleGroup
              value={[view]}
              onValueChange={(value) => {
                const next = value[0] as ViewMode | undefined
                if (next) setView(next)
              }}
              variant="outline"
              spacing={0}
              aria-label="Choose meeting view"
            >
              <ToggleGroupItem value="grid" aria-label="Grid view">
                <LayoutGrid />
              </ToggleGroupItem>
              <ToggleGroupItem value="list" aria-label="List view">
                <List />
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <FilterSelect
            label="Filter by date"
            value={dateFilter}
            options={DATE_OPTIONS}
            onChange={(value) => setDateFilter(value as DateFilter)}
          />
          <FilterSelect
            label="Filter by location"
            value={locationFilter}
            options={LOCATION_OPTIONS}
            onChange={(value) => setLocationFilter(value as LocationFilter)}
          />
          <FilterSelect
            label="Filter by recording status"
            value={recordingFilter}
            options={RECORDING_OPTIONS}
            onChange={(value) => setRecordingFilter(value as RecordingFilter)}
          />
          <FilterSelect
            label="Filter by AI status"
            value={aiFilter}
            options={AI_OPTIONS}
            onChange={(value) => setAiFilter(value as AiFilter)}
          />
          <FilterSelect
            label="Filter by meeting type"
            value={typeFilter}
            options={TYPE_OPTIONS}
            onChange={setTypeFilter}
          />
        </div>

        <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="size-3.5" aria-hidden="true" />
            {isLoadingMeetings
              ? 'Loading meetings…'
              : `Showing ${filteredMeetings.length} of ${meetings.length} meetings`}
          </span>
          {hasActiveFilters && (
            <Button variant="ghost" size="xs" onClick={clearFilters} className="text-muted-foreground">
              <X data-icon="inline-start" />
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {isLoadingMeetings ? (
        view === 'grid' ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <MeetingCardSkeleton key={index} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <MeetingCardSkeleton key={index} view="list" />
            ))}
          </div>
        )
      ) : meetingsError ? (
        <ErrorState description={meetingsError} onRetry={() => void refreshMeetings()} />
      ) : meetings.length === 0 ? (
        <Empty className="border-border bg-card/40 border border-dashed py-16">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Video />
            </EmptyMedia>
            <EmptyTitle>No meetings yet</EmptyTitle>
            <EmptyDescription>
              Create a meeting room and share the invitation link, or upload a recording — MeetMind
              records, transcribes, and builds the AI report for you.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => setCreateOpen(true)}>
                <Plus data-icon="inline-start" />
                New meeting
              </Button>
              <Button variant="outline" render={<Link to="/app/upload" />}>
                Upload recording
              </Button>
            </div>
          </EmptyContent>
        </Empty>
      ) : filteredMeetings.length === 0 ? (
        <Empty className="border-border bg-card/40 border border-dashed py-16">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Search />
            </EmptyMedia>
            <EmptyTitle>No meetings match these filters</EmptyTitle>
            <EmptyDescription>
              Try a different keyword, widen the date range, or reset the filters to see your whole
              meeting history.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
              <Button onClick={() => setCreateOpen(true)}>
                <Plus data-icon="inline-start" />
                New meeting
              </Button>
            </div>
          </EmptyContent>
        </Empty>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredMeetings.map((meeting) => (
            <MeetingCard key={meeting.id} meeting={meeting} view="grid" />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filteredMeetings.map((meeting) => (
            <MeetingCard key={meeting.id} meeting={meeting} view="list" />
          ))}
        </div>
      )}

      <CreateMeetingDialog open={createOpen} onOpenChange={handleCreateOpenChange} />
    </div>
  )
}

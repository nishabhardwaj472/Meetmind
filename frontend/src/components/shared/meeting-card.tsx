import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  CalendarClock,
  CalendarDays,
  ChevronRight,
  CircleCheck,
  CircleDashed,
  Clock,
  Copy,
  FileCheck2,
  FileX2,
  Loader2,
  MapPin,
  MonitorSmartphone,
  Sparkles,
  TriangleAlert,
  Video,
  VideoOff,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { AvatarStack, MeetingTypeBadge, StatusBadge } from '@/components/shared/basics'
import { formatDate, formatDuration, formatTime } from '@/lib/format'
import {
  aiStatusLabel,
  aiStatusOf,
  inviteLink,
  isOnlineMeeting,
  meetingDurationLabel,
  meetingJoinPath,
  meetingLocationLabel,
  recordingStatusLabel,
  recordingStatusOf,
  summaryAvailable,
} from '@/lib/meeting'
import { cn } from '@/lib/utils'
import type { Meeting } from '@/data/types'

type CardTone = 'success' | 'primary' | 'muted' | 'destructive' | 'warning'

const CARD_TONES: Record<CardTone, string> = {
  success: 'text-success',
  primary: 'text-primary',
  muted: 'text-muted-foreground',
  destructive: 'text-destructive',
  warning: 'text-warning',
}

function meetingPreview(meeting: Meeting) {
  if (meeting.status === 'scheduled') {
    return meeting.recording?.autoRecord
      ? 'Upcoming — automatic recording and an AI report are enabled for this meeting.'
      : 'Upcoming — automatic recording is off for this meeting.'
  }
  if (meeting.status === 'live') return 'This meeting is happening now.'
  if (meeting.status === 'processing') {
    return `${meeting.progress?.stage ?? 'Processing'} — ${meeting.progress?.percent ?? 0}% complete. The AI report appears when processing finishes.`
  }
  if (meeting.status === 'failed') {
    return meeting.errorMessage ?? 'Processing failed. Re-upload the recording to try again.'
  }
  return meeting.summary || 'No summary was generated for this meeting.'
}

async function copyInvite(meeting: Meeting) {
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

function StatusCell({
  label,
  value,
  hint,
  icon: Icon,
  tone,
  spinning,
  compact = false,
}: {
  label: string
  value: string
  hint: string
  icon: LucideIcon
  tone: CardTone
  spinning?: boolean
  compact?: boolean
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1" title={hint}>
      {!compact && (
        <span className="text-muted-foreground/80 text-[10px] font-semibold tracking-[0.1em] uppercase">
          {label}
        </span>
      )}
      <span
        className={cn(
          'inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap',
          CARD_TONES[tone],
        )}
      >
        <Icon
          className={cn('size-3.5 shrink-0', spinning && 'animate-spin')}
          aria-hidden="true"
        />
        <span className="sr-only">{label}: </span>
        {value}
      </span>
    </div>
  )
}

function MeetingStatusCells({
  meeting,
  compact = false,
}: {
  meeting: Meeting
  compact?: boolean
}) {
  const recording = recordingStatusOf(meeting)
  const ai = aiStatusOf(meeting)
  const summary = summaryAvailable(meeting)

  const recordingCell: { value: string; tone: CardTone; icon: LucideIcon; spinning?: boolean } =
    recording === 'available'
      ? { value: 'Saved', tone: 'success', icon: CircleCheck }
      : recording === 'scheduled'
        ? { value: 'Auto-record', tone: 'primary', icon: CalendarClock }
        : recording === 'recording'
          ? { value: 'Recording', tone: 'destructive', icon: Video }
          : recording === 'processing'
            ? { value: 'Saving', tone: 'primary', icon: Loader2, spinning: true }
            : recording === 'failed'
              ? { value: 'Failed', tone: 'destructive', icon: TriangleAlert }
              : { value: 'Not recorded', tone: 'muted', icon: VideoOff }

  const aiCell: { value: string; tone: CardTone; icon: LucideIcon; spinning?: boolean } =
    ai === 'ready'
      ? { value: 'Ready', tone: 'primary', icon: Sparkles }
      : ai === 'processing'
        ? { value: 'Processing', tone: 'primary', icon: Loader2, spinning: true }
        : ai === 'queued'
          ? { value: 'Queued', tone: 'primary', icon: Loader2 }
          : ai === 'failed'
            ? { value: 'Failed', tone: 'destructive', icon: TriangleAlert }
            : { value: 'Not started', tone: 'muted', icon: CircleDashed }

  return (
    <>
      <StatusCell
        label="Recording"
        value={recordingCell.value}
        hint={recordingStatusLabel(recording)}
        icon={recordingCell.icon}
        tone={recordingCell.tone}
        spinning={recordingCell.spinning}
        compact={compact}
      />
      <StatusCell
        label="AI processing"
        value={aiCell.value}
        hint={aiStatusLabel(ai)}
        icon={aiCell.icon}
        tone={aiCell.tone}
        spinning={aiCell.spinning}
        compact={compact}
      />
      <StatusCell
        label="Summary"
        value={summary ? 'Available' : 'Not available'}
        hint={summary ? 'Summary ready' : 'Summary availability'}
        icon={summary ? FileCheck2 : FileX2}
        tone={summary ? 'success' : 'muted'}
        compact={compact}
      />
    </>
  )
}

function LocationIcon({ meeting }: { meeting: Meeting }) {
  return isOnlineMeeting(meeting) ? (
    <MonitorSmartphone className="size-3.5" aria-hidden="true" />
  ) : (
    <MapPin className="size-3.5" aria-hidden="true" />
  )
}

export function MeetingCard({
  meeting,
  view = 'grid',
}: {
  meeting: Meeting
  view?: 'grid' | 'list'
}) {
  const participantNames = meeting.participants.map((person) => person.name)
  const canJoin = meeting.status === 'scheduled' && isOnlineMeeting(meeting)
  const preview = meetingPreview(meeting)

  if (view === 'list') {
    return (
      <Card className="group relative flex flex-col gap-4 px-4 py-4 transition-all duration-200 hover:bg-card/70 hover:ring-primary/30 lg:grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto] lg:items-center lg:gap-6">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <MeetingTypeBadge type={meeting.type} />
            <StatusBadge status={meeting.status} />
          </div>
          <h3 className="font-display text-[15px] leading-snug font-semibold text-balance text-foreground">
            <Link
              to={`/app/meetings/${meeting.id}`}
              className="rounded-md outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50 group-hover:text-primary"
            >
              {meeting.title}
            </Link>
          </h3>
          <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-3.5" aria-hidden="true" />
              {formatDate(meeting.date, { year: undefined })} · {formatTime(meeting.date)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5" aria-hidden="true" />
              {meetingDurationLabel(meeting)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <LocationIcon meeting={meeting} />
              {meetingLocationLabel(meeting)}
            </span>
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-2.5">
          <AvatarStack names={participantNames} max={3} size="sm" />
          <span className="text-muted-foreground line-clamp-2 text-xs leading-relaxed">
            {participantNames.join(', ')}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 lg:justify-end lg:gap-5">
          <div className="flex items-center gap-4 sm:gap-5">
            <MeetingStatusCells meeting={meeting} compact />
          </div>
          {canJoin && (
            <div className="relative z-10 flex items-center gap-1.5">
              <Button size="sm" render={<Link to={meetingJoinPath(meeting)} />}>
                <Video data-icon="inline-start" />
                Join
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                onClick={() => void copyInvite(meeting)}
                aria-label={`Copy invitation link for ${meeting.title}`}
              >
                <Copy />
              </Button>
            </div>
          )}
          <ChevronRight
            className="text-muted-foreground group-hover:text-primary hidden size-4 shrink-0 transition-transform group-hover:translate-x-0.5 lg:block"
            aria-hidden="true"
          />
        </div>
      </Card>
    )
  }

  return (
    <Card className="group relative flex h-full flex-col gap-4 px-5 py-5 transition-all duration-200 hover:-translate-y-0.5 hover:ring-primary/30 hover:shadow-[0_18px_40px_-28px_var(--primary)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <MeetingTypeBadge type={meeting.type} />
          <StatusBadge status={meeting.status} />
        </div>
        <span className="bg-muted text-muted-foreground group-hover:bg-primary/15 group-hover:text-primary flex size-7 items-center justify-center rounded-lg opacity-0 transition-all group-hover:opacity-100">
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </span>
      </div>

      <div className="flex flex-col gap-2.5">
        <h3 className="font-display text-base leading-snug font-semibold text-balance text-foreground transition-colors group-hover:text-primary">
          <Link
            to={`/app/meetings/${meeting.id}`}
            className="rounded-md outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
          >
            {meeting.title}
          </Link>
        </h3>
        <div className="text-muted-foreground flex flex-col gap-1.5 text-xs">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-3.5" aria-hidden="true" />
            {formatDate(meeting.date, { year: undefined })} · {formatTime(meeting.date)}
          </span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5" aria-hidden="true" />
              {meetingDurationLabel(meeting)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <LocationIcon meeting={meeting} />
              {meetingLocationLabel(meeting)}
            </span>
          </span>
        </div>
        <p className="text-muted-foreground line-clamp-2 text-sm leading-relaxed">{preview}</p>
      </div>

      {meeting.status === 'processing' && (
        <div className="flex flex-col gap-2">
          <Progress value={meeting.progress?.percent ?? 0} />
          <span className="text-primary inline-flex items-center gap-1.5 text-xs">
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            {meeting.progress?.stage ?? 'Processing'}…
          </span>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <span className="text-muted-foreground/80 text-[10px] font-semibold tracking-[0.1em] uppercase">
          Participants · {meeting.participants.length}
        </span>
        <div className="flex items-center gap-2">
          <AvatarStack names={participantNames} max={3} size="sm" />
          <span
            className="text-muted-foreground truncate text-xs"
            title={participantNames.join(', ')}
          >
            {participantNames.join(', ')}
          </span>
        </div>
      </div>

      {canJoin && (
        <div className="relative z-10 flex items-center gap-2">
          <Button size="sm" className="flex-1" render={<Link to={meetingJoinPath(meeting)} />}>
            <Video data-icon="inline-start" />
            Join meeting
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void copyInvite(meeting)}
            aria-label={`Copy invitation link for ${meeting.title}`}
          >
            <Copy data-icon="inline-start" />
            Invite
          </Button>
        </div>
      )}

      <div className="border-border/70 mt-auto grid grid-cols-3 gap-2 border-t pt-4">
        <MeetingStatusCells meeting={meeting} />
      </div>
    </Card>
  )
}

export function MeetingCardSkeleton({ view = 'grid' }: { view?: 'grid' | 'list' }) {
  if (view === 'list') {
    return (
      <div className="bg-card ring-foreground/10 flex items-center justify-between gap-4 rounded-xl px-4 py-4 ring-1">
        <div className="flex w-full flex-col gap-2">
          <div className="animate-shimmer h-4 w-24 rounded-md" />
          <div className="animate-shimmer h-4 w-1/2 rounded-md" />
          <div className="animate-shimmer h-3 w-3/4 rounded-md" />
        </div>
      </div>
    )
  }
  return (
    <div className="bg-card ring-foreground/10 flex flex-col gap-4 rounded-xl p-5 ring-1">
      <div className="animate-shimmer h-5 w-28 rounded-md" />
      <div className="animate-shimmer h-5 w-4/5 rounded-md" />
      <div className="animate-shimmer h-3.5 w-full rounded-md" />
      <div className="animate-shimmer h-3.5 w-2/3 rounded-md" />
      <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-4">
        <div className="animate-shimmer h-8 w-20 rounded-md" />
        <div className="animate-shimmer h-7 w-16 rounded-full" />
      </div>
    </div>
  )
}

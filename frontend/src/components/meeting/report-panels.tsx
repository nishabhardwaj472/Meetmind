import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleCheck,
  CircleDashed,
  CircleHelp,
  CircleX,
  Clock,
  Copy,
  Disc3,
  Download,
  FileText,
  Gauge,
  Gavel,
  Info,
  Link2,
  ListChecks,
  Loader2,
  MapPin,
  MessagesSquare,
  MonitorSmartphone,
  Quote,
  ShieldAlert,
  Sparkles,
  TriangleAlert,
  Users,
  Video,
  VideoOff,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Progress } from '@/components/ui/progress'
import { AiStatusBadge, RecordingStatusBadge, SummaryAvailabilityBadge } from '@/components/shared/meeting-badges'
import { PersonAvatar } from '@/components/shared/basics'
import { TaskRow } from '@/components/shared/task-row'
import { RecordingPlayer } from '@/components/meeting/recording-player'
import type { ReportTab } from '@/components/meeting/report-types'
import type {
  ActionItem,
  Decision,
  Meeting,
  RecordingConsent,
  RecordingConsentStatus,
} from '@/data/types'
import {
  formatBytes,
  formatDate,
  formatDateLong,
  formatDuration,
  formatTime,
  formatTimestamp,
  isOverdue,
} from '@/lib/format'
import {
  aiStatusOf,
  fileSafeName,
  inviteLink,
  isOnlineMeeting,
  meetingJoinPath,
  meetingLocationDetail,
  meetingLocationLabel,
  recordingStatusOf,
  summaryAvailable,
} from '@/lib/meeting'
import {
  downloadRecordingBlob,
  downloadRecordingUrl,
  recordDemoClip,
} from '@/lib/recording'
import { cn } from '@/lib/utils'

function DetailRow({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <dt className="text-muted-foreground w-[88px] shrink-0 text-xs leading-5">{label}</dt>
      <dd className="min-w-0 flex-1 text-sm leading-snug text-foreground/90">{children}</dd>
    </div>
  )
}

function InfoBlock({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: LucideIcon
  label: string
  value: string
  detail?: string
}) {
  return (
    <div className="border-border/70 bg-background/40 flex items-start gap-2.5 rounded-xl border px-3.5 py-3">
      <Icon className="text-primary mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-muted-foreground text-[10px] font-semibold tracking-[0.1em] uppercase">
          {label}
        </span>
        <span className="text-sm font-medium text-foreground">{value}</span>
        {detail && <span className="text-muted-foreground text-xs leading-relaxed">{detail}</span>}
      </div>
    </div>
  )
}

function ConsentState({ status }: { status: RecordingConsentStatus }) {
  if (status === 'granted') {
    return (
      <span className="text-success inline-flex items-center gap-1 text-xs font-medium">
        <CircleCheck className="size-3.5" aria-hidden="true" />
        Granted
      </span>
    )
  }
  if (status === 'declined') {
    return (
      <span className="text-destructive inline-flex items-center gap-1 text-xs font-medium">
        <CircleX className="size-3.5" aria-hidden="true" />
        Declined
      </span>
    )
  }
  if (status === 'pending') {
    return (
      <span className="text-warning inline-flex items-center gap-1 text-xs font-medium">
        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        Pending
      </span>
    )
  }
  return (
    <span className="text-muted-foreground inline-flex items-center gap-1 text-xs font-medium">
      <CircleDashed className="size-3.5" aria-hidden="true" />
      Not required
    </span>
  )
}

function ConsentList({ consent }: { consent: RecordingConsent[] }) {
  if (consent.length === 0) {
    return (
      <p className="text-muted-foreground text-xs leading-relaxed">
        Consent details will appear here once participants respond in the lobby.
      </p>
    )
  }
  return (
    <ul className="border-border/70 bg-background/40 flex flex-col divide-y divide-border/60 rounded-xl border">
      {consent.map((entry) => (
        <li key={`${entry.participantId}-${entry.name}`} className="flex items-center gap-3 px-3 py-2.5">
          <PersonAvatar name={entry.name} size="sm" />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-medium text-foreground">{entry.name}</span>
            <span className="text-muted-foreground text-[11px]">
              {entry.required ? 'Consent required' : 'Consent not required'}
              {entry.respondedAt ? ` · responded ${formatTime(entry.respondedAt)}` : ''}
            </span>
          </div>
          <ConsentState status={entry.status} />
        </li>
      ))}
    </ul>
  )
}

function DecisionList({
  decisions,
  onOpenTranscript,
}: {
  decisions: Decision[]
  onOpenTranscript: (timestampSec: number) => void
}) {
  return (
    <ol className="flex flex-col gap-2.5">
      {decisions.map((decision, index) => (
        <li
          key={decision.id}
          className="border-border/70 bg-background/40 flex items-start gap-3 rounded-xl border px-4 py-3.5"
        >
          <span className="bg-primary/12 text-primary mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-medium">
            {index + 1}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <p className="text-sm leading-relaxed text-foreground/90">{decision.text}</p>
            <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className="inline-flex items-center gap-1.5">
                <PersonAvatar name={decision.madeBy} size="xs" />
                {decision.madeBy}
              </span>
              <button
                type="button"
                onClick={() => onOpenTranscript(decision.timestampSec)}
                className="text-primary inline-flex items-center gap-1 font-mono text-[11px] underline-offset-4 hover:underline"
              >
                <Clock className="size-3" aria-hidden="true" />
                {formatTimestamp(decision.timestampSec)}
              </button>
            </div>
          </div>
        </li>
      ))}
    </ol>
  )
}

function ScheduledOverview({ meeting }: { meeting: Meeting }) {
  const date = new Date(meeting.date)
  const autoRecord = meeting.recording?.autoRecord ?? false
  const link = inviteLink(meeting)
  const participantNames = meeting.participants.map((person) => person.name)

  async function copyInvite() {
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
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <section className="border-primary/25 from-primary/12 flex flex-col gap-4 rounded-2xl border bg-gradient-to-br via-background/40 to-background/40 p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="bg-primary/12 text-primary ring-primary/25 flex size-16 shrink-0 flex-col items-center justify-center rounded-xl ring-1">
              <span className="font-display text-2xl leading-none font-semibold">
                {date.getDate()}
              </span>
              <span className="mt-0.5 text-[10px] font-semibold tracking-wide uppercase">
                {date.toLocaleDateString('en-US', { month: 'short' })}
              </span>
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <span className="text-primary text-[11px] font-semibold tracking-[0.14em] uppercase">
                Scheduled meeting
              </span>
              <h3 className="font-display text-lg leading-snug font-semibold text-balance">
                {meeting.title}
              </h3>
              <p className="text-muted-foreground text-sm">
                {formatDateLong(meeting.date)} · {formatTime(meeting.date)} · hosted by {meeting.host}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <InfoBlock
              icon={isOnlineMeeting(meeting) ? MonitorSmartphone : MapPin}
              label="Location"
              value={meetingLocationLabel(meeting)}
              detail={meetingLocationDetail(meeting)}
            />
            <InfoBlock
              icon={Users}
              label="Invited"
              value={`${meeting.participants.length} participants`}
              detail={participantNames.join(', ')}
            />
          </div>

          <div className="border-border/60 flex flex-col gap-2 border-t pt-4">
            <span className="text-muted-foreground text-[11px] font-semibold tracking-[0.12em] uppercase">
              Invitation link
            </span>
            <div className="flex items-center gap-2">
              <div className="border-input bg-input/20 flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border px-2.5">
                <Link2 className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
                <span className="truncate font-mono text-xs">{link}</span>
              </div>
              <Button variant="outline" size="lg" onClick={() => void copyInvite()}>
                <Copy data-icon="inline-start" />
                Copy
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isOnlineMeeting(meeting) ? (
              <Button render={<Link to={meetingJoinPath(meeting)} />}>
                <Video data-icon="inline-start" />
                Join meeting room
              </Button>
            ) : (
              <Badge variant="outline" className="border-border bg-muted/50 text-muted-foreground">
                <MapPin />
                In-person venue
              </Badge>
            )}
            <span className="text-muted-foreground max-w-sm text-xs leading-relaxed">
              The lobby opens now so participants can preview camera and microphone before the
              meeting starts.
            </span>
          </div>
        </section>

        <section className="border-border/70 bg-background/40 flex flex-col gap-4 rounded-2xl border p-5">
          <h3 className="text-sm font-semibold">Automatic recording</h3>
          {autoRecord ? (
            <>
              <div className="flex items-start gap-3">
                <span className="bg-destructive/12 text-destructive flex size-9 shrink-0 items-center justify-center rounded-lg">
                  <Disc3 className="size-5" aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-1">
                  <p className="text-sm font-medium text-foreground">Auto-record is on</p>
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    Recording starts only after every required participant consents. It stops and
                    saves automatically when the meeting ends.
                  </p>
                </div>
              </div>
              <ConsentList consent={meeting.recording?.consent ?? []} />
            </>
          ) : (
            <div className="border-border/70 bg-muted/30 text-muted-foreground flex items-start gap-2.5 rounded-xl border p-3.5 text-xs leading-relaxed">
              <VideoOff className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                Automatic recording is off for this meeting. No recording, transcript, or AI report
                will be created.
              </span>
            </div>
          )}
        </section>
      </div>

      <section className="border-border/70 bg-background/40 flex flex-col gap-3 rounded-2xl border p-5">
        <h3 className="text-sm font-semibold">After the meeting</h3>
        <p className="text-muted-foreground max-w-2xl text-sm leading-relaxed">
          When the room ends, this page becomes the full AI meeting report: recording playback,
          timestamped transcript, AI summary, decisions, action items, and participants.
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {[
            'Recording saved automatically',
            'Timestamped transcript',
            'AI summary & decisions',
            'Assigned action items',
          ].map((item, index) => (
            <div
              key={item}
              className="border-border/60 bg-background/50 flex items-center gap-2 rounded-lg border px-3 py-2.5 text-xs text-foreground/80"
            >
              <span className="text-primary font-mono text-[11px]">0{index + 1}</span>
              {item}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

export function OverviewPanel({
  meeting,
  tasks,
  onToggle,
  onOpenTranscript,
  onSelectTab,
}: {
  meeting: Meeting
  tasks: ActionItem[]
  onToggle: (id: string, completed: boolean) => Promise<void>
  onOpenTranscript: (timestampSec: number) => void
  onSelectTab: (tab: ReportTab) => void
}) {
  if (meeting.status === 'scheduled') return <ScheduledOverview meeting={meeting} />

  const insights = meeting.insights
  const hasReport = meeting.aiReport?.status === 'ready' || summaryAvailable(meeting)
  const risks = meeting.aiReport?.risks?.length ? meeting.aiReport.risks : (insights?.risks ?? [])
  const blockers = meeting.aiReport?.blockers ?? []
  const questions = meeting.aiReport?.openQuestions?.length
    ? meeting.aiReport.openQuestions
    : (insights?.openQuestions ?? [])

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <section className="border-border/70 bg-background/40 flex flex-col gap-4 rounded-2xl border p-5">
          {hasReport ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <span className="bg-primary/15 text-primary flex size-7 items-center justify-center rounded-lg">
                    <Sparkles className="size-3.5" aria-hidden="true" />
                  </span>
                  Executive summary
                </h3>
                <Badge variant="outline" className="border-primary/25 bg-primary/10 text-primary">
                  <Sparkles />
                  AI generated
                </Badge>
              </div>
              <p className="text-sm leading-relaxed text-pretty text-foreground/85">
                {meeting.summary}
              </p>
              {meeting.keyPoints.length > 0 && (
                <div className="border-border/70 flex flex-col gap-2.5 border-t pt-4">
                  <h4 className="text-muted-foreground text-[11px] font-semibold tracking-[0.12em] uppercase">
                    Key takeaways
                  </h4>
                  <ul className="flex flex-col gap-2.5">
                    {meeting.keyPoints.map((point) => (
                      <li
                        key={point}
                        className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground/85"
                      >
                        <CheckCircle2 className="text-primary mt-0.5 size-4 shrink-0" aria-hidden="true" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : (
            <>
              <h3 className="text-sm font-semibold text-foreground">Meeting brief</h3>
              <div className="border-warning/25 bg-warning/[0.05] flex items-start gap-3 rounded-xl border p-4 text-sm leading-relaxed text-foreground/85">
                <TriangleAlert className="text-warning mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <p>
                  {meeting.recording?.autoRecord === false
                    ? 'No AI summary was generated because automatic recording was turned off for this meeting.'
                    : 'No AI summary was generated for this meeting because a complete recording was not captured. Automatic recording starts only after every required participant consents.'}
                </p>
              </div>
            </>
          )}
        </section>

        <section className="border-border/70 bg-background/40 flex flex-col gap-3 rounded-2xl border p-5">
          <h3 className="text-sm font-semibold text-foreground">Meeting details</h3>
          <dl className="flex flex-col gap-3">
            <DetailRow icon={CalendarDays} label="Date & time">
              {formatDateLong(meeting.date)}
              <span className="text-muted-foreground block text-xs">{formatTime(meeting.date)}</span>
            </DetailRow>
            <DetailRow icon={Clock} label="Duration">
              {meeting.durationSec ? formatDuration(meeting.durationSec) : '—'}
            </DetailRow>
            <DetailRow
              icon={isOnlineMeeting(meeting) ? MonitorSmartphone : MapPin}
              label="Location"
            >
              {meetingLocationLabel(meeting)}
              <span className="text-muted-foreground block text-xs">
                {meetingLocationDetail(meeting)}
              </span>
            </DetailRow>
            <DetailRow icon={Users} label="Host">
              {meeting.host}
            </DetailRow>
            <DetailRow icon={Video} label="Recording">
              <RecordingStatusBadge status={recordingStatusOf(meeting)} />
            </DetailRow>
            <DetailRow icon={Sparkles} label="AI processing">
              <AiStatusBadge status={aiStatusOf(meeting)} />
            </DetailRow>
            <DetailRow icon={FileText} label="Summary">
              <SummaryAvailabilityBadge available={summaryAvailable(meeting)} />
            </DetailRow>
          </dl>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="border-border/70 bg-background/40 flex flex-col gap-3 rounded-2xl border p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Gavel className="text-primary size-4" aria-hidden="true" />
              Decisions made
              <Badge variant="secondary">{meeting.decisions.length}</Badge>
            </h3>
            {meeting.decisions.length > 0 && (
              <Button variant="ghost" size="xs" onClick={() => onSelectTab('decisions')}>
                View all
                <ChevronRight data-icon="inline-end" />
              </Button>
            )}
          </div>
          {meeting.decisions.length === 0 ? (
            <p className="text-muted-foreground text-sm leading-relaxed">
              No decisions were captured for this meeting.
            </p>
          ) : (
            <DecisionList decisions={meeting.decisions.slice(0, 3)} onOpenTranscript={onOpenTranscript} />
          )}
        </section>

        <section className="border-border/70 bg-background/40 flex flex-col gap-3 rounded-2xl border p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <ListChecks className="text-primary size-4" aria-hidden="true" />
              Action items
              <Badge variant="secondary">{tasks.length}</Badge>
            </h3>
            {tasks.length > 0 && (
              <Button variant="ghost" size="xs" onClick={() => onSelectTab('actions')}>
                View all
                <ChevronRight data-icon="inline-end" />
              </Button>
            )}
          </div>
          {tasks.length === 0 ? (
            <p className="text-muted-foreground text-sm leading-relaxed">
              No action items were extracted from this meeting.
            </p>
          ) : (
            <ul className="-mx-2 flex flex-col divide-y divide-border/60">
              {tasks.slice(0, 3).map((task) => (
                <TaskRow key={task.id} task={task} onToggle={onToggle} showMeetingLink={false} compact />
              ))}
            </ul>
          )}
        </section>
      </div>

      {(insights || meeting.aiReport) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {insights?.highlight && (
            <section className="border-primary/25 from-primary/10 flex flex-col gap-3 rounded-2xl border bg-gradient-to-br to-transparent p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Quote className="text-primary size-4" aria-hidden="true" />
                Moment worth remembering
              </h3>
              <blockquote className="text-sm leading-relaxed text-foreground/90">
                {insights.highlight}
              </blockquote>
              {meeting.insights?.talkTime && (
                <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                  {insights.talkTime.slice(0, 3).map((speaker) => (
                    <span key={speaker.name}>
                      {speaker.name}{' '}
                      <span className="font-mono text-foreground/70">{speaker.percent}%</span>
                    </span>
                  ))}
                </div>
              )}
            </section>
          )}

          <section className="border-border/70 bg-background/40 flex flex-col gap-3 rounded-2xl border p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <CircleHelp className="text-primary size-4" aria-hidden="true" />
                Open questions, risks &amp; blockers
              </h3>
              <Button variant="ghost" size="xs" onClick={() => onSelectTab('ai')}>
                Open AI summary
                <ArrowRight data-icon="inline-end" />
              </Button>
            </div>
            <div className="flex flex-col gap-2.5 text-sm leading-relaxed text-foreground/85">
              {questions.slice(0, 2).map((question) => (
                <p key={question} className="flex items-start gap-2">
                  <span className="bg-primary mt-2 size-1.5 shrink-0 rounded-full" aria-hidden="true" />
                  {question}
                </p>
              ))}
              {risks.slice(0, 1).map((risk) => (
                <p key={risk} className="flex items-start gap-2">
                  <TriangleAlert className="text-warning mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  {risk}
                </p>
              ))}
              {blockers.slice(0, 1).map((blocker) => (
                <p key={blocker} className="flex items-start gap-2">
                  <ShieldAlert className="text-destructive mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  {blocker}
                </p>
              ))}
              {questions.length === 0 && risks.length === 0 && blockers.length === 0 && (
                <p className="text-muted-foreground">
                  No open questions, risks, or blockers were flagged for this meeting.
                </p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

export function RecordingPanel({ meeting }: { meeting: Meeting }) {
  const [downloading, setDownloading] = useState(false)
  const recording = meeting.recording
  const status = recordingStatusOf(meeting)
  const autoRecord = recording?.autoRecord ?? false
  const consent = recording?.consent ?? []
  const required = consent.filter((entry) => entry.required)
  const granted = required.filter((entry) => entry.status === 'granted').length

  async function handleDownload() {
    if (!recording) return
    setDownloading(true)
    const filename = `${fileSafeName(meeting.title)}-recording.webm`
    try {
      if (recording.blobUrl) {
        downloadRecordingUrl(recording.blobUrl, filename)
        toast.success('Recording download started', { description: filename })
      } else {
        const clip = await recordDemoClip({
          title: meeting.title,
          subtitle: `${formatDate(meeting.date, { year: undefined })} · ${formatDuration(meeting.durationSec)} · MeetMind recording`,
        })
        if (clip) {
          downloadRecordingBlob(clip.blob, filename)
          toast.success('Recording clip downloaded', {
            description: 'A short branded WebM clip for this seeded recording.',
          })
        } else {
          toast.error('Download isn’t supported in this browser', {
            description: 'Recording capture requires MediaRecorder support.',
          })
        }
      }
    } finally {
      setDownloading(false)
    }
  }

  if (meeting.status === 'scheduled') {
    return (
      <div className="flex flex-col gap-5">
        {autoRecord ? (
          <>
            <section className="border-primary/25 bg-primary/[0.05] flex flex-col gap-4 rounded-2xl border p-5">
              <div className="flex items-start gap-3">
                <span className="bg-destructive/12 text-destructive flex size-10 shrink-0 items-center justify-center rounded-xl">
                  <Disc3 className="size-5" aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-1">
                  <h3 className="font-display text-base font-semibold text-foreground">
                    Automatic recording is scheduled
                  </h3>
                  <p className="text-muted-foreground max-w-2xl text-sm leading-relaxed">
                    This meeting is set to record automatically. Recording only begins once every
                    required participant consents in the lobby, and the recording saves itself when
                    the call ends.
                  </p>
                </div>
              </div>
              <ul className="text-foreground/80 grid gap-2 text-xs leading-relaxed sm:grid-cols-3">
                <li className="border-border/70 bg-background/40 flex items-start gap-2 rounded-lg border px-3 py-2.5">
                  <CircleCheck className="text-primary mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  Required participants consent before recording starts.
                </li>
                <li className="border-border/70 bg-background/40 flex items-start gap-2 rounded-lg border px-3 py-2.5">
                  <CircleCheck className="text-primary mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  A recording indicator is visible during the whole session.
                </li>
                <li className="border-border/70 bg-background/40 flex items-start gap-2 rounded-lg border px-3 py-2.5">
                  <CircleCheck className="text-primary mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  The saved recording is processed into the AI report automatically.
                </li>
              </ul>
            </section>
            <section className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-foreground">Consent required from</h3>
              <ConsentList consent={consent} />
            </section>
          </>
        ) : (
          <Empty className="border-border bg-background/30 border border-dashed py-14">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <VideoOff />
              </EmptyMedia>
              <EmptyTitle>Recording is off for this meeting</EmptyTitle>
              <EmptyDescription>
                Automatic recording was disabled when this meeting was created. No recording will be
                captured when the room starts.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>
    )
  }

  if (status !== 'available' || !recording) {
    return (
      <div className="flex flex-col gap-5">
        <Empty className="border-border bg-background/30 border border-dashed py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <VideoOff />
            </EmptyMedia>
            <EmptyTitle>
              {recording?.autoRecord === false
                ? 'Recording was off for this meeting'
                : 'No recording for this meeting'}
            </EmptyTitle>
            <EmptyDescription>
              {recording?.autoRecord === false
                ? 'Automatic recording was disabled when this meeting was created. No recording, transcript, or AI report was captured.'
                : 'Automatic recording never started because not every required participant consented before the meeting ended. There is no playback to show.'}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
        {consent.length > 0 && (
          <section className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-foreground">Recording consent log</h3>
            <ConsentList consent={consent} />
          </section>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h3 className="text-sm font-semibold text-foreground">Automatic recording</h3>
          <p className="text-muted-foreground max-w-2xl text-xs leading-relaxed">
            Captured automatically after {granted} of {required.length || consent.length} required
            participants consented, then saved to the meeting library when the call ended.
          </p>
        </div>
        <Button variant="outline" onClick={() => void handleDownload()} disabled={downloading}>
          {downloading ? <Loader2 className="animate-spin" /> : <Download data-icon="inline-start" />}
          {downloading ? 'Preparing clip…' : 'Download recording'}
        </Button>
      </div>

      <RecordingPlayer meeting={meeting} />

      {!recording.blobUrl && (
        <p className="text-muted-foreground flex items-start gap-2 text-xs leading-relaxed">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          Preview playback is used for seeded demo recordings, or once a live recording&apos;s
          original session capture is no longer available. “Download recording” saves a playable
          WebM clip you can open locally.
        </p>
      )}

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="border-border/70 bg-background/40 flex flex-col gap-1 rounded-xl border p-4">
          <dt className="text-muted-foreground inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.1em] uppercase">
            <Clock className="size-3.5" aria-hidden="true" /> Duration
          </dt>
          <dd className="font-display text-base font-semibold">
            {formatDuration(recording.durationSec || meeting.durationSec)}
          </dd>
        </div>
        <div className="border-border/70 bg-background/40 flex flex-col gap-1 rounded-xl border p-4">
          <dt className="text-muted-foreground inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.1em] uppercase">
            <FileText className="size-3.5" aria-hidden="true" /> File size
          </dt>
          <dd className="font-display text-base font-semibold">
            {recording.sizeBytes ? formatBytes(recording.sizeBytes) : '—'}
          </dd>
        </div>
        <div className="border-border/70 bg-background/40 flex flex-col gap-1 rounded-xl border p-4">
          <dt className="text-muted-foreground inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.1em] uppercase">
            <Disc3 className="size-3.5" aria-hidden="true" /> Format
          </dt>
          <dd className="font-display text-base font-semibold">{recording.format ?? 'WebM · 720p'}</dd>
        </div>
        <div className="border-border/70 bg-background/40 flex flex-col gap-1 rounded-xl border p-4">
          <dt className="text-muted-foreground inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.1em] uppercase">
            <CalendarDays className="size-3.5" aria-hidden="true" /> Saved
          </dt>
          <dd className="font-display text-base font-semibold">
            {recording.savedAt
              ? `${formatDate(recording.savedAt, { year: undefined })} · ${formatTime(recording.savedAt)}`
              : '—'}
          </dd>
        </div>
      </dl>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-foreground">Recording consent</h3>
          <span className="text-muted-foreground text-xs tabular-nums">
            {granted}/{required.length} granted
          </span>
        </div>
        <ConsentList consent={consent} />
      </section>
    </div>
  )
}

const PRIORITY_TONE: Record<ActionItem['priority'], string> = {
  high: 'border-destructive/30 bg-destructive/10 text-destructive',
  medium: 'border-warning/25 bg-warning/10 text-warning',
  low: 'border-border bg-muted/50 text-muted-foreground',
}

export function AiSummaryPanel({
  meeting,
  tasks,
  onOpenTranscript,
  onSelectTab,
}: {
  meeting: Meeting
  tasks: ActionItem[]
  onOpenTranscript: (timestampSec: number) => void
  onSelectTab: (tab: ReportTab) => void
}) {
  const report = meeting.aiReport
  const insights = meeting.insights
  const ready = report?.status === 'ready' && Boolean(report.executiveSummary || meeting.summary)

  if (!ready || !report) {
    const notStarted = report?.status === 'not_started' || meeting.status === 'scheduled'
    return (
      <Empty className="border-border bg-background/30 border border-dashed py-14">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Sparkles />
          </EmptyMedia>
          <EmptyTitle>{notStarted ? 'AI summary not generated yet' : 'AI summary unavailable'}</EmptyTitle>
          <EmptyDescription>
            {notStarted
              ? 'The AI summary is generated automatically after the meeting ends and a complete recording is saved.'
              : 'MeetMind could not generate an AI summary for this meeting. Check the recording tab for details.'}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  const summaryText = report.executiveSummary || meeting.summary
  const topics = report.discussionTopics.length
    ? report.discussionTopics
    : (insights?.topics ?? []).map((topic) => ({
        label: topic.label,
        summary: 'This topic was discussed during the meeting.',
        share: topic.percent,
      }))
  const risks = report.risks.length ? report.risks : (insights?.risks ?? [])
  const blockers = report.blockers
  const questions = report.openQuestions.length
    ? report.openQuestions
    : (insights?.openQuestions ?? [])

  return (
    <div className="flex flex-col gap-6">
      <section className="border-primary/25 from-primary/12 overflow-hidden rounded-2xl border bg-gradient-to-br via-background/40 to-background/40 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="bg-primary/15 text-primary ring-primary/25 flex size-10 shrink-0 items-center justify-center rounded-xl ring-1">
              <Sparkles className="size-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-1">
              <h3 className="font-display text-base font-semibold text-foreground">
                AI Meeting Summary
              </h3>
              <p className="text-muted-foreground text-xs">
                {report.model ?? 'MeetMind AI · v2 (mock)'}
                {report.generatedAt
                  ? ` · Generated ${formatDate(report.generatedAt, { year: undefined })} at ${formatTime(report.generatedAt)}`
                  : ''}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {typeof report.confidence === 'number' && (
              <Badge variant="outline" className="border-primary/25 bg-primary/10 text-primary">
                <Gauge />
                {report.confidence}% confidence
              </Badge>
            )}
            <Badge variant="secondary">Grounded in {meeting.transcript.length} transcript lines</Badge>
          </div>
        </div>
        <div className="border-border/60 mt-4 flex flex-col gap-2 border-t pt-4">
          <h4 className="text-muted-foreground text-[11px] font-semibold tracking-[0.12em] uppercase">
            Executive summary
          </h4>
          <p className="text-sm leading-relaxed text-pretty text-foreground/90">{summaryText}</p>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <MessagesSquare className="text-primary size-4" aria-hidden="true" />
          Main discussion topics
        </h3>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {topics.map((topic) => (
            <div
              key={topic.label}
              className="border-border/70 bg-background/40 flex flex-col gap-2 rounded-xl border p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-medium text-foreground">{topic.label}</h4>
                <span className="text-muted-foreground font-mono text-xs tabular-nums">
                  {topic.share}%
                </span>
              </div>
              <Progress value={topic.share} className="gap-0 [&_[data-slot=progress-track]]:h-1.5" />
              <p className="text-muted-foreground text-xs leading-relaxed">{topic.summary}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Gavel className="text-primary size-4" aria-hidden="true" />
              Important decisions
            </h3>
            {meeting.decisions.length > 0 && (
              <Button variant="ghost" size="xs" onClick={() => onSelectTab('decisions')}>
                Decisions tab
                <ChevronRight data-icon="inline-end" />
              </Button>
            )}
          </div>
          {meeting.decisions.length === 0 ? (
            <p className="text-muted-foreground text-sm leading-relaxed">
              No decisions were captured from this meeting.
            </p>
          ) : (
            <DecisionList decisions={meeting.decisions} onOpenTranscript={onOpenTranscript} />
          )}
        </section>

        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <ListChecks className="text-primary size-4" aria-hidden="true" />
              Assigned tasks &amp; deadlines
            </h3>
            <Button variant="ghost" size="xs" onClick={() => onSelectTab('actions')}>
              Action items
              <ChevronRight data-icon="inline-end" />
            </Button>
          </div>
          {tasks.length === 0 ? (
            <p className="text-muted-foreground text-sm leading-relaxed">
              No tasks were assigned during this meeting.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {tasks.map((task) => {
                const overdue = !task.completed && isOverdue(task.dueDate)
                return (
                  <li
                    key={task.id}
                    className="border-border/70 bg-background/40 flex items-start gap-3 rounded-xl border px-3.5 py-3"
                  >
                    <PersonAvatar name={task.assignee} size="sm" className="mt-0.5" />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <span
                        className={cn(
                          'text-sm leading-snug',
                          task.completed ? 'text-muted-foreground line-through' : 'text-foreground/90',
                        )}
                      >
                        {task.title}
                      </span>
                      <span className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        <span>{task.assignee}</span>
                        <span
                          className={cn(
                            'inline-flex items-center gap-1',
                            overdue && 'text-destructive font-medium',
                          )}
                        >
                          <CalendarClock className="size-3" aria-hidden="true" />
                          {task.completed
                            ? `Completed · due ${formatDate(`${task.dueDate}T12:00:00`, { year: undefined })}`
                            : `Due ${formatDate(`${task.dueDate}T12:00:00`, { year: undefined })}${overdue ? ' · overdue' : ''}`}
                        </span>
                      </span>
                    </div>
                    <Badge
                      variant="outline"
                      className={cn('capitalize', PRIORITY_TONE[task.priority])}
                    >
                      {task.priority}
                    </Badge>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="border-border/70 bg-background/40 flex flex-col gap-3 rounded-2xl border p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <CircleHelp className="text-primary size-4" aria-hidden="true" />
            Unresolved questions
          </h3>
          {questions.length === 0 ? (
            <p className="text-muted-foreground text-sm leading-relaxed">
              No open questions were left unresolved.
            </p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {questions.map((question) => (
                <li
                  key={question}
                  className="flex items-start gap-2 text-sm leading-relaxed text-foreground/85"
                >
                  <span className="bg-primary mt-2 size-1.5 shrink-0 rounded-full" aria-hidden="true" />
                  {question}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="border-warning/25 bg-warning/[0.05] flex flex-col gap-4 rounded-2xl border p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <TriangleAlert className="text-warning size-4" aria-hidden="true" />
            Potential risks &amp; blockers
          </h3>
          <div className="flex flex-col gap-2.5">
            <h4 className="text-warning text-[11px] font-semibold tracking-[0.12em] uppercase">
              Risks
            </h4>
            {risks.length === 0 ? (
              <p className="text-muted-foreground text-sm">No risks were flagged.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {risks.map((risk) => (
                  <li
                    key={risk}
                    className="flex items-start gap-2 text-sm leading-relaxed text-foreground/85"
                  >
                    <span className="bg-warning mt-2 size-1.5 shrink-0 rounded-full" aria-hidden="true" />
                    {risk}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="border-warning/20 flex flex-col gap-2.5 border-t pt-3">
            <h4 className="text-destructive text-[11px] font-semibold tracking-[0.12em] uppercase">
              Blockers
            </h4>
            {blockers.length === 0 ? (
              <p className="text-muted-foreground text-sm">No blockers detected.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {blockers.map((blocker) => (
                  <li
                    key={blocker}
                    className="flex items-start gap-2 text-sm leading-relaxed text-foreground/85"
                  >
                    <ShieldAlert className="text-destructive mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    {blocker}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

export function DecisionsPanel({
  meeting,
  onOpenTranscript,
}: {
  meeting: Meeting
  onOpenTranscript: (timestampSec: number) => void
}) {
  if (meeting.decisions.length === 0) {
    return (
      <Empty className="border-border bg-background/30 border border-dashed py-14">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Gavel />
          </EmptyMedia>
          <EmptyTitle>No decisions captured</EmptyTitle>
          <EmptyDescription>
            {meeting.status === 'scheduled'
              ? 'Decisions will be extracted automatically once this meeting has happened.'
              : 'MeetMind did not find any firm decisions in this meeting’s transcript.'}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
        <Badge variant="secondary">{meeting.decisions.length} decisions</Badge>
        <span>Each decision links back to the exact moment in the transcript.</span>
      </div>
      <DecisionList decisions={meeting.decisions} onOpenTranscript={onOpenTranscript} />
    </div>
  )
}

export function ParticipantsPanel({ meeting }: { meeting: Meeting }) {
  const participants = meeting.participants.some((person) => person.name === meeting.host)
    ? meeting.participants
    : [{ id: 'p-host', name: meeting.host, role: 'Host' }, ...meeting.participants]
  const consentByName = new Map((meeting.recording?.consent ?? []).map((entry) => [entry.name, entry]))
  const talkByName = new Map((meeting.insights?.talkTime ?? []).map((entry) => [entry.name, entry.percent]))

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-muted-foreground text-xs">
          {participants.length} participants · hosted by {meeting.host}
        </span>
        {meeting.status === 'scheduled' && <Badge variant="outline">Invited</Badge>}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {participants.map((person) => {
          const consent = consentByName.get(person.name)
          const talk = talkByName.get(person.name)
          return (
            <div
              key={person.id}
              className="border-border/70 bg-background/40 flex flex-col gap-4 rounded-xl border p-4"
            >
              <div className="flex items-start gap-3">
                <PersonAvatar name={person.name} size="lg" />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-medium text-foreground">{person.name}</span>
                    {person.name === meeting.host && (
                      <span className="bg-warning/15 text-warning rounded px-1.5 py-0.5 text-[10px] font-semibold">
                        Host
                      </span>
                    )}
                  </span>
                  <span className="text-muted-foreground truncate text-xs">{person.role}</span>
                  {person.email && (
                    <span className="text-muted-foreground/80 truncate text-[11px]">{person.email}</span>
                  )}
                </div>
              </div>
              <div className="border-border/60 flex flex-col gap-2 border-t pt-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Attendance</span>
                  <span className="font-medium text-foreground/85">
                    {meeting.status === 'scheduled' ? 'Invited' : 'Joined'}
                  </span>
                </div>
                {consent && meeting.recording?.autoRecord && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Recording consent</span>
                    <ConsentState status={consent.status} />
                  </div>
                )}
                {typeof talk === 'number' && (
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">Talk time</span>
                      <span className="text-muted-foreground font-mono tabular-nums">{talk}%</span>
                    </div>
                    <Progress value={talk} className="gap-0 [&_[data-slot=progress-track]]:h-1.5" />
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

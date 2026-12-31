import { useEffect, useMemo } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  CircleAlert,
  Clock,
  Copy,
  Disc3,
  Gavel,
  Info,
  ListChecks,
  MapPin,
  MessageSquareText,
  MonitorSmartphone,
  RotateCw,
  Sparkles,
  TriangleAlert,
  Upload,
  Users,
  Video,
} from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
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
import { Progress } from '@/components/ui/progress'
import { Spinner } from '@/components/ui/spinner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ErrorState, MeetingTypeBadge, StatusBadge } from '@/components/shared/basics'
import { TranscriptPanel } from '@/components/meeting/transcript-panel'
import { ActionsPanel } from '@/components/meeting/meeting-panels'
import {
  AiSummaryPanel,
  DecisionsPanel,
  OverviewPanel,
  ParticipantsPanel,
  RecordingPanel,
} from '@/components/meeting/report-panels'
import { isReportTab, type ReportTab } from '@/components/meeting/report-types'
import { useMeetMind } from '@/store/meetmind-store'
import { formatDateLong, formatDuration, formatTime } from '@/lib/format'
import {
  inviteLink,
  isOnlineMeeting,
  meetingJoinPath,
  meetingLocationLabel,
  summaryAvailable,
} from '@/lib/meeting'

const TABS: { value: ReportTab; label: string; icon: typeof Info }[] = [
  { value: 'overview', label: 'Overview', icon: Info },
  { value: 'recording', label: 'Recording', icon: Disc3 },
  { value: 'transcript', label: 'Transcript', icon: MessageSquareText },
  { value: 'ai', label: 'AI Summary', icon: Sparkles },
  { value: 'decisions', label: 'Decisions', icon: Gavel },
  { value: 'actions', label: 'Action Items', icon: ListChecks },
  { value: 'participants', label: 'Participants', icon: Users },
]

export function MeetingDetailPage() {
  const { meetingId } = useParams<{ meetingId: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    meetings,
    tasks,
    isLoadingMeetings,
    meetingsError,
    refreshMeetings,
    refreshMeeting,
    isLoadingTasks,
    tasksError,
    refreshTasks,
    toggleTask,
  } = useMeetMind()

  const meeting = meetings.find((item) => item.id === meetingId)
  const isProcessing = meeting?.status === 'processing'

  useEffect(() => {
    if (!isProcessing || !meetingId) return
    let cancelled = false
    void refreshMeeting(meetingId)
    const timer = window.setInterval(() => {
      if (!cancelled) void refreshMeeting(meetingId)
    }, 2200)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [isProcessing, meetingId, refreshMeeting])

  const tabParam = searchParams.get('tab')
  const timestampParam = searchParams.get('t')
  const parsedTimestamp =
    timestampParam !== null && Number.isFinite(Number(timestampParam))
      ? Number(timestampParam)
      : null
  const activeTab: ReportTab = isReportTab(tabParam)
    ? tabParam
    : parsedTimestamp !== null
      ? 'transcript'
      : 'overview'

  const meetingTasks = useMemo(
    () => tasks.filter((task) => task.meetingId === meetingId),
    [tasks, meetingId],
  )

  function selectTab(tab: ReportTab) {
    const next = new URLSearchParams(searchParams)
    next.set('tab', tab)
    next.delete('t')
    setSearchParams(next, { replace: true })
  }

  function openTranscript(timestampSec: number) {
    const next = new URLSearchParams()
    next.set('tab', 'transcript')
    next.set('t', String(timestampSec))
    setSearchParams(next, { replace: true })
  }

  async function copySummary() {
    if (!meeting?.summary) return
    try {
      await navigator.clipboard.writeText(`${meeting.title}\n\n${meeting.summary}`)
      toast.success('Summary copied to clipboard')
    } catch {
      toast.error('Couldn’t access the clipboard', {
        description: 'Your browser blocked clipboard access. Select the text to copy it manually.',
      })
    }
  }

  async function copyInvite() {
    if (!meeting) return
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

  if (isLoadingMeetings && !meeting) {
    return <MeetingDetailSkeleton />
  }

  if (meetingsError && !meeting) {
    return <ErrorState description={meetingsError} onRetry={() => void refreshMeetings()} />
  }

  if (!meeting) {
    return (
      <Empty className="border-border border border-dashed py-20">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Video />
          </EmptyMedia>
          <EmptyTitle>Meeting not found</EmptyTitle>
          <EmptyDescription>
            This meeting may have been removed, or the link is incorrect. Head back to your library
            to find it.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button render={<Link to="/app/meetings" />}>
            <ArrowLeft data-icon="inline-start" />
            Back to library
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  const isScheduled = meeting.status === 'scheduled'
  const isContentReady = meeting.status === 'completed'
  const summaryReady = summaryAvailable(meeting)
  const tabCounts: Partial<Record<ReportTab, number>> = {
    transcript: meeting.transcript.length,
    decisions: meeting.decisions.length,
    actions: meetingTasks.length,
    participants: meeting.participants.length,
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Link
          to="/app/meetings"
          className="text-muted-foreground hover:text-foreground inline-flex w-fit items-center gap-1.5 rounded-md text-sm transition-colors"
        >
          <ArrowLeft className="size-4" />
          Meeting history
        </Link>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <MeetingTypeBadge type={meeting.type} />
              <StatusBadge status={meeting.status} />
            </div>
            <h1 className="font-display text-2xl font-semibold text-balance text-foreground sm:text-3xl">
              {meeting.title}
            </h1>
            <p className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span>
                {formatDateLong(meeting.date)} · {formatTime(meeting.date)}
              </span>
              {meeting.durationSec > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="size-3.5" aria-hidden="true" />
                  {formatDuration(meeting.durationSec)}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                {isOnlineMeeting(meeting) ? (
                  <MonitorSmartphone className="size-3.5" aria-hidden="true" />
                ) : (
                  <MapPin className="size-3.5" aria-hidden="true" />
                )}
                {meetingLocationLabel(meeting)}
              </span>
              <span>Hosted by {meeting.host}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isScheduled ? (
              <>
                {isOnlineMeeting(meeting) && (
                  <Button render={<Link to={meetingJoinPath(meeting)} />}>
                    <Video data-icon="inline-start" />
                    Join room
                  </Button>
                )}
                <Button variant="outline" onClick={() => void copyInvite()}>
                  <Copy data-icon="inline-start" />
                  Copy invite
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={() => void copySummary()} disabled={!summaryReady}>
                  <Copy data-icon="inline-start" />
                  Copy summary
                </Button>
                <Button
                  render={
                    <Link
                      to={`/app/assistant?q=${encodeURIComponent(`Summarize "${meeting.title}" and list the action items.`)}`}
                    />
                  }
                >
                  <Sparkles data-icon="inline-start" />
                  Ask MeetMind
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      {meeting.status === 'processing' ? (
        <Card className="items-center gap-5 px-6 py-10 text-center">
          <span className="bg-primary/12 text-primary ring-primary/25 flex size-16 items-center justify-center rounded-2xl ring-1">
            <Spinner className="size-7" />
          </span>
          <div className="flex max-w-md flex-col gap-2">
            <span className="text-primary text-[11px] font-semibold tracking-[0.14em] uppercase">
              {meeting.recording?.status === 'available'
                ? 'Recording saved automatically'
                : 'Processing'}
            </span>
            <h2 className="font-display text-xl font-semibold text-foreground">
              We&apos;re building your AI meeting report
            </h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              “{meeting.title}” is being processed. Current step:{' '}
              <span className="font-medium text-foreground">
                {meeting.progress?.stage ?? 'Processing'}
              </span>
              . The recording is already saved — the transcript, summary, decisions, and action
              items will appear here automatically.
            </p>
          </div>
          <div className="w-full max-w-sm">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-muted-foreground">{meeting.progress?.stage ?? 'Processing'}</span>
              <span className="font-medium text-foreground tabular-nums">
                {meeting.progress?.percent ?? 0}%
              </span>
            </div>
            <Progress
              value={meeting.progress?.percent ?? 0}
              className="gap-0 [&_[data-slot=progress-track]]:h-2"
              aria-label="AI processing progress"
            />
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="outline" onClick={() => void refreshMeeting(meeting.id)}>
              <RotateCw data-icon="inline-start" />
              Refresh status
            </Button>
            <Button render={<Link to="/app/meetings" />}>Back to library</Button>
          </div>
          <p className="text-muted-foreground text-xs">This page updates itself as processing finishes.</p>
        </Card>
      ) : meeting.status === 'failed' ? (
        <Card className="gap-5 px-6 py-8">
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>Transcription failed</AlertTitle>
            <AlertDescription>
              {meeting.errorMessage ??
                'We couldn’t detect usable speech in this recording. Re-upload a file with audible audio.'}
            </AlertDescription>
          </Alert>
          {meeting.recording?.status === 'available' && (
            <p className="text-muted-foreground flex items-start gap-2 text-sm leading-relaxed">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              The recording itself was saved. Only the AI transcript and summary failed.
            </p>
          )}
          <div className="flex flex-col gap-2">
            <h2 className="font-display text-lg font-semibold text-foreground">What you can do</h2>
            <ul className="text-muted-foreground flex flex-col gap-2 text-sm leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="bg-primary mt-2 size-1.5 shrink-0 rounded-full" />
                Check that the recording contains audible speech from at least one speaker.
              </li>
              <li className="flex items-start gap-2">
                <span className="bg-primary mt-2 size-1.5 shrink-0 rounded-full" />
                Re-upload the original file — trimming silence or switching to WAV can help.
              </li>
              <li className="flex items-start gap-2">
                <span className="bg-primary mt-2 size-1.5 shrink-0 rounded-full" />
                Try the sample meeting to see what a finished transcript looks like.
              </li>
            </ul>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button render={<Link to="/app/upload" />}>
              <Upload data-icon="inline-start" />
              Re-upload recording
            </Button>
            <Button variant="outline" render={<Link to="/app/meetings" />}>
              Back to library
            </Button>
          </div>
        </Card>
      ) : (
        <Tabs value={activeTab} onValueChange={(value) => selectTab(value as ReportTab)} className="gap-0">
          <Card className="gap-0 px-0 py-0">
            <div className="border-border/70 overflow-x-auto border-b px-4 sm:px-6">
              <TabsList
                variant="line"
                className="h-auto! w-full min-w-max justify-start gap-1 rounded-none bg-transparent p-0"
              >
                {TABS.map((tab) => {
                  const count = tabCounts[tab.value]
                  return (
                    <TabsTrigger
                      key={tab.value}
                      value={tab.value}
                      className="h-12 shrink-0 gap-2 px-3 text-sm"
                    >
                      <tab.icon />
                      {tab.label}
                      {typeof count === 'number' && count > 0 && (
                        <span className="bg-muted text-muted-foreground rounded-md px-1.5 py-0.5 text-[11px] tabular-nums">
                          {count}
                        </span>
                      )}
                    </TabsTrigger>
                  )
                })}
              </TabsList>
            </div>

            <div className="px-4 py-6 sm:px-6">
              <TabsContent value="overview">
                <OverviewPanel
                  meeting={meeting}
                  tasks={meetingTasks}
                  onToggle={toggleTask}
                  onOpenTranscript={openTranscript}
                  onSelectTab={selectTab}
                />
              </TabsContent>
              <TabsContent value="recording">
                <RecordingPanel meeting={meeting} />
              </TabsContent>
              <TabsContent value="transcript">
                <TranscriptPanel
                  meeting={meeting}
                  highlightSec={activeTab === 'transcript' ? parsedTimestamp : null}
                />
              </TabsContent>
              <TabsContent value="ai">
                <AiSummaryPanel
                  meeting={meeting}
                  tasks={meetingTasks}
                  onOpenTranscript={openTranscript}
                  onSelectTab={selectTab}
                />
              </TabsContent>
              <TabsContent value="decisions">
                <DecisionsPanel meeting={meeting} onOpenTranscript={openTranscript} />
              </TabsContent>
              <TabsContent value="actions">
                <ActionsPanel
                  meeting={meeting}
                  tasks={meetingTasks}
                  isLoading={isLoadingTasks}
                  error={tasksError}
                  onRetry={() => void refreshTasks()}
                  onToggle={toggleTask}
                />
              </TabsContent>
              <TabsContent value="participants">
                <ParticipantsPanel meeting={meeting} />
              </TabsContent>
            </div>
          </Card>
        </Tabs>
      )}

      {isContentReady && meeting.summary === '' && (
        <Card className="border-warning/25 bg-warning/[0.04] flex-row items-start gap-3 px-4 py-3.5">
          <TriangleAlert className="text-warning mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p className="text-muted-foreground text-xs leading-relaxed">
            {meeting.recording?.autoRecord === false
              ? 'Automatic recording was off for this meeting, so there is no transcript or AI summary to show.'
              : 'This meeting ended before every participant consented to recording, so the transcript and AI summary are empty. A recording is captured only when every required participant consents before the call ends.'}
          </p>
        </Card>
      )}
    </div>
  )
}

function MeetingDetailSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="animate-shimmer h-4 w-28 rounded-md" />
        <div className="animate-shimmer h-9 w-2/3 max-w-xl rounded-lg" />
        <div className="animate-shimmer h-4 w-72 rounded-md" />
      </div>
      <div className="animate-shimmer h-12 rounded-xl" />
      <div className="animate-shimmer h-[420px] rounded-xl" />
    </div>
  )
}

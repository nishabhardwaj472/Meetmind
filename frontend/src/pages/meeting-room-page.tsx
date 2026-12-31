import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  CircleCheck,
  CircleAlert,
  Clock,
  Disc3,
  FileText,
  Sparkles,
  Video,
  VideoOff,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { Logo } from '@/components/brand/logo'
import { StatusBadge } from '@/components/shared/basics'
import { MeetingLobby } from '@/components/meeting-room/meeting-lobby'
import { LiveRoom, type LiveLeaveResult } from '@/components/meeting-room/live-room'
import { useLocalMedia } from '@/hooks/use-local-media'
import { useMeetMind } from '@/store/meetmind-store'
import type { Meeting } from '@/data/types'
import { inviteLink } from '@/lib/meeting'
import { formatBytes, formatDateLong, formatDuration, formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

type RoomPhase = 'lobby' | 'in-room' | 'ended'

export function MeetingRoomPage() {
  const { roomCode } = useParams<{ roomCode: string }>()
  const { profile, resolveRoom, finalizeLiveMeeting } = useMeetMind()
  const media = useLocalMedia()

  const [meeting, setMeeting] = useState<Meeting | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [lookupFailed, setLookupFailed] = useState(false)
  const [phase, setPhase] = useState<RoomPhase>('lobby')
  const [displayName, setDisplayName] = useState(profile.name)
  const [consentChecked, setConsentChecked] = useState(false)
  const [joining, setJoining] = useState(false)
  const [savedMeeting, setSavedMeeting] = useState<Meeting | null>(null)
  const [endError, setEndError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setIsLoading(true)
    setLookupFailed(false)
    setMeeting(null)
    setPhase('lobby')
    resolveRoom(roomCode ?? '')
      .then((found) => {
        if (!active) return
        setMeeting(found)
        setLookupFailed(!found)
      })
      .catch(() => {
        if (active) setLookupFailed(true)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [roomCode, resolveRoom])

  useEffect(() => {
    if (!meeting) return
    const previous = document.title
    document.title = `${meeting.title} · MeetMind`
    return () => {
      document.title = previous
    }
  }, [meeting])

  async function handleCopyInvite() {
    if (!meeting) return
    const link = inviteLink(meeting)
    try {
      await navigator.clipboard.writeText(link)
      toast.success('Invitation link copied', {
        description: 'Anyone with the link can open the lobby and join this meeting.',
        position: 'top-center',
      })
    } catch {
      toast.error('Couldn’t access the clipboard', {
        description: `Copy this link manually: ${link}`,
        position: 'top-center',
      })
    }
  }

  function handleJoin() {
    if (!meeting || !displayName.trim()) return
    setJoining(true)
    window.setTimeout(() => {
      setPhase('in-room')
      setJoining(false)
    }, 650)
  }

  async function handleLeave(result: LiveLeaveResult) {
    if (!meeting) return
    try {
      const saved = await finalizeLiveMeeting({
        meetingId: meeting.id,
        durationSec: result.durationSec,
        recording: result.recording
          ? {
              blobUrl: URL.createObjectURL(result.recording.blob),
              mimeType: result.recording.mimeType,
              sizeBytes: result.recording.sizeBytes,
            }
          : null,
        consent: result.consent,
        chat: result.chat,
      })
      setSavedMeeting(saved)
      setEndError(null)
      if (saved.recording?.status === 'available') {
        toast.success('Recording saved automatically', {
          description: 'MeetMind AI is now building the transcript, summary, and action items.',
        })
      } else {
        toast.message('Meeting ended', { description: 'No recording was captured for this meeting.' })
      }
    } catch (error) {
      setEndError(
        error instanceof Error ? error.message : 'We could not save this meeting to the library.',
      )
    } finally {
      setPhase('ended')
      media.stopAll()
    }
  }

  if (isLoading) {
    return (
      <div className="bg-background flex min-h-[100dvh] items-center justify-center px-4">
        <div className="flex flex-col items-center gap-4 text-center" role="status">
          <Logo />
          <Spinner className="text-primary size-6" />
          <p className="text-muted-foreground text-sm">Preparing the meeting room…</p>
        </div>
      </div>
    )
  }

  if (lookupFailed || !meeting) {
    return (
      <div className="bg-background relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-4 py-12">
        <div aria-hidden="true" className="bg-grid-subtle pointer-events-none absolute inset-0 opacity-50" />
        <Card className="relative w-full max-w-md items-center gap-4 px-6 py-9 text-center">
          <Logo />
          <span className="bg-destructive/12 text-destructive flex size-14 items-center justify-center rounded-2xl">
            <VideoOff className="size-6" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1.5">
            <h1 className="font-display text-xl font-semibold text-balance">Meeting link not found</h1>
            <p className="text-muted-foreground text-sm leading-relaxed">
              This meeting room doesn&apos;t exist, has expired, or the link was copied incorrectly.
              Ask the host for a fresh invitation link.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button render={<Link to="/app/meetings" />}>
              <ArrowLeft data-icon="inline-start" />
              Back to library
            </Button>
            <Button variant="outline" render={<Link to="/app/join" />}>
              Join with a code
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  if (phase === 'lobby' && (meeting.status === 'completed' || meeting.status === 'processing' || meeting.status === 'failed')) {
    return <ClosedMeetingView meeting={meeting} />
  }

  if (phase === 'lobby') {
    return (
      <MeetingLobby
        meeting={meeting}
        displayName={displayName}
        onDisplayNameChange={setDisplayName}
        consentChecked={consentChecked}
        onConsentChange={setConsentChecked}
        media={media}
        joining={joining}
        onJoin={handleJoin}
        onCopyInvite={() => void handleCopyInvite()}
      />
    )
  }

  if (phase === 'in-room') {
    return (
      <LiveRoom
        meeting={meeting}
        displayName={displayName}
        media={media}
        onCopyInvite={() => void handleCopyInvite()}
        onLeave={(result) => void handleLeave(result)}
      />
    )
  }

  return <EndedView meeting={savedMeeting ?? meeting} endError={endError} />
}

function ClosedMeetingView({ meeting }: { meeting: Meeting }) {
  const message =
    meeting.status === 'processing'
      ? 'This meeting has ended and its recording is being processed. The AI report will be ready shortly.'
      : meeting.status === 'failed'
        ? 'This meeting has ended. AI processing failed for its recording, so no transcript or summary is available.'
        : 'This meeting has ended. The recording, transcript, and AI report are saved in the meeting library.'

  return (
    <div className="bg-background relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-4 py-12">
      <div aria-hidden="true" className="bg-grid-subtle pointer-events-none absolute inset-0 opacity-50" />
      <div
        aria-hidden="true"
        className="from-primary/15 pointer-events-none absolute -top-32 left-1/2 h-80 w-[46rem] -translate-x-1/2 rounded-full bg-gradient-to-b to-transparent blur-3xl"
      />
      <Card className="relative w-full max-w-lg items-center gap-4 px-6 py-9 text-center">
        <Logo />
        <div className="flex items-center gap-2">
          <StatusBadge status={meeting.status} />
        </div>
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-2xl font-semibold text-balance">{meeting.title}</h1>
          <p className="text-muted-foreground text-sm leading-relaxed">{message}</p>
        </div>
        <p className="text-muted-foreground flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs">
          <span>{formatDateLong(meeting.date)}</span>
          <span>· {formatTime(meeting.date)}</span>
          {meeting.durationSec > 0 && <span>· {formatDuration(meeting.durationSec)}</span>}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button render={<Link to={`/app/meetings/${meeting.id}`} />}>
            <FileText data-icon="inline-start" />
            Open meeting report
          </Button>
          <Button variant="outline" render={<Link to="/app/meetings" />}>
            <ArrowLeft data-icon="inline-start" />
            Back to library
          </Button>
        </div>
      </Card>
    </div>
  )
}

function EndedView({ meeting, endError }: { meeting: Meeting; endError: string | null }) {
  const recordingSaved = meeting.recording?.status === 'available'
  const aiProcessing = meeting.aiReport?.status === 'processing' || meeting.status === 'processing'
  const aiReady = meeting.aiReport?.status === 'ready'

  return (
    <div className="bg-background relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-4 py-12">
      <div aria-hidden="true" className="bg-grid-subtle pointer-events-none absolute inset-0 opacity-50" />
      <div
        aria-hidden="true"
        className="from-primary/20 pointer-events-none absolute -top-32 left-1/2 h-80 w-[46rem] -translate-x-1/2 rounded-full bg-gradient-to-b to-transparent blur-3xl"
      />

      <Card className="relative w-full max-w-xl items-center gap-5 px-6 py-9 text-center sm:px-8">
        <Logo />

        {endError ? (
          <span className="bg-destructive/12 text-destructive flex size-14 items-center justify-center rounded-2xl">
            <CircleAlert className="size-6" aria-hidden="true" />
          </span>
        ) : aiProcessing ? (
          <span className="bg-primary/12 text-primary ring-primary/25 flex size-14 items-center justify-center rounded-2xl ring-1">
            <Spinner className="size-6" />
          </span>
        ) : (
          <span className="bg-success/12 text-success flex size-14 items-center justify-center rounded-2xl">
            <CircleCheck className="size-6" aria-hidden="true" />
          </span>
        )}

        <div className="flex flex-col gap-1.5">
          <span className="text-primary text-xs font-semibold tracking-[0.14em] uppercase">
            Meeting ended
          </span>
          <h1 className="font-display text-2xl font-semibold text-balance">{meeting.title}</h1>
          <p className="text-muted-foreground mx-auto max-w-md text-sm leading-relaxed text-pretty">
            {endError
              ? endError
              : aiProcessing
                ? 'Your recording was saved automatically. MeetMind AI is building the transcript, summary, decisions, and action items — the report updates as soon as processing finishes.'
                : aiReady
                  ? 'Your recording and AI meeting report are saved in the meeting library.'
                  : meeting.recording?.autoRecord === false
                    ? 'Automatic recording was off for this meeting, so no recording or AI report was created.'
                    : 'This meeting ended before every participant consented to recording, so no recording or AI report was created.'}
          </p>
        </div>

        <dl className="border-border/70 bg-background/40 grid w-full grid-cols-1 gap-px overflow-hidden rounded-xl border sm:grid-cols-3">
          <div className="flex flex-col items-center gap-1 px-3 py-3">
            <dt className="text-muted-foreground inline-flex items-center gap-1.5 text-[11px] font-medium tracking-wide uppercase">
              <Clock className="size-3.5" aria-hidden="true" /> Duration
            </dt>
            <dd className="font-display text-base font-semibold">{formatDuration(meeting.durationSec)}</dd>
          </div>
          <div className="flex flex-col items-center gap-1 px-3 py-3">
            <dt className="text-muted-foreground inline-flex items-center gap-1.5 text-[11px] font-medium tracking-wide uppercase">
              <Disc3 className="size-3.5" aria-hidden="true" /> Recording
            </dt>
            <dd className="font-display text-base font-semibold">
              {recordingSaved ? 'Saved' : 'Not captured'}
            </dd>
            {recordingSaved && meeting.recording?.sizeBytes && (
              <span className="text-muted-foreground text-[11px]">
                {formatBytes(meeting.recording.sizeBytes)}
              </span>
            )}
          </div>
          <div className="flex flex-col items-center gap-1 px-3 py-3">
            <dt className="text-muted-foreground inline-flex items-center gap-1.5 text-[11px] font-medium tracking-wide uppercase">
              <Sparkles className="size-3.5" aria-hidden="true" /> AI report
            </dt>
            <dd className="font-display text-base font-semibold">
              {endError
                ? 'Unavailable'
                : aiProcessing
                  ? 'Processing…'
                  : aiReady
                    ? 'Ready'
                    : 'Not created'}
            </dd>
            {aiProcessing && (
              <span className="text-muted-foreground text-[11px]">Updates live on the report</span>
            )}
          </div>
        </dl>

        <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-center">
          <Button variant="outline" render={<Link to="/app/meetings" />}>
            <ArrowLeft data-icon="inline-start" />
            Back to library
          </Button>
          {!endError && (
            <Button render={<Link to={`/app/meetings/${meeting.id}`} />}>
              <Video data-icon="inline-start" />
              Open meeting report
              <ArrowRight data-icon="inline-end" />
            </Button>
          )}
        </div>

        <p className={cn('text-muted-foreground text-[11px]', endError && 'text-destructive')}>
          The invitation link for this meeting is no longer active.
        </p>
      </Card>
    </div>
  )
}

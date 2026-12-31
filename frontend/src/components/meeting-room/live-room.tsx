import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  Camera,
  CameraOff,
  Copy,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  MonitorX,
  PhoneOff,
  Users,
  VideoOff,
  X,
} from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { Logo } from '@/components/brand/logo'
import { TEAM } from '@/data/mock-data'
import type { Meeting, RecordingConsent } from '@/data/types'
import {
  startMeetingRecording,
  type CapturedRecording,
  type RecordingCapture,
} from '@/lib/recording'
import { formatClock } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { LocalMediaController } from '@/hooks/use-local-media'
import { ParticipantTile } from './participant-tile'
import { ChatPanel } from './chat-panel'
import { ParticipantsPanel } from './participants-panel'
import { StreamVideo } from './media-video'
import type { ActivePanel, RoomChatMessage, RoomParticipant } from './types'

export interface LiveLeaveResult {
  durationSec: number
  recording: CapturedRecording | null
  consent: RecordingConsent[]
  chat: { author: string; text: string; atSec: number; fromLocal?: boolean }[]
}

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`
}

const AUTO_REPLIES = {
  question: [
    'Good question — I think we should confirm that before the end of the call.',
    'I pulled that up earlier. Short answer is yes, with one caveat on timing.',
    'Let me check the notes from our last sync and confirm it in chat.',
  ],
  decision: [
    'Agreed — let us capture that as a decision so it lands in the summary.',
    'That works for me. I will make sure it shows up in the action items.',
  ],
  timeline: [
    'I have that on my list for early next week — I will confirm the exact date after this call.',
    'That timeline works on my side. I will flag it early if anything moves.',
  ],
  agree: ['Sounds good to me.', 'Great — let us keep moving then.'],
  general: [
    'Noted. I will follow up on that after the call.',
    'Makes sense to me — I have added it to my notes for the recap.',
    'Got it. Let us make sure that ends up in the summary.',
  ],
}

function buildAutoReply(text: string, index: number) {
  const q = text.toLowerCase()
  const pick = (list: string[]) => list[index % list.length]
  if (/(\?|\bwhat\b|\bhow\b|\bwhen\b|\bwho\b|\bshould\b|\bcould\b|\bcan we\b)/.test(q)) {
    return pick(AUTO_REPLIES.question)
  }
  if (/(decision|decide|agree|approve|ship|launch)/.test(q)) return pick(AUTO_REPLIES.decision)
  if (/(deadline|due|date|friday|monday|timeline|later|week)/.test(q)) {
    return pick(AUTO_REPLIES.timeline)
  }
  if (/(thank|thanks|great|sounds good|\bok\b|\bokay\b)/.test(q)) return pick(AUTO_REPLIES.agree)
  return pick(AUTO_REPLIES.general)
}

function RecordingIndicator({
  state,
  elapsed,
  granted,
  total,
  onOpenConsent,
}: {
  state: 'off' | 'waiting' | 'recording'
  elapsed: number
  granted: number
  total: number
  onOpenConsent: () => void
}) {
  if (state === 'off') {
    return (
      <span className="border-border/70 bg-muted/40 text-muted-foreground hidden items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium sm:inline-flex">
        <VideoOff className="size-3.5" aria-hidden="true" />
        Auto-recording off
      </span>
    )
  }
  if (state === 'waiting') {
    return (
      <button
        type="button"
        onClick={onOpenConsent}
        aria-label={`Recording starts after everyone consents. ${granted} of ${total} participants have consented. Open participants.`}
        className="border-warning/30 bg-warning/10 text-warning hover:bg-warning/15 focus-visible:ring-ring/50 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors outline-none focus-visible:ring-3"
      >
        <span className="relative flex size-2" aria-hidden="true">
          <span className="bg-warning absolute inline-flex size-full animate-ping rounded-full opacity-60" />
          <span className="bg-warning relative inline-flex size-2 rounded-full" />
        </span>
        <span className="hidden sm:inline">Recording starts after consent</span>
        <span className="sm:hidden">Consent</span>
        <span className="bg-warning/15 rounded-md px-1.5 py-0.5 tabular-nums">
          {granted}/{total}
        </span>
      </button>
    )
  }
  return (
    <div
      aria-label={`Recording in progress, ${formatClock(elapsed)} elapsed`}
      className="border-destructive/40 bg-destructive/10 text-destructive inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold"
    >
      <span className="relative flex size-2" aria-hidden="true">
        <span className="bg-destructive absolute inline-flex size-full animate-ping rounded-full opacity-70" />
        <span className="bg-destructive relative inline-flex size-2 rounded-full" />
      </span>
      REC
      <span className="font-mono font-medium tabular-nums">{formatClock(elapsed)}</span>
      <span className="text-destructive/80 hidden font-normal md:inline">· Auto-saving</span>
    </div>
  )
}

function DockButton({
  label,
  icon: Icon,
  onClick,
  pressed,
  tone = 'default',
  badge,
  ariaLabel,
}: {
  label: string
  icon: typeof Mic
  onClick: () => void
  pressed?: boolean
  tone?: 'default' | 'off' | 'active' | 'danger'
  badge?: number | string
  ariaLabel?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      aria-label={ariaLabel ?? label}
      className="group focus-visible:ring-ring/50 flex w-12 flex-col items-center gap-1 rounded-xl px-1 py-1 outline-none focus-visible:ring-3 sm:w-16"
    >
      <span
        className={cn(
          'relative flex size-9 items-center justify-center rounded-full transition-colors sm:size-10',
          tone === 'off' && 'bg-destructive/15 text-destructive group-hover:bg-destructive/25',
          tone === 'active' && 'bg-primary text-primary-foreground group-hover:bg-primary/85',
          tone === 'danger' && 'bg-destructive text-primary-foreground group-hover:bg-destructive/85',
          tone === 'default' && 'bg-muted text-foreground group-hover:bg-muted/80',
        )}
      >
        <Icon className="size-[18px]" aria-hidden="true" />
        {badge !== undefined && (
          <span className="bg-primary text-primary-foreground absolute -top-0.5 -right-0.5 flex min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold tabular-nums">
            {badge}
          </span>
        )}
      </span>
      <span
        className={cn(
          'text-[11px] font-medium',
          tone === 'off' || tone === 'danger'
            ? 'text-destructive'
            : 'text-muted-foreground group-hover:text-foreground',
        )}
      >
        {label}
      </span>
    </button>
  )
}

function MockShareSlide({ meeting }: { meeting: Meeting }) {
  const cards = [
    { title: 'Where we are', text: 'Progress since the last check-in and what has shipped.' },
    { title: 'Decisions needed', text: 'Open questions that need an owner before the call ends.' },
    { title: 'Next steps', text: 'Owners, dates, and follow-ups for the coming week.' },
  ]
  return (
    <div className="absolute inset-0 flex flex-col bg-[#0b0914]">
      <div className="border-border/60 flex items-center gap-2 border-b px-4 py-2.5">
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="bg-muted-foreground/40 size-2.5 rounded-full" />
          <span className="bg-muted-foreground/30 size-2.5 rounded-full" />
          <span className="bg-muted-foreground/20 size-2.5 rounded-full" />
        </span>
        <span className="text-muted-foreground ml-1 text-xs font-medium">
          Shared screen preview
        </span>
        <span className="bg-primary/15 text-primary ml-auto rounded-md px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase">
          Mock share
        </span>
      </div>
      <div className="scrollbar-thin relative flex flex-1 flex-col justify-center gap-5 overflow-y-auto px-5 py-5 sm:gap-6 sm:px-10">
        <div
          aria-hidden="true"
          className="bg-primary/20 pointer-events-none absolute -top-24 -right-20 size-72 rounded-full blur-3xl"
        />
        <div className="relative flex flex-col gap-1.5">
          <span className="text-primary text-[11px] font-semibold tracking-[0.16em] uppercase">
            Working session · {meeting.type}
          </span>
          <h2 className="font-display text-balance text-xl font-semibold text-foreground sm:text-3xl">
            {meeting.title}
          </h2>
        </div>
        <div className="relative grid gap-3 sm:grid-cols-3">
          {cards.map((card, index) => (
            <div
              key={card.title}
              className="border-border/60 bg-background/50 flex flex-col gap-1.5 rounded-xl border p-4 backdrop-blur"
            >
              <span className="text-primary font-mono text-[11px]">0{index + 1}</span>
              <h3 className="font-display text-sm font-semibold text-foreground">{card.title}</h3>
              <p className="text-foreground/65 text-xs leading-relaxed">{card.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function LiveRoom({
  meeting,
  displayName,
  media,
  onCopyInvite,
  onLeave,
}: {
  meeting: Meeting
  displayName: string
  media: LocalMediaController
  onCopyInvite: () => void
  onLeave: (result: LiveLeaveResult) => void
}) {
  const autoRecord = meeting.recording?.autoRecord ?? false
  const localName = displayName.trim() || 'You'
  const joinedAtRef = useRef(Date.now())

  const [elapsed, setElapsed] = useState(0)
  const [activeSpeakerId, setActiveSpeakerId] = useState<string | null>(null)
  const [activePanel, setActivePanel] = useState<ActivePanel>(() =>
    typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches
      ? 'participants'
      : null,
  )
  const activePanelRef = useRef<ActivePanel>(activePanel)
  activePanelRef.current = activePanel
  const [unread, setUnread] = useState(0)
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [leaving, setLeaving] = useState(false)

  const localConsent = meeting.recording?.consent.find(
    (entry) => entry.name.toLowerCase() === localName.toLowerCase(),
  )

  const hasAudioTrack = Boolean(
    media.stream?.getAudioTracks().some((track) => track.readyState === 'live'),
  )
  const hasVideoTrack = Boolean(
    media.stream?.getVideoTracks().some((track) => track.readyState === 'live'),
  )

  const participants = useMemo<RoomParticipant[]>(() => {
    const lowered = localName.toLowerCase()
    const isHost = lowered === meeting.host.toLowerCase()
    const fromMeeting = meeting.participants.filter(
      (person, index, list) =>
        person.name.toLowerCase() !== lowered &&
        list.findIndex((item) => item.name === person.name) === index,
    )
    const soloFallback = [TEAM.maya, TEAM.daniel].filter(
      (person) => person.name.toLowerCase() !== lowered,
    )
    const remotes = (fromMeeting.length > 0 ? fromMeeting : soloFallback).slice(0, 4)

    return [
      {
        id: localConsent?.participantId ?? 'local',
        name: localName,
        role: isHost ? 'Host' : 'Guest',
        isLocal: true,
        isHost,
        micOn: media.micOn && hasAudioTrack,
        cameraOn: media.cameraOn && hasVideoTrack,
      },
      ...remotes.map((person, index) => ({
        id: person.id,
        name: person.name,
        role: person.role,
        isLocal: false,
        isHost: person.name === meeting.host,
        micOn: index % 4 !== 3,
        cameraOn: index % 3 !== 2,
      })),
    ]
  }, [
    hasAudioTrack,
    hasVideoTrack,
    localConsent?.participantId,
    localName,
    media.cameraOn,
    media.micOn,
    meeting.host,
    meeting.participants,
  ])

  const participantsRef = useRef(participants)
  participantsRef.current = participants

  const [consents, setConsents] = useState<RecordingConsent[]>(() =>
    participants.map((participant) =>
      autoRecord
        ? {
            participantId: participant.id,
            name: participant.name,
            required: true,
            status: participant.isLocal ? 'granted' : 'pending',
            respondedAt: participant.isLocal ? new Date().toISOString() : undefined,
          }
        : {
            participantId: participant.id,
            name: participant.name,
            required: false,
            status: 'not_required',
          },
    ),
  )

  const [recordingState, setRecordingState] = useState<'off' | 'waiting' | 'recording'>(
    autoRecord ? 'waiting' : 'off',
  )
  const [recordingStartedAt, setRecordingStartedAt] = useState<number | null>(null)
  const [recordingElapsed, setRecordingElapsed] = useState(0)
  const recorderRef = useRef<RecordingCapture | null>(null)
  const recordingStartedRef = useRef(false)
  const localVideoRef = useRef<HTMLVideoElement | null>(null)

  const [messages, setMessages] = useState<RoomChatMessage[]>(() => [
    {
      id: 'sys-start',
      author: 'MeetMind',
      text: autoRecord
        ? 'Meeting started. Automatic recording begins once everyone consents.'
        : 'Meeting started. Automatic recording is off for this session.',
      createdAt: new Date().toISOString(),
      system: true,
    },
  ])
  const replyIndexRef = useRef(0)
  const replyTimersRef = useRef<number[]>([])

  // Duration of the live session.
  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - joinedAtRef.current) / 1000))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  // Rotate the "speaking" highlight between unmuted participants.
  useEffect(() => {
    let cursor = 0
    const pick = () => {
      const candidates = participantsRef.current.filter((person) => person.micOn).map((person) => person.id)
      if (candidates.length === 0) {
        setActiveSpeakerId(null)
        return
      }
      cursor = (cursor + 1 + Math.floor(Math.random() * 2)) % candidates.length
      setActiveSpeakerId(candidates[cursor])
    }
    pick()
    const timer = window.setInterval(pick, 3200)
    return () => window.clearInterval(timer)
  }, [])

  // First chat greeting so the chat panel is never empty.
  useEffect(() => {
    const remote = participantsRef.current.find((person) => !person.isLocal)
    if (!remote) return
    const timer = window.setTimeout(() => {
      setMessages((current) => [
        ...current,
        {
          id: uid('chat'),
          author: remote.name,
          text: 'Hi everyone — I am online and ready to start when you are.',
          createdAt: new Date().toISOString(),
        },
      ])
      if (activePanelRef.current !== 'chat') setUnread((count) => count + 1)
    }, 2600)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(
    () => () => {
      replyTimersRef.current.forEach((timer) => window.clearTimeout(timer))
      recorderRef.current?.stop().catch(() => {})
    },
    [],
  )

  // Simulate remote participants consenting, staggered a few seconds apart.
  useEffect(() => {
    if (!autoRecord || recordingState === 'recording') return
    const pending = consents.filter((entry) => entry.required && entry.status === 'pending')
    if (pending.length === 0) return
    const timers = pending.map((entry, index) =>
      window.setTimeout(
        () => {
          setConsents((current) =>
            current.map((item) =>
              item.participantId === entry.participantId && item.status === 'pending'
                ? { ...item, status: 'granted', respondedAt: new Date().toISOString() }
                : item,
            ),
          )
        },
        1500 + index * 1400,
      ),
    )
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [autoRecord, consents, recordingState])

  // Start automatic recording only once every required participant consented.
  useEffect(() => {
    if (!autoRecord || recordingState !== 'waiting') return
    const required = consents.filter((entry) => entry.required)
    if (required.length === 0 || !required.every((entry) => entry.status === 'granted')) return
    if (recordingStartedRef.current) return
    recordingStartedRef.current = true
    setRecordingState('recording')
    setRecordingStartedAt(Date.now())
    recorderRef.current = startMeetingRecording({
      title: meeting.title,
      participants: participants.map((person) => ({ name: person.name, isLocal: person.isLocal })),
      localVideo: localVideoRef.current,
    })
    setMessages((current) => [
      ...current,
      {
        id: 'sys-recording',
        author: 'MeetMind',
        text: 'All participants consented — automatic recording is now active.',
        createdAt: new Date().toISOString(),
        system: true,
      },
    ])
  }, [autoRecord, consents, meeting.title, participants, recordingState])

  useEffect(() => {
    if (!recordingStartedAt) return
    const timer = window.setInterval(() => {
      setRecordingElapsed(Math.floor((Date.now() - recordingStartedAt) / 1000))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [recordingStartedAt])

  useEffect(() => {
    if (activePanel === 'chat') setUnread(0)
  }, [activePanel, messages.length])

  function togglePanel(panel: Exclude<ActivePanel, null>) {
    setActivePanel((current) => (current === panel ? null : panel))
  }

  function handleSend(text: string) {
    const trimmed = text.trim()
    if (!trimmed) return
    setMessages((current) => [
      ...current,
      {
        id: uid('chat'),
        author: localName,
        text: trimmed,
        createdAt: new Date().toISOString(),
        fromLocal: true,
      },
    ])
    const remotes = participants.filter((person) => !person.isLocal)
    if (remotes.length === 0) return
    const responder = remotes[replyIndexRef.current % remotes.length]
    const reply = buildAutoReply(trimmed, replyIndexRef.current)
    replyIndexRef.current += 1
    const timer = window.setTimeout(() => {
      setMessages((current) => [
        ...current,
        {
          id: uid('chat'),
          author: responder.name,
          text: reply,
          createdAt: new Date().toISOString(),
        },
      ])
      if (activePanelRef.current !== 'chat') setUnread((count) => count + 1)
    }, 1400 + Math.random() * 900)
    replyTimersRef.current.push(timer)
  }

  async function performLeave() {
    if (leaving) return
    setLeaveOpen(false)
    setLeaving(true)
    media.stopScreenShare()
    let captured: CapturedRecording | null = null
    if (recorderRef.current) {
      try {
        captured = await recorderRef.current.stop()
      } catch {
        captured = null
      }
      recorderRef.current = null
    }
    const durationSec = Math.max(1, Math.floor((Date.now() - joinedAtRef.current) / 1000))
    const chat = messages
      .filter((message) => !message.system)
      .map((message) => ({
        author: message.author,
        text: message.text,
        atSec: Math.max(
          0,
          Math.floor((new Date(message.createdAt).getTime() - joinedAtRef.current) / 1000),
        ),
        fromLocal: message.fromLocal,
      }))
    const result: LiveLeaveResult = { durationSec, recording: captured, consent: consents, chat }
    media.stopAll()
    onLeave(result)
  }

  const requiredConsents = consents.filter((entry) => entry.required)
  const grantedCount = requiredConsents.filter((entry) => entry.status === 'granted').length
  const screenSharing = media.sharing
  const gridCols =
    participants.length <= 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : participants.length <= 4
        ? 'grid-cols-1 sm:grid-cols-2'
        : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
  const leaveActionLabel =
    autoRecord && recordingState === 'recording'
      ? 'Leave & save recording'
      : autoRecord && recordingState === 'waiting'
        ? 'Leave without recording'
        : 'Leave meeting'

  return (
    <div className="bg-background text-foreground relative flex h-[100dvh] flex-col overflow-hidden">
      <header className="border-border/70 bg-card/60 flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-3 py-2.5 backdrop-blur sm:px-5">
        <span className="flex items-center gap-2.5">
          <Logo compact />
          <span className="bg-border hidden h-6 w-px sm:block" aria-hidden="true" />
          <span className="hidden min-w-0 flex-col sm:flex">
            <span className="max-w-[38vw] truncate text-sm font-semibold text-foreground">
              {meeting.title}
            </span>
            <span className="text-muted-foreground text-[11px]">
              {meeting.roomCode} · {formatClock(elapsed)} elapsed
            </span>
          </span>
        </span>
        <span className="min-w-0 flex-1 sm:hidden">
          <span className="block truncate text-sm font-semibold text-foreground">
            {meeting.title}
          </span>
          <span className="text-muted-foreground block text-[11px]">
            {meeting.roomCode} · {formatClock(elapsed)}
          </span>
        </span>

        <div className="ml-auto flex items-center gap-2">
          <RecordingIndicator
            state={recordingState}
            elapsed={recordingElapsed}
            granted={grantedCount}
            total={requiredConsents.length}
            onOpenConsent={() => setActivePanel('participants')}
          />
          <Button variant="outline" size="sm" onClick={onCopyInvite} className="hidden sm:inline-flex">
            <Copy data-icon="inline-start" />
            Copy invite
          </Button>
          <Button variant="outline" size="icon-sm" onClick={onCopyInvite} className="sm:hidden" aria-label="Copy invitation link">
            <Copy />
          </Button>
        </div>
      </header>

      {media.notice && (
        <div
          role="status"
          className="border-warning/25 bg-warning/[0.08] text-foreground/90 flex shrink-0 items-center gap-2.5 border-b px-3 py-2 text-xs sm:px-5"
        >
          <AlertCircle className="text-warning size-4 shrink-0" aria-hidden="true" />
          <p className="flex-1 leading-relaxed">{media.notice}</p>
          <Button variant="ghost" size="icon-xs" onClick={media.dismissNotice} aria-label="Dismiss notice" className="text-muted-foreground">
            <X />
          </Button>
        </div>
      )}

      <div className="relative flex min-h-0 flex-1">
        <main className="flex min-w-0 flex-1 flex-col">
          {screenSharing ? (
            <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 lg:p-4">
              <div className="border-primary/35 relative min-h-0 flex-1 overflow-hidden rounded-2xl border bg-[#0b0914]">
                {media.screenStream ? (
                  <StreamVideo
                    stream={media.screenStream}
                    muted
                    className="absolute inset-0 size-full object-contain"
                  />
                ) : (
                  <MockShareSlide meeting={meeting} />
                )}
                <span className="bg-background/80 text-foreground absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium backdrop-blur">
                  <MonitorUp className="text-primary size-3.5" aria-hidden="true" />
                  You are presenting
                  {media.mockShare ? ' · preview' : ''}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  className="absolute top-3 right-3"
                  onClick={media.stopScreenShare}
                >
                  <MonitorX data-icon="inline-start" />
                  Stop sharing
                </Button>
              </div>
              <div className="grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-4">
                {participants.slice(0, 4).map((participant) => (
                  <ParticipantTile
                    key={participant.id}
                    participant={participant}
                    stream={participant.isLocal ? media.stream : undefined}
                    isSpeaking={activeSpeakerId === participant.id}
                    videoRef={participant.isLocal ? localVideoRef : undefined}
                    compact
                    className="rounded-xl"
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto p-3 sm:p-4 lg:p-5">
              <div className={cn('mx-auto grid h-full max-w-6xl content-center gap-3', gridCols)}>
                {participants.map((participant) => (
                  <ParticipantTile
                    key={participant.id}
                    participant={participant}
                    stream={participant.isLocal ? media.stream : undefined}
                    isSpeaking={activeSpeakerId === participant.id}
                    videoRef={participant.isLocal ? localVideoRef : undefined}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="flex shrink-0 justify-center px-2 pb-4">
            <div
              role="toolbar"
              aria-label="Meeting controls"
              className="border-border/80 bg-card/90 flex items-center gap-0.5 rounded-2xl border p-1.5 shadow-2xl backdrop-blur-xl sm:gap-1 sm:p-2"
            >
              <DockButton
                label={media.micOn ? 'Mute' : 'Unmute'}
                ariaLabel={media.micOn ? 'Mute microphone' : 'Unmute microphone'}
                icon={media.micOn ? Mic : MicOff}
                pressed={media.micOn}
                tone={media.micOn ? 'default' : 'off'}
                onClick={() => void media.toggleMic()}
              />
              <DockButton
                label={media.cameraOn ? 'Camera' : 'Camera off'}
                ariaLabel={media.cameraOn ? 'Turn camera off' : 'Turn camera on'}
                icon={media.cameraOn ? Camera : CameraOff}
                pressed={media.cameraOn}
                tone={media.cameraOn ? 'default' : 'off'}
                onClick={() => void media.toggleCamera()}
              />
              <DockButton
                label={screenSharing ? 'Stop share' : 'Share'}
                ariaLabel={screenSharing ? 'Stop sharing screen' : 'Share screen'}
                icon={screenSharing ? MonitorX : MonitorUp}
                pressed={screenSharing}
                tone={screenSharing ? 'active' : 'default'}
                onClick={() =>
                  screenSharing ? media.stopScreenShare() : void media.startScreenShare()
                }
              />
              <span className="bg-border mx-1 hidden h-8 w-px sm:block" aria-hidden="true" />
              <DockButton
                label="People"
                ariaLabel="Show participants"
                icon={Users}
                pressed={activePanel === 'participants'}
                tone={activePanel === 'participants' ? 'active' : 'default'}
                badge={participants.length}
                onClick={() => togglePanel('participants')}
              />
              <DockButton
                label="Chat"
                ariaLabel="Show meeting chat"
                icon={MessageSquare}
                pressed={activePanel === 'chat'}
                tone={activePanel === 'chat' ? 'active' : 'default'}
                badge={unread > 0 ? unread : undefined}
                onClick={() => togglePanel('chat')}
              />
              <span className="bg-border mx-1 h-8 w-px" aria-hidden="true" />
              <DockButton
                label="Leave"
                ariaLabel="Leave meeting"
                icon={PhoneOff}
                tone="danger"
                onClick={() => setLeaveOpen(true)}
              />
            </div>
          </div>
        </main>

        {activePanel && (
          <>
            <button
              type="button"
              aria-label="Close side panel"
              onClick={() => setActivePanel(null)}
              className="bg-background/60 fixed inset-0 z-40 backdrop-blur-sm lg:hidden"
            />
            <aside
              aria-label={activePanel === 'chat' ? 'Meeting chat' : 'Participants'}
              className={cn(
                'border-border/80 bg-card fixed inset-y-0 right-0 z-50 flex w-[min(360px,100vw)] flex-col border-l shadow-2xl lg:static lg:z-auto lg:shadow-none',
                activePanel === 'participants' ? 'lg:w-[320px]' : 'lg:w-[340px]',
              )}
            >
              <div className="border-border/70 flex shrink-0 items-center justify-between gap-2 border-b px-3 py-2.5">
                <div className="bg-muted/60 flex items-center gap-0.5 rounded-lg p-0.5">
                  <button
                    type="button"
                    onClick={() => setActivePanel('participants')}
                    aria-pressed={activePanel === 'participants'}
                    className={cn(
                      'focus-visible:ring-ring/50 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors outline-none focus-visible:ring-3',
                      activePanel === 'participants'
                        ? 'bg-background text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    Participants ({participants.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePanel('chat')}
                    aria-pressed={activePanel === 'chat'}
                    className={cn(
                      'focus-visible:ring-ring/50 inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors outline-none focus-visible:ring-3',
                      activePanel === 'chat'
                        ? 'bg-background text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    Chat
                    {unread > 0 && activePanel !== 'chat' && (
                      <span className="bg-primary text-primary-foreground flex min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold">
                        {unread}
                      </span>
                    )}
                  </button>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setActivePanel(null)}
                  aria-label="Close side panel"
                >
                  <X />
                </Button>
              </div>

              {activePanel === 'participants' ? (
                <ParticipantsPanel
                  participants={participants}
                  consents={consents}
                  autoRecord={autoRecord}
                  recordingState={recordingState}
                />
              ) : (
                <ChatPanel messages={messages} onSend={handleSend} />
              )}
            </aside>
          </>
        )}
      </div>

      {leaving && (
        <div
          role="status"
          className="bg-background/85 fixed inset-0 z-[60] flex flex-col items-center justify-center gap-3 px-6 backdrop-blur"
        >
          <Spinner className="text-primary size-7" />
          <p className="font-display text-lg font-semibold">Saving recording &amp; generating notes…</p>
          <p className="text-muted-foreground max-w-sm text-center text-sm leading-relaxed">
            MeetMind is storing the recording and starting the AI meeting report. This only takes
            a moment.
          </p>
        </div>
      )}

      <AlertDialog open={leaveOpen} onOpenChange={setLeaveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Leave this meeting?</AlertDialogTitle>
            <AlertDialogDescription>
              {autoRecord && recordingState === 'recording'
                ? 'Automatic recording will stop and be saved to the meeting library. MeetMind AI will then build the transcript, summary, decisions, and action items.'
                : autoRecord && recordingState === 'waiting'
                  ? 'Recording has not started yet because not everyone has consented. If you leave now, this meeting will not be recorded.'
                  : 'This meeting is not being recorded. You can rejoin later with the same invitation link while the room is open.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Stay in meeting</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => void performLeave()}>
              {leaveActionLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  )
}

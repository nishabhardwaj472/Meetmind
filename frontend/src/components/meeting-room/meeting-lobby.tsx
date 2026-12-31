import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarDays,
  Camera,
  CameraOff,
  CircleCheck,
  Clock,
  Copy,
  Disc3,
  MapPin,
  Mic,
  MicOff,
  MonitorSmartphone,
  RefreshCw,
  Users,
  Video,
  VideoOff,
  X,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Spinner } from '@/components/ui/spinner'
import { Logo } from '@/components/brand/logo'
import { MeetingTypeBadge } from '@/components/shared/basics'
import { StreamVideo } from './media-video'
import type { LocalMediaController } from '@/hooks/use-local-media'
import type { Meeting } from '@/data/types'
import {
  isOnlineMeeting,
  meetingLocationDetail,
  meetingLocationLabel,
} from '@/lib/meeting'
import { formatDateLong, formatTime, initialsOf } from '@/lib/format'
import { cn } from '@/lib/utils'

function InfoRow({
  icon: Icon,
  children,
}: {
  icon: typeof CalendarDays
  children: React.ReactNode
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span className="text-foreground/85 min-w-0 text-sm leading-snug">{children}</span>
    </div>
  )
}

export function MeetingLobby({
  meeting,
  displayName,
  onDisplayNameChange,
  consentChecked,
  onConsentChange,
  media,
  joining,
  onJoin,
  onCopyInvite,
}: {
  meeting: Meeting
  displayName: string
  onDisplayNameChange: (value: string) => void
  consentChecked: boolean
  onConsentChange: (checked: boolean) => void
  media: LocalMediaController
  joining: boolean
  onJoin: () => void
  onCopyInvite: () => void
}) {
  const autoRecord = meeting.recording?.autoRecord ?? false
  const localName = displayName.trim() || 'You'
  const cameraLive = media.cameraOn && Boolean(media.stream) && media.status === 'ready'
  const canJoin = Boolean(displayName.trim()) && (!autoRecord || consentChecked) && !joining
  const participantNames = meeting.participants.map((person) => person.name)
  const { requestPreview } = media

  useEffect(() => {
    void requestPreview()
  }, [requestPreview])

  return (
    <div className="bg-background relative flex min-h-[100dvh] flex-col overflow-hidden">
      <div
        aria-hidden="true"
        className="bg-grid-subtle pointer-events-none absolute inset-0 opacity-50"
      />
      <div
        aria-hidden="true"
        className="from-primary/15 pointer-events-none absolute -top-40 left-1/2 h-96 w-[52rem] -translate-x-1/2 rounded-full bg-gradient-to-b to-transparent blur-3xl"
      />

      <header className="relative z-10 flex items-center justify-between gap-3 px-4 py-4 sm:px-8">
        <Link
          to="/app/meetings"
          aria-label="Back to MeetMind meeting library"
          className="focus-visible:ring-ring/50 rounded-lg outline-none focus-visible:ring-3"
        >
          <Logo />
        </Link>
        <Button variant="ghost" size="sm" render={<Link to="/app/meetings" />}>
          <ArrowLeft data-icon="inline-start" />
          Back to library
        </Button>
      </header>

      <main className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 pt-2 pb-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(360px,420px)] lg:items-start lg:gap-8 lg:py-8">
        <div className="flex flex-col gap-4">
          <div className="border-border/70 relative isolate aspect-video w-full overflow-hidden rounded-3xl border bg-[#0c0a15] shadow-[0_30px_80px_-44px_var(--primary)]">
            {cameraLive ? (
              <StreamVideo
                stream={media.stream}
                muted
                mirrored
                className="absolute inset-0 size-full"
              />
            ) : (
              <div className="from-primary/25 via-card to-chart-2/15 absolute inset-0 flex items-center justify-center bg-gradient-to-br">
                <div aria-hidden="true" className="bg-grid-subtle absolute inset-0 opacity-60" />
                <div className="relative flex flex-col items-center gap-2 px-6 pb-12 text-center sm:gap-3 sm:pb-0">
                  <span className="bg-primary/20 text-primary ring-primary/30 flex size-14 items-center justify-center rounded-full text-lg font-semibold ring-1 sm:size-24 sm:text-3xl">
                    {initialsOf(localName)}
                  </span>
                  <span className="text-xs font-medium text-foreground sm:text-sm">{localName}</span>
                  <span className="text-muted-foreground hidden text-xs sm:block">
                    {media.status === 'denied'
                      ? 'Camera unavailable — joining with your avatar'
                      : media.status === 'requesting'
                        ? 'Requesting camera preview…'
                        : 'Camera preview is off'}
                  </span>
                </div>
              </div>
            )}

            <div
              aria-hidden="true"
              className="from-background/90 pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t to-transparent"
            />

            <span className="bg-background/75 text-foreground absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium backdrop-blur">
              {media.status === 'requesting' ? (
                <>
                  <Spinner className="size-3.5" />
                  Preparing preview
                </>
              ) : cameraLive ? (
                <>
                  <CircleCheck className="text-success size-3.5" />
                  Camera preview
                </>
              ) : (
                <>
                  <CameraOff className="text-muted-foreground size-3.5" />
                  Camera off
                </>
              )}
            </span>

            <span className="bg-background/75 text-foreground absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-medium backdrop-blur">
              {localName}
              <span className="text-muted-foreground text-[11px] font-normal">(You)</span>
            </span>

            <div className="absolute right-3 bottom-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => void media.toggleMic()}
                aria-pressed={media.micOn}
                aria-label={media.micOn ? 'Mute microphone' : 'Unmute microphone'}
                className={cn(
                  'focus-visible:ring-ring/50 flex size-11 items-center justify-center rounded-full border backdrop-blur transition-colors outline-none focus-visible:ring-3',
                  media.micOn
                    ? 'border-border/70 bg-background/70 text-foreground hover:bg-background'
                    : 'border-destructive/50 bg-destructive/20 text-destructive hover:bg-destructive/30',
                )}
              >
                {media.micOn ? <Mic className="size-5" /> : <MicOff className="size-5" />}
              </button>
              <button
                type="button"
                onClick={() => void media.toggleCamera()}
                aria-pressed={media.cameraOn}
                aria-label={media.cameraOn ? 'Turn camera off' : 'Turn camera on'}
                className={cn(
                  'focus-visible:ring-ring/50 flex size-11 items-center justify-center rounded-full border backdrop-blur transition-colors outline-none focus-visible:ring-3',
                  media.cameraOn
                    ? 'border-border/70 bg-background/70 text-foreground hover:bg-background'
                    : 'border-destructive/50 bg-destructive/20 text-destructive hover:bg-destructive/30',
                )}
              >
                {media.cameraOn ? <Camera className="size-5" /> : <CameraOff className="size-5" />}
              </button>
            </div>
          </div>

          {media.notice && (
            <div
              role="status"
              className="border-warning/25 bg-warning/[0.06] flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs leading-relaxed text-foreground/85"
            >
              <CameraOff className="text-warning mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p className="flex-1">{media.notice}</p>
              <div className="flex shrink-0 items-center gap-1">
                {media.status === 'denied' && (
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => void media.requestPreview()}
                    className="text-foreground"
                  >
                    <RefreshCw data-icon="inline-start" />
                    Retry
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={media.dismissNotice}
                  aria-label="Dismiss media notice"
                  className="text-muted-foreground"
                >
                  <X />
                </Button>
              </div>
            </div>
          )}

          <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1 text-xs">
            <span className="inline-flex items-center gap-1.5">
              <MonitorSmartphone className="size-3.5" />
              Screen sharing
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="size-3.5" />
              Participant list
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Video className="size-3.5" />
              In-meeting chat
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Disc3 className="size-3.5" />
              Automatic recording
            </span>
          </div>
        </div>

        <Card className="border-border/70 bg-card/75 gap-5 px-5 py-6 backdrop-blur-sm sm:px-6">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <MeetingTypeBadge type={meeting.type} />
              {autoRecord ? (
                <Badge
                  variant="outline"
                  className="border-destructive/30 bg-destructive/10 text-destructive"
                >
                  <span aria-hidden="true" className="bg-destructive size-1.5 animate-pulse rounded-full" />
                  Auto-record on
                </Badge>
              ) : (
                <Badge variant="outline" className="text-muted-foreground border-border bg-muted/50">
                  <VideoOff />
                  Not recorded
                </Badge>
              )}
            </div>
            <h1 className="font-display text-2xl leading-tight font-semibold text-balance sm:text-[28px]">
              {meeting.title}
            </h1>
            <p className="text-muted-foreground text-sm">Hosted by {meeting.host}</p>
          </div>

          <div className="border-border/70 bg-background/40 flex flex-col gap-3 rounded-xl border p-4">
            <InfoRow icon={CalendarDays}>
              {formatDateLong(meeting.date)}
              <span className="text-muted-foreground block text-xs">
                {formatTime(meeting.date)}
              </span>
            </InfoRow>
            <InfoRow icon={isOnlineMeeting(meeting) ? MonitorSmartphone : MapPin}>
              {meetingLocationLabel(meeting)}
              <span className="text-muted-foreground block text-xs">
                {meetingLocationDetail(meeting)}
              </span>
            </InfoRow>
            <InfoRow icon={Users}>
              {meeting.participants.length} invited
              <span className="text-muted-foreground block truncate text-xs">
                {participantNames.join(', ')}
              </span>
            </InfoRow>
            {meeting.durationSec > 0 && (
              <InfoRow icon={Clock}>{Math.round(meeting.durationSec / 60)} min scheduled</InfoRow>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="lobby-name">Your name in this meeting</Label>
            <Input
              id="lobby-name"
              value={displayName}
              onChange={(event) => onDisplayNameChange(event.target.value)}
              placeholder="Enter your name"
              maxLength={48}
              autoComplete="name"
              className="h-10"
            />
          </div>

          {autoRecord ? (
            <div
              className={cn(
                'flex flex-col gap-3.5 rounded-xl border p-4 transition-colors',
                consentChecked
                  ? 'border-primary/35 bg-primary/[0.07]'
                  : 'border-warning/30 bg-warning/[0.05]',
              )}
            >
              <div className="flex items-start gap-3">
                <span className="bg-destructive/15 text-destructive mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg">
                  <Disc3 className="size-5" aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-1">
                  <h2 className="font-display text-[15px] font-semibold text-foreground">
                    This meeting is recorded automatically
                  </h2>
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    Recording keeps your meeting library complete. Here is exactly how it works:
                  </p>
                </div>
              </div>
              <ul className="text-foreground/80 flex flex-col gap-2 text-xs leading-relaxed">
                <li className="flex items-start gap-2">
                  <CircleCheck className="text-primary mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  Recording starts only after every required participant has consented.
                </li>
                <li className="flex items-start gap-2">
                  <CircleCheck className="text-primary mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  A recording indicator stays visible to everyone for the whole session.
                </li>
                <li className="flex items-start gap-2">
                  <CircleCheck className="text-primary mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  When the meeting ends, the recording is saved and MeetMind AI generates the
                  transcript, summary, decisions, and action items.
                </li>
              </ul>
              <label
                htmlFor="lobby-consent"
                className="border-border/70 bg-background/50 flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-sm leading-snug"
              >
                <Checkbox
                  id="lobby-consent"
                  checked={consentChecked}
                  onCheckedChange={(checked) => onConsentChange(Boolean(checked))}
                  aria-describedby="lobby-consent-hint"
                  className="mt-0.5"
                />
                <span className="text-foreground/90">
                  I consent to this meeting being recorded, transcribed, and summarized by
                  MeetMind AI.
                </span>
              </label>
              <p id="lobby-consent-hint" className="text-muted-foreground text-[11px] leading-relaxed">
                Consent is required to join this meeting. All {meeting.participants.length}{' '}
                participants will be asked to consent before recording begins.
              </p>
            </div>
          ) : (
            <div className="border-border/70 bg-muted/30 text-muted-foreground flex items-start gap-2.5 rounded-xl border p-3.5 text-xs leading-relaxed">
              <VideoOff className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                Automatic recording is off for this meeting. No recording, transcript, or AI
                report will be created.
              </span>
            </div>
          )}

          <Button size="lg" className="h-11 w-full text-[15px]" onClick={onJoin} disabled={!canJoin}>
            {joining ? (
              <>
                <Spinner />
                Joining meeting…
              </>
            ) : (
              <>
                <Video data-icon="inline-start" />
                Join meeting
              </>
            )}
          </Button>

          <div className="flex flex-col gap-2">
            <Button variant="outline" className="w-full" onClick={onCopyInvite}>
              <Copy data-icon="inline-start" />
              Copy invitation link
            </Button>
            <p className="text-muted-foreground text-center text-[11px] leading-relaxed">
              Meeting ID: <span className="font-mono">{meeting.roomCode}</span>
              {!canJoin && autoRecord && !consentChecked && displayName.trim()
                ? ' · Consent to recording is required before joining.'
                : ''}
            </p>
          </div>
        </Card>
      </main>
    </div>
  )
}

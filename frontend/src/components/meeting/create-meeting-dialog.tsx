import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  Check,
  CircleCheck,
  Copy,
  Link2,
  MapPin,
  MonitorSmartphone,
  Video,
  Zap,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import { PersonAvatar } from '@/components/shared/basics'
import { MEETING_TYPES, TEAM } from '@/data/mock-data'
import type { Meeting, MeetingLocation, MeetingLocationKind, MeetingType } from '@/data/types'
import { useMeetMind } from '@/store/meetmind-store'
import { inviteLink, meetingJoinPath } from '@/lib/meeting'
import { formatDateLong, formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

function pad(value: number) {
  return String(value).padStart(2, '0')
}

function localDateValue(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function nextSlot() {
  const slot = new Date()
  slot.setMinutes(0, 0, 0)
  slot.setHours(slot.getHours() + 1)
  if (slot.getHours() < 8) slot.setHours(9)
  return { date: localDateValue(slot), time: `${pad(slot.getHours())}:${pad(slot.getMinutes())}` }
}

function nowLocalISO() {
  const now = new Date()
  return `${localDateValue(now)}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
}

const TEAM_MEMBERS = Object.values(TEAM).filter(
  (person) => person.email?.endsWith('@northstar.app'),
)

export function CreateMeetingDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const navigate = useNavigate()
  const { profile, createMeeting } = useMeetMind()

  const [title, setTitle] = useState('')
  const [type, setType] = useState<MeetingType>('Product')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [locationKind, setLocationKind] = useState<MeetingLocationKind>('online')
  const [venueName, setVenueName] = useState('')
  const [address, setAddress] = useState('')
  const [autoRecord, setAutoRecord] = useState(true)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<'create' | 'instant' | null>(null)
  const [created, setCreated] = useState<Meeting | null>(null)

  const invitees = useMemo(
    () => TEAM_MEMBERS.filter((person) => person.name !== profile.name),
    [profile.name],
  )

  useEffect(() => {
    if (!open) return
    const slot = nextSlot()
    setTitle('')
    setType('Product')
    setDate(slot.date)
    setTime(slot.time)
    setLocationKind('online')
    setVenueName('')
    setAddress('')
    setAutoRecord(true)
    setSelectedIds(
      [TEAM.maya.id, TEAM.daniel.id].filter((id) => invitees.some((person) => person.id === id)),
    )
    setError(null)
    setBusy(null)
    setCreated(null)
  }, [open, invitees])

  function toggleParticipant(id: string) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  function clearError() {
    if (error) setError(null)
  }

  function buildLocation(): MeetingLocation {
    if (locationKind === 'venue') {
      return { kind: 'venue', venueName: venueName.trim(), address: address.trim() || undefined }
    }
    return { kind: 'online' }
  }

  function validate(instant: boolean) {
    if (!title.trim()) return 'Give your meeting a title so participants know what they are joining.'
    if (!instant) {
      if (!date || !time) return 'Choose a date and start time for the meeting.'
      if (new Date(`${date}T${time}:00`).getTime() < Date.now() - 60_000) {
        return 'Pick a start time in the future, or use “Start instant meeting” to begin now.'
      }
    }
    if (locationKind === 'venue' && !venueName.trim()) {
      return 'Add a venue name, or switch the location back to Online.'
    }
    return null
  }

  async function submit(instant: boolean) {
    const problem = validate(instant)
    if (problem) {
      setError(problem)
      return
    }
    setError(null)
    setBusy(instant ? 'instant' : 'create')
    try {
      const participants = invitees.filter((person) => selectedIds.includes(person.id))
      const meeting = await createMeeting({
        title: title.trim(),
        type,
        date: instant ? nowLocalISO() : `${date}T${time}:00`,
        location: instant ? { kind: 'online' } : buildLocation(),
        autoRecord,
        participants,
        instant,
      })
      if (instant) {
        onOpenChange(false)
        navigate(meetingJoinPath(meeting))
        return
      }
      setCreated(meeting)
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'We could not create the meeting. Please try again.',
      )
    } finally {
      setBusy(null)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void submit(false)
  }

  async function copyCreatedInvite() {
    if (!created) return
    const link = inviteLink(created)
    try {
      await navigator.clipboard.writeText(link)
      toast.success('Invitation link copied', {
        description: 'Share it with participants so they can join the lobby.',
      })
    } catch {
      toast.error('Couldn’t access the clipboard', { description: `Copy this link: ${link}` })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[560px]">
        {created ? (
          <>
            <DialogHeader className="border-border/70 shrink-0 border-b px-5 py-5 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="bg-success/12 text-success flex size-10 shrink-0 items-center justify-center rounded-xl">
                  <CircleCheck className="size-5" aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-1">
                  <DialogTitle className="font-display text-lg font-semibold">
                    Meeting ready to share
                  </DialogTitle>
                  <DialogDescription>
                    Everyone joins through this invitation link — unique to this meeting.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="scrollbar-thin flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 py-5 sm:px-6">
              <div className="border-border/70 bg-background/40 flex flex-col gap-3 rounded-xl border p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-muted text-muted-foreground rounded-md px-2 py-0.5 text-[11px] font-medium tracking-wide uppercase">
                    {created.type}
                  </span>
                  <span className="text-muted-foreground inline-flex items-center gap-1.5 text-xs">
                    <CalendarDays className="size-3.5" aria-hidden="true" />
                    {formatDateLong(created.date)} · {formatTime(created.date)}
                  </span>
                </div>
                <h3 className="font-display text-lg leading-snug font-semibold text-balance">
                  {created.title}
                </h3>
                <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                  <span className="inline-flex items-center gap-1.5">
                    {created.location?.kind === 'venue' ? (
                      <MapPin className="size-3.5" aria-hidden="true" />
                    ) : (
                      <MonitorSmartphone className="size-3.5" aria-hidden="true" />
                    )}
                    {created.location?.kind === 'venue'
                      ? `${created.location.venueName}${created.location.address ? ` · ${created.location.address}` : ''}`
                      : 'Online video room'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Video className="size-3.5" aria-hidden="true" />
                    {created.participants.length} participants invited
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="created-invite-link">Invitation link</Label>
                <div className="flex items-center gap-2">
                  <div className="border-input bg-input/20 flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border px-2.5">
                    <Link2 className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
                    <input
                      id="created-invite-link"
                      readOnly
                      value={inviteLink(created)}
                      onFocus={(event) => event.currentTarget.select()}
                      className="text-foreground w-full min-w-0 bg-transparent font-mono text-xs outline-none"
                    />
                  </div>
                  <Button variant="outline" size="lg" onClick={() => void copyCreatedInvite()}>
                    <Copy data-icon="inline-start" />
                    Copy
                  </Button>
                </div>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  {created.recording?.autoRecord
                    ? 'Automatic recording is on. Participants preview their camera and consent before recording can start.'
                    : 'Automatic recording is off for this meeting. No recording or AI report will be created.'}
                </p>
              </div>

              <ul className="text-muted-foreground flex flex-col gap-1.5 text-xs leading-relaxed">
                <li className="flex items-start gap-2">
                  <Check className="text-primary mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  Participants get a lobby with camera and microphone preview before joining.
                </li>
                <li className="flex items-start gap-2">
                  <Check className="text-primary mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  The meeting appears in your library as Scheduled until it finishes.
                </li>
              </ul>
            </div>

            <DialogFooter className="border-border/70 bg-muted/20 shrink-0 justify-between border-t px-5 py-4 sm:px-6">
              <Button variant="ghost" onClick={() => onOpenChange(false)}>
                Done
              </Button>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    onOpenChange(false)
                    navigate(`/app/meetings/${created.id}`)
                  }}
                >
                  View details
                </Button>
                <Button
                  onClick={() => {
                    onOpenChange(false)
                    navigate(meetingJoinPath(created))
                  }}
                >
                  <Video data-icon="inline-start" />
                  Start now
                  <ArrowRight data-icon="inline-end" />
                </Button>
              </div>
            </DialogFooter>
          </>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
            <DialogHeader className="border-border/70 shrink-0 border-b px-5 py-5 sm:px-6">
              <DialogTitle className="font-display text-lg font-semibold">New meeting</DialogTitle>
              <DialogDescription>
                Create a meeting room, invite participants with a unique link, and let MeetMind
                record and summarize it automatically.
              </DialogDescription>
            </DialogHeader>

            <div className="scrollbar-thin flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-5 sm:px-6">
              <div className="flex flex-col gap-2">
                <Label htmlFor="create-title">Meeting title</Label>
                <Input
                  id="create-title"
                  value={title}
                  onChange={(event) => {
                    setTitle(event.target.value)
                    clearError()
                  }}
                  placeholder="e.g. Q1 Launch Readiness Sync"
                  maxLength={80}
                  autoFocus
                  className="h-10"
                  aria-invalid={Boolean(error) && !title.trim()}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="create-type">Meeting type</Label>
                  <Select
                    items={MEETING_TYPES.map((item) => ({ value: item, label: item }))}
                    value={type}
                    onValueChange={(value) => setType((value as MeetingType | null) ?? 'Product')}
                  >
                    <SelectTrigger id="create-type" className="h-10 w-full">
                      <SelectValue placeholder="Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {MEETING_TYPES.map((item) => (
                          <SelectItem key={item} value={item}>
                            {item}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="create-date">Date</Label>
                  <Input
                    id="create-date"
                    type="date"
                    value={date}
                    onChange={(event) => {
                      setDate(event.target.value)
                      clearError()
                    }}
                    className="h-10"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="create-time">Start time</Label>
                  <Input
                    id="create-time"
                    type="time"
                    value={time}
                    onChange={(event) => {
                      setTime(event.target.value)
                      clearError()
                    }}
                    className="h-10"
                  />
                </div>
              </div>

              <fieldset className="flex flex-col gap-2">
                <legend className="text-sm leading-none font-medium">Location</legend>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      {
                        value: 'online' as const,
                        label: 'Online',
                        hint: 'MeetMind video room',
                        icon: MonitorSmartphone,
                      },
                      {
                        value: 'venue' as const,
                        label: 'In person',
                        hint: 'Custom venue',
                        icon: MapPin,
                      },
                    ]
                  ).map((option) => {
                    const active = locationKind === option.value
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => {
                          setLocationKind(option.value)
                          clearError()
                        }}
                        aria-pressed={active}
                        className={cn(
                          'focus-visible:ring-ring/50 flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors outline-none focus-visible:ring-3',
                          active
                            ? 'border-primary/50 bg-primary/10'
                            : 'border-border/70 bg-background/40 hover:border-border hover:bg-muted/40',
                        )}
                      >
                        <option.icon
                          className={cn('mt-0.5 size-4 shrink-0', active ? 'text-primary' : 'text-muted-foreground')}
                          aria-hidden="true"
                        />
                        <span className="flex flex-col gap-0.5">
                          <span className="text-sm font-medium text-foreground">{option.label}</span>
                          <span className="text-muted-foreground text-[11px]">{option.hint}</span>
                        </span>
                      </button>
                    )
                  })}
                </div>
                {locationKind === 'venue' && (
                  <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="create-venue">Venue name</Label>
                      <Input
                        id="create-venue"
                        value={venueName}
                        onChange={(event) => {
                          setVenueName(event.target.value)
                          clearError()
                        }}
                        placeholder="e.g. The Lancaster Room"
                        className="h-10"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="create-address">Address (optional)</Label>
                      <Input
                        id="create-address"
                        value={address}
                        onChange={(event) => {
                          setAddress(event.target.value)
                          clearError()
                        }}
                        placeholder="e.g. San Francisco, CA"
                        className="h-10"
                      />
                    </div>
                  </div>
                )}
              </fieldset>

              <div className="border-border/70 bg-background/40 flex items-start justify-between gap-4 rounded-xl border p-3.5">
                <div className="flex flex-col gap-1">
                  <Label htmlFor="create-auto-record" className="text-sm font-medium">
                    Automatic recording
                  </Label>
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    Starts only after required participants consent. The recording is saved
                    automatically when the meeting ends and turned into an AI report.
                  </p>
                </div>
                <Switch
                  id="create-auto-record"
                  checked={autoRecord}
                  onCheckedChange={(checked) => setAutoRecord(Boolean(checked))}
                  aria-describedby="create-auto-record-hint"
                />
                <span id="create-auto-record-hint" className="sr-only">
                  {autoRecord ? 'Automatic recording enabled' : 'Automatic recording disabled'}
                </span>
              </div>

              <fieldset className="flex flex-col gap-2">
                <legend className="text-sm leading-none font-medium">
                  Invite participants{' '}
                  <span className="text-muted-foreground font-normal">
                    ({selectedIds.length} selected)
                  </span>
                </legend>
                <div className="flex flex-wrap gap-2">
                  {invitees.map((person) => {
                    const selected = selectedIds.includes(person.id)
                    return (
                      <button
                        key={person.id}
                        type="button"
                        onClick={() => toggleParticipant(person.id)}
                        aria-pressed={selected}
                        className={cn(
                          'focus-visible:ring-ring/50 inline-flex items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-xs font-medium transition-colors outline-none focus-visible:ring-3',
                          selected
                            ? 'border-primary/50 bg-primary/12 text-foreground'
                            : 'border-border/70 bg-background/40 text-muted-foreground hover:border-border hover:text-foreground',
                        )}
                      >
                        <PersonAvatar name={person.name} size="xs" />
                        {person.name}
                        {selected && <Check className="text-primary size-3" aria-hidden="true" />}
                      </button>
                    )
                  })}
                </div>
                <p className="text-muted-foreground text-[11px]">
                  You will host this meeting as {profile.name}.
                </p>
              </fieldset>

              {error && (
                <p
                  role="alert"
                  className="bg-destructive/10 border-destructive/25 text-destructive sticky bottom-0 z-10 rounded-lg border px-3 py-2 text-xs leading-relaxed shadow-sm backdrop-blur-md"
                >
                  {error}
                </p>
              )}
            </div>

            <DialogFooter className="border-border/70 bg-muted/20 shrink-0 justify-between gap-2 border-t px-5 py-4 sm:px-6">
              <Button
                type="button"
                variant="ghost"
                onClick={() => void submit(true)}
                disabled={busy !== null}
                className="text-muted-foreground"
              >
                {busy === 'instant' ? <Spinner /> : <Zap data-icon="inline-start" />}
                Start instant meeting
              </Button>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={busy !== null}>
                  {busy === 'create' && <Spinner />}
                  <CalendarDays data-icon="inline-start" />
                  Create meeting
                </Button>
              </div>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Camera,
  CircleAlert,
  Link2,
  MonitorSmartphone,
  ShieldCheck,
  Video,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { Spinner } from '@/components/ui/spinner'
import { PageHeader } from '@/components/shared/basics'
import { useMeetMind } from '@/store/meetmind-store'
import { extractRoomCode, meetingJoinPath } from '@/lib/meeting'

const LOBBY_STEPS = [
  {
    icon: ShieldCheck,
    title: 'Consent when recorded',
    description: 'Recorded meetings explain automatic recording and ask for consent before you join.',
  },
  {
    icon: Camera,
    title: 'Preview camera and microphone',
    description: 'Check how you look and sound, then toggle either device before entering.',
  },
  {
    icon: Video,
    title: 'Join the room',
    description: 'See the video grid, participants, chat, screen sharing, and the recording indicator.',
  },
]

export function JoinPage() {
  const navigate = useNavigate()
  const { resolveRoom } = useMeetMind()
  const [value, setValue] = useState('')
  const [isChecking, setIsChecking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const code = extractRoomCode(value)
    if (!code) {
      setError('Enter an invitation link or meeting code to continue.')
      return
    }
    setError(null)
    setIsChecking(true)
    try {
      const meeting = await resolveRoom(code)
      if (!meeting) {
        setError(
          'We couldn’t find a meeting for that link or code. Double-check it with the host, then try again.',
        )
        return
      }
      navigate(meetingJoinPath(meeting))
    } catch {
      setError('Something went wrong while looking up that meeting. Please try again.')
    } finally {
      setIsChecking(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Video meetings"
        title="Join a meeting"
        description="Paste the invitation link you received or enter the meeting code. You’ll land in the lobby before joining the room."
        actions={
          <Button render={<Link to="/app/meetings?new=1" />}>
            <Video data-icon="inline-start" />
            New meeting
          </Button>
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Card className="gap-5 px-5 py-6 sm:px-6">
          <div className="flex flex-col gap-1.5">
            <h2 className="font-display text-lg font-semibold">Have an invitation?</h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Invitation links look like{' '}
              <span className="text-foreground/80 font-mono text-xs">…/meet/mnm-q1rd-26</span>. You
              can also paste just the meeting code.
            </p>
          </div>

          <form onSubmit={(event) => void handleSubmit(event)} noValidate className="flex flex-col gap-3">
            <label htmlFor="join-link" className="sr-only">
              Invitation link or meeting code
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <InputGroup className="h-11 flex-1">
                <InputGroupAddon>
                  <Link2 className="size-4" />
                </InputGroupAddon>
                <InputGroupInput
                  id="join-link"
                  value={value}
                  onChange={(event) => {
                    setValue(event.target.value)
                    if (error) setError(null)
                  }}
                  placeholder="Paste invitation link or meeting code"
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'join-error' : undefined}
                />
                {value && (
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton
                      size="icon-xs"
                      onClick={() => {
                        setValue('')
                        setError(null)
                      }}
                      aria-label="Clear invitation link"
                    >
                      <X />
                    </InputGroupButton>
                  </InputGroupAddon>
                )}
              </InputGroup>
              <Button type="submit" size="lg" className="h-11 sm:w-32" disabled={isChecking}>
                {isChecking ? <Spinner /> : null}
                {isChecking ? 'Checking…' : 'Continue'}
                {!isChecking && <ArrowRight data-icon="inline-end" />}
              </Button>
            </div>
            {error && (
              <p
                id="join-error"
                role="alert"
                className="bg-destructive/10 border-destructive/25 text-destructive flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs leading-relaxed"
              >
                <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                {error}
              </p>
            )}
            <p className="text-muted-foreground text-xs leading-relaxed">
              Joining a recorded meeting? You&apos;ll review the recording notice and consent before
              entering the room.
            </p>
          </form>

          <div className="border-border/70 border-t pt-5">
            <h3 className="text-muted-foreground text-[11px] font-semibold tracking-[0.14em] uppercase">
              What happens next
            </h3>
            <ol className="mt-4 flex flex-col gap-4">
              {[
                { ...LOBBY_STEPS[0], label: 'Lobby' },
                { ...LOBBY_STEPS[1], label: 'Lobby' },
                { ...LOBBY_STEPS[2], label: 'Room' },
              ].map((step, index) => (
                <li key={step.title} className="flex items-start gap-3">
                  <span className="bg-primary/12 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg">
                    <step.icon className="size-4" aria-hidden="true" />
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-foreground flex flex-wrap items-center gap-2 text-sm font-medium">
                      <span className="text-muted-foreground font-mono text-[11px]">
                        0{index + 1}
                      </span>
                      {step.title}
                      <span className="bg-muted text-muted-foreground rounded px-1.5 py-0.5 text-[10px] font-medium tracking-wide uppercase">
                        {step.label}
                      </span>
                    </span>
                    <span className="text-muted-foreground text-xs leading-relaxed">
                      {step.description}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="from-primary/12 gap-4 overflow-hidden bg-gradient-to-br via-card to-card px-5 py-5">
            <span className="bg-primary/15 text-primary flex size-10 items-center justify-center rounded-xl">
              <Video className="size-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-1.5">
              <h2 className="font-display text-base font-semibold">Hosting instead?</h2>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Create a meeting room with automatic recording and a unique invitation link.
              </p>
            </div>
            <Button className="w-full" render={<Link to="/app/meetings?new=1" />}>
              <Video data-icon="inline-start" />
              Create a meeting
            </Button>
          </Card>

          <Card className="gap-4 px-5 py-5">
            <div className="flex items-center gap-2">
              <MonitorSmartphone className="text-primary size-4" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold">Try a demo room</h2>
            </div>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Open a scheduled workspace meeting to see the lobby, recording consent, live room, and
              automatic report end to end.
            </p>
            <Button variant="outline" className="w-full" render={<Link to="/meet/mnm-launch-01" />}>
              Open demo meeting
              <ArrowRight data-icon="inline-end" />
            </Button>
            <p className="text-muted-foreground text-center text-[11px]">
              Scheduled for Dec 29 · Q1 Launch Readiness Sync
            </p>
          </Card>
        </div>
      </div>
    </div>
  )
}

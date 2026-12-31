import { CircleCheck, CircleX, Loader2, Mic, MicOff } from 'lucide-react'
import { Progress } from '@/components/ui/progress'
import { PersonAvatar } from '@/components/shared/basics'
import { cn } from '@/lib/utils'
import type { RecordingConsent } from '@/data/types'
import type { RoomParticipant } from './types'

export function ParticipantsPanel({
  participants,
  consents,
  autoRecord,
  recordingState,
  className,
}: {
  participants: RoomParticipant[]
  consents: RecordingConsent[]
  autoRecord: boolean
  recordingState: 'off' | 'waiting' | 'recording'
  className?: string
}) {
  const required = consents.filter((entry) => entry.required)
  const granted = required.filter((entry) => entry.status === 'granted').length
  const consentByName = new Map(consents.map((entry) => [entry.name, entry]))

  return (
    <div className={cn('scrollbar-thin flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4', className)}>
      {autoRecord && (
        <div
          className={cn(
            'flex flex-col gap-2.5 rounded-xl border p-3.5',
            recordingState === 'recording'
              ? 'border-destructive/30 bg-destructive/[0.07]'
              : 'border-warning/25 bg-warning/[0.06]',
          )}
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-foreground font-medium">
              {recordingState === 'recording' ? 'Recording is active' : 'Waiting for consent'}
            </span>
            <span className="text-muted-foreground tabular-nums">
              {granted}/{required.length}
            </span>
          </div>
          <Progress
            value={required.length ? (granted / required.length) * 100 : 0}
            className="gap-0 [&_[data-slot=progress-track]]:h-1.5"
            aria-label="Recording consent progress"
          />
          <p className="text-muted-foreground text-[11px] leading-relaxed">
            {recordingState === 'recording'
              ? 'All required participants consented. The recording is saved automatically when the meeting ends.'
              : 'Automatic recording starts only after every required participant consents.'}
          </p>
        </div>
      )}

      <div>
        <p className="text-muted-foreground px-1 pb-2 text-[11px] font-semibold tracking-[0.12em] uppercase">
          In this meeting · {participants.length}
        </p>
        <ul className="flex flex-col gap-1">
          {participants.map((participant) => {
            const consent = consentByName.get(participant.name)
            return (
              <li
                key={participant.id}
                className="hover:bg-muted/40 flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors"
              >
                <PersonAvatar name={participant.name} size="md" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                    <span className="truncate">
                      {participant.name}
                      {participant.isLocal ? ' (You)' : ''}
                    </span>
                    {participant.isHost && (
                      <span className="bg-warning/15 text-warning rounded px-1.5 py-0.5 text-[10px] font-semibold">
                        Host
                      </span>
                    )}
                  </span>
                  <span className="text-muted-foreground truncate text-xs">{participant.role}</span>
                </div>
                {autoRecord && consent && (
                  <span
                    className="flex items-center gap-1 text-[11px]"
                    title={
                      consent.status === 'granted'
                        ? 'Recording consent granted'
                        : consent.status === 'declined'
                          ? 'Recording consent declined'
                          : 'Waiting for recording consent'
                    }
                  >
                    {consent.status === 'granted' ? (
                      <CircleCheck className="text-success size-4" aria-label="Consented to recording" />
                    ) : consent.status === 'declined' ? (
                      <CircleX className="text-destructive size-4" aria-label="Declined recording" />
                    ) : (
                      <Loader2 className="text-warning size-4 animate-spin" aria-label="Awaiting recording consent" />
                    )}
                  </span>
                )}
                <span className="text-muted-foreground">
                  {participant.micOn ? (
                    <Mic className="size-4" aria-label="Microphone on" />
                  ) : (
                    <MicOff className="text-destructive size-4" aria-label="Muted" />
                  )}
                </span>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

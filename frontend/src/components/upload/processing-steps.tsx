import { AudioLines, CircleCheck, FileText, ScanSearch, UploadCloud } from 'lucide-react'
import { Progress } from '@/components/ui/progress'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'
import type { UploadProgress, UploadStage } from '@/data/types'

const STAGES: {
  key: UploadStage
  label: string
  description: string
  icon: typeof UploadCloud
}[] = [
  {
    key: 'uploading',
    label: 'Uploading',
    description: 'Securing your file and preparing it for transcription',
    icon: UploadCloud,
  },
  {
    key: 'transcribing',
    label: 'Transcribing',
    description: 'Detecting speakers and timestamping every line',
    icon: AudioLines,
  },
  {
    key: 'analyzing',
    label: 'Analyzing',
    description: 'Extracting topics, decisions, and commitments',
    icon: ScanSearch,
  },
  {
    key: 'generating',
    label: 'Generating Summary',
    description: 'Writing the summary and key points',
    icon: FileText,
  },
  {
    key: 'completed',
    label: 'Completed',
    description: 'Your meeting memory is ready',
    icon: CircleCheck,
  },
]

export function ProcessingSteps({ progress }: { progress: UploadProgress | null }) {
  const activeIndex = STAGES.findIndex((stage) => stage.key === (progress?.stage ?? 'uploading'))

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2.5">
        <div className="flex items-end justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-medium text-foreground">
              {STAGES[activeIndex]?.label ?? 'Uploading'}
              {progress && progress.stage !== 'completed' ? '…' : ''}
            </span>
            <span className="text-xs text-muted-foreground">
              Usually under three minutes for a one-hour recording.
            </span>
          </div>
          <span className="font-display text-2xl font-semibold text-foreground tabular-nums">
            {progress?.percent ?? 0}%
          </span>
        </div>
        <Progress
          value={progress?.percent ?? 0}
          className="gap-0 [&_[data-slot=progress-track]]:h-2"
          aria-label="Meeting processing progress"
        />
      </div>

      <ol className="flex flex-col gap-1">
        {STAGES.map((stage, index) => {
          const status =
            index < activeIndex ? 'done' : index === activeIndex ? 'active' : 'pending'
          const Icon = stage.icon
          return (
            <li
              key={stage.key}
              className={cn(
                'flex items-start gap-3 rounded-xl px-3 py-3 transition-colors',
                status === 'active' && 'bg-primary/[0.07] ring-1 ring-primary/20',
              )}
            >
              <span
                className={cn(
                  'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors',
                  status === 'done' && 'bg-success/15 text-success',
                  status === 'active' && 'bg-primary/15 text-primary',
                  status === 'pending' && 'bg-muted text-muted-foreground/70',
                )}
              >
                {status === 'active' && progress?.stage !== 'completed' ? (
                  <Spinner className="size-4" />
                ) : status === 'done' || progress?.stage === 'completed' ? (
                  <CircleCheck className="size-4" />
                ) : (
                  <Icon className="size-4" />
                )}
              </span>
              <div className="flex flex-col gap-0.5">
                <span
                  className={cn(
                    'text-sm font-medium',
                    status === 'pending' ? 'text-muted-foreground' : 'text-foreground',
                  )}
                >
                  {stage.label}
                </span>
                <span className="text-xs leading-relaxed text-muted-foreground">
                  {stage.description}
                </span>
              </div>
              {status === 'done' && (
                <span className="ml-auto self-center text-xs font-medium text-success">Done</span>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

import {
  CalendarClock,
  CircleCheck,
  CircleDashed,
  FileCheck2,
  FileX2,
  Loader2,
  Sparkles,
  TriangleAlert,
  VideoOff,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { AiStatus, RecordingStatus } from '@/data/types'

export function RecordingStatusBadge({
  status,
  className,
}: {
  status: RecordingStatus
  className?: string
}) {
  if (status === 'available') {
    return (
      <Badge variant="outline" className={cn('border-success/25 bg-success/10 text-success', className)}>
        <CircleCheck />
        Recording saved
      </Badge>
    )
  }
  if (status === 'scheduled') {
    return (
      <Badge variant="outline" className={cn('border-primary/30 bg-primary/10 text-primary', className)}>
        <CalendarClock />
        Auto-record on
      </Badge>
    )
  }
  if (status === 'recording') {
    return (
      <Badge variant="outline" className={cn('border-destructive/35 bg-destructive/10 text-destructive', className)}>
        <span aria-hidden="true" className="size-1.5 animate-pulse rounded-full bg-destructive" />
        Recording
      </Badge>
    )
  }
  if (status === 'processing') {
    return (
      <Badge variant="outline" className={cn('border-primary/30 bg-primary/10 text-primary', className)}>
        <Loader2 className="animate-spin" />
        Saving recording
      </Badge>
    )
  }
  if (status === 'failed') {
    return (
      <Badge variant="outline" className={cn('border-destructive/30 bg-destructive/10 text-destructive', className)}>
        <TriangleAlert />
        Recording failed
      </Badge>
    )
  }
  return (
    <Badge variant="outline" className={cn('border-border bg-muted/50 text-muted-foreground', className)}>
      <VideoOff />
      Not recorded
    </Badge>
  )
}

export function AiStatusBadge({ status, className }: { status: AiStatus; className?: string }) {
  if (status === 'ready') {
    return (
      <Badge variant="outline" className={cn('border-primary/30 bg-primary/10 text-primary', className)}>
        <Sparkles />
        AI report ready
      </Badge>
    )
  }
  if (status === 'processing' || status === 'queued') {
    return (
      <Badge variant="outline" className={cn('border-primary/30 bg-primary/10 text-primary', className)}>
        <Loader2 className="animate-spin" />
        {status === 'processing' ? 'AI processing' : 'AI queued'}
      </Badge>
    )
  }
  if (status === 'failed') {
    return (
      <Badge variant="outline" className={cn('border-destructive/30 bg-destructive/10 text-destructive', className)}>
        <TriangleAlert />
        AI failed
      </Badge>
    )
  }
  return (
    <Badge variant="outline" className={cn('border-border bg-muted/50 text-muted-foreground', className)}>
      <CircleDashed />
      AI not started
    </Badge>
  )
}

export function SummaryAvailabilityBadge({
  available,
  className,
}: {
  available: boolean
  className?: string
}) {
  return available ? (
    <Badge variant="outline" className={cn('border-success/25 bg-success/10 text-success', className)}>
      <FileCheck2 />
      Summary ready
    </Badge>
  ) : (
    <Badge variant="outline" className={cn('border-border bg-muted/50 text-muted-foreground', className)}>
      <FileX2 />
      No summary yet
    </Badge>
  )
}

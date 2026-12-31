import type { ReactNode } from 'react'
import { CalendarClock, CircleAlert, CircleCheck, Loader2, TriangleAlert } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { initialsOf } from '@/lib/format'
import type { MeetingStatus } from '@/data/types'

const AVATAR_TONES = [
  'bg-primary/20 text-primary',
  'bg-chart-2/25 text-chart-2',
  'bg-chart-3/20 text-chart-3',
  'bg-success/20 text-success',
  'bg-warning/20 text-warning',
]

function toneFor(name: string) {
  const sum = name.split('').reduce((total, char) => total + char.charCodeAt(0), 0)
  return AVATAR_TONES[sum % AVATAR_TONES.length]
}

export function PersonAvatar({
  name,
  size = 'md',
  className,
}: {
  name: string
  size?: 'xs' | 'sm' | 'md' | 'lg'
  className?: string
}) {
  const sizeClass = {
    xs: 'size-5 text-[9px]',
    sm: 'size-7 text-[10px]',
    md: 'size-8 text-xs',
    lg: 'size-11 text-sm',
  }[size]

  return (
    <Avatar className={cn(sizeClass, className)}>
      <AvatarFallback className={cn('font-semibold', toneFor(name))}>
        {initialsOf(name)}
      </AvatarFallback>
    </Avatar>
  )
}

export function AvatarStack({
  names,
  max = 3,
  size = 'sm',
}: {
  names: string[]
  max?: number
  size?: 'xs' | 'sm' | 'md'
}) {
  const visible = names.slice(0, max)
  const remaining = names.length - visible.length
  return (
    <div className="flex items-center" aria-label={`Participants: ${names.join(', ')}`}>
      {visible.map((name, index) => (
        <PersonAvatar
          key={name}
          name={name}
          size={size}
          className={cn('ring-2 ring-card', index > 0 && '-ml-1.5')}
        />
      ))}
      {remaining > 0 && (
        <span
          className={cn(
            'relative inline-flex size-7 items-center justify-center rounded-full bg-muted text-[10px] font-medium text-muted-foreground ring-2 ring-card',
            visible.length > 0 && '-ml-1.5',
          )}
        >
          +{remaining}
        </span>
      )}
    </div>
  )
}

export function StatusBadge({ status, className }: { status: MeetingStatus; className?: string }) {
  if (status === 'scheduled') {
    return (
      <Badge variant="outline" className={cn('border-border bg-muted/60 text-muted-foreground', className)}>
        <CalendarClock />
        Scheduled
      </Badge>
    )
  }
  if (status === 'live') {
    return (
      <Badge variant="outline" className={cn('border-destructive/35 bg-destructive/10 text-destructive', className)}>
        <span aria-hidden="true" className="size-1.5 animate-pulse rounded-full bg-destructive" />
        Live
      </Badge>
    )
  }
  if (status === 'completed') {
    return (
      <Badge variant="outline" className={cn('border-success/25 bg-success/10 text-success', className)}>
        <CircleCheck />
        Completed
      </Badge>
    )
  }
  if (status === 'processing') {
    return (
      <Badge variant="outline" className={cn('border-primary/30 bg-primary/10 text-primary', className)}>
        <Loader2 className="animate-spin" />
        Processing
      </Badge>
    )
  }
  return (
    <Badge variant="outline" className={cn('border-destructive/30 bg-destructive/10 text-destructive', className)}>
      <CircleAlert />
      Failed
    </Badge>
  )
}

export function MeetingTypeBadge({
  type,
  className,
}: {
  type: string
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase',
        className,
      )}
    >
      {type}
    </span>
  )
}

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: string
  description?: string
  actions?: ReactNode
  eyebrow?: string
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-1.5">
        {eyebrow && (
          <span className="text-xs font-medium tracking-[0.14em] text-primary uppercase">
            {eyebrow}
          </span>
        )}
        <h1 className="text-2xl font-semibold text-balance text-foreground sm:text-3xl">{title}</h1>
        {description && (
          <p className="max-w-2xl text-sm leading-relaxed text-pretty text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}

export function ErrorState({
  title = 'Something went wrong',
  description,
  onRetry,
  className,
}: {
  title?: string
  description: string
  onRetry?: () => void
  className?: string
}) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/25 bg-destructive/5 px-6 py-10 text-center',
        className,
      )}
    >
      <span className="flex size-10 items-center justify-center rounded-full bg-destructive/15 text-destructive">
        <TriangleAlert className="size-5" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="font-medium text-foreground">{title}</p>
        <p className="max-w-md text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}

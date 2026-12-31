import type { ReactNode } from 'react'
import { TrendingUp } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  trend,
  footer,
}: {
  label: string
  value: ReactNode
  icon: typeof TrendingUp
  hint?: string
  trend?: string
  footer?: ReactNode
}) {
  return (
    <Card className="gap-3 px-5 py-5">
      <div className="flex items-start justify-between gap-3">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary ring-1 ring-primary/20">
          <Icon className="size-[18px]" />
        </span>
      </div>
      <div className="flex items-end gap-2">
        <span className="font-display text-3xl leading-none font-semibold tracking-tight text-foreground tabular-nums">
          {value}
        </span>
        {trend && (
          <span className={cn('mb-0.5 inline-flex items-center gap-1 text-xs font-medium text-success')}>
            <TrendingUp className="size-3.5" />
            {trend}
          </span>
        )}
      </div>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      {footer}
    </Card>
  )
}

export function StatCardSkeleton() {
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-card px-5 py-5 ring-1 ring-foreground/10">
      <div className="flex items-start justify-between">
        <div className="animate-shimmer h-4 w-24 rounded-md" />
        <div className="animate-shimmer size-9 rounded-lg" />
      </div>
      <div className="animate-shimmer h-8 w-20 rounded-md" />
      <div className="animate-shimmer h-3 w-32 rounded-md" />
    </div>
  )
}

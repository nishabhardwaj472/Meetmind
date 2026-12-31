import { cn } from '@/lib/utils'

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'relative inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-chart-2 shadow-[0_6px_20px_-8px_var(--primary)]',
        className,
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" fill="none" className="size-5">
        <path
          d="M5 12v2.5M9 8.5v7M13 5.5v13M17 9.5v7M21 11v4"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          className="text-primary-foreground"
        />
      </svg>
    </span>
  )
}

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      {!compact && (
        <span className="font-display text-[17px] font-semibold tracking-tight text-foreground">
          MeetMind
        </span>
      )}
    </span>
  )
}

export function Waveform({
  bars = 28,
  className,
  animated = true,
}: {
  bars?: number
  className?: string
  animated?: boolean
}) {
  const heights = Array.from({ length: bars }, (_, index) => {
    const wave = Math.sin(index * 0.9) * 0.35 + Math.cos(index * 0.45) * 0.25
    return Math.round(30 + Math.abs(wave) * 65)
  })

  return (
    <div className={cn('flex h-10 items-center gap-[3px]', className)} aria-hidden="true">
      {heights.map((height, index) => (
        <span
          key={index}
          className={cn(
            'w-[3px] shrink-0 rounded-full bg-gradient-to-t from-chart-2 to-chart-3',
            animated && 'animate-wave',
          )}
          style={{
            height: `${height}%`,
            animationDelay: `${(index % 7) * 0.12}s`,
            animationDuration: `${1.4 + (index % 5) * 0.18}s`,
          }}
        />
      ))}
    </div>
  )
}

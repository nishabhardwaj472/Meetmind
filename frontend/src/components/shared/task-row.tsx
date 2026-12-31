import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays } from 'lucide-react'
import { toast } from 'sonner'
import { Checkbox } from '@/components/ui/checkbox'
import { PersonAvatar } from '@/components/shared/basics'
import { cn } from '@/lib/utils'
import { formatDate, isOverdue } from '@/lib/format'
import type { ActionItem } from '@/data/types'

const PRIORITY_DOT = {
  high: 'bg-destructive',
  medium: 'bg-warning',
  low: 'bg-muted-foreground',
} as const

export function TaskRow({
  task,
  onToggle,
  showMeetingLink = true,
  compact = false,
}: {
  task: ActionItem
  onToggle: (id: string, completed: boolean) => Promise<void>
  showMeetingLink?: boolean
  compact?: boolean
}) {
  const [pending, setPending] = useState(false)
  const overdue = !task.completed && isOverdue(task.dueDate)

  async function handleToggle(checked: boolean) {
    setPending(true)
    try {
      await onToggle(task.id, checked)
      toast.success(checked ? 'Action item completed' : 'Action item reopened', {
        description: task.title.length > 64 ? `${task.title.slice(0, 64)}…` : task.title,
      })
    } catch {
      toast.error('Could not update that action item', {
        description: 'Please try again in a moment.',
      })
    } finally {
      setPending(false)
    }
  }

  return (
    <li
      className={cn(
        'group flex items-start gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-muted/40',
        compact ? 'py-2.5' : 'py-3.5',
      )}
    >
      <Checkbox
        checked={task.completed}
        disabled={pending}
        onCheckedChange={(checked) => void handleToggle(Boolean(checked))}
        aria-label={task.completed ? `Reopen: ${task.title}` : `Complete: ${task.title}`}
        className="mt-0.5"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p
          className={cn(
            'text-sm leading-snug font-medium text-pretty text-foreground transition-all',
            task.completed && 'text-muted-foreground line-through',
          )}
        >
          {task.title}
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <PersonAvatar name={task.assignee} size="xs" />
            {task.assignee}
          </span>
          <span
            className={cn(
              'inline-flex items-center gap-1.5',
              overdue && 'font-medium text-destructive',
              task.completed && 'line-through',
            )}
          >
            <CalendarDays className="size-3.5" />
            {overdue ? 'Overdue · ' : task.completed ? 'Completed · ' : 'Due '}
            {formatDate(task.dueDate, { year: undefined })}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className={cn('size-1.5 rounded-full', PRIORITY_DOT[task.priority])} />
            {task.priority === 'high' ? 'High priority' : task.priority === 'medium' ? 'Medium' : 'Low'}
          </span>
        </div>
        {showMeetingLink && (
          <Link
            to={`/app/meetings/${task.meetingId}`}
            className="w-fit text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
          >
            From “{task.meetingTitle}”
          </Link>
        )}
      </div>
    </li>
  )
}

export function TaskListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-4">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-start gap-3 px-2">
          <div className="animate-shimmer mt-0.5 size-4 rounded" />
          <div className="flex w-full flex-col gap-2">
            <div className="animate-shimmer h-4 w-2/3 rounded-md" />
            <div className="animate-shimmer h-3 w-1/2 rounded-md" />
          </div>
        </div>
      ))}
    </div>
  )
}

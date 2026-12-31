import { Link } from 'react-router-dom'
import { CheckCircle2, ListChecks } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Progress } from '@/components/ui/progress'
import { ErrorState } from '@/components/shared/basics'
import { TaskListSkeleton, TaskRow } from '@/components/shared/task-row'
import { isOverdue } from '@/lib/format'
import type { ActionItem, Meeting } from '@/data/types'

export function ActionsPanel({
  meeting,
  tasks,
  isLoading,
  error,
  onRetry,
  onToggle,
}: {
  meeting: Meeting
  tasks: ActionItem[]
  isLoading: boolean
  error: string | null
  onRetry: () => void
  onToggle: (id: string, completed: boolean) => Promise<void>
}) {
  const completed = tasks.filter((task) => task.completed).length
  const overdue = tasks.filter((task) => !task.completed && isOverdue(task.dueDate)).length
  const progress = tasks.length ? (completed / tasks.length) * 100 : 0

  return (
    <div className="flex flex-col gap-5">
      <div className="border-border/70 bg-background/40 flex flex-col gap-3 rounded-xl border p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm">
            <ListChecks className="text-primary size-4" aria-hidden="true" />
            <span className="font-medium text-foreground">
              {completed} of {tasks.length} complete
            </span>
          </div>
          {overdue > 0 && (
            <Badge variant="outline" className="border-destructive/30 bg-destructive/10 text-destructive">
              {overdue} overdue
            </Badge>
          )}
        </div>
        <Progress value={progress} className="gap-0 [&_[data-slot=progress-track]]:h-2" />
      </div>

      {isLoading ? (
        <TaskListSkeleton rows={3} />
      ) : error ? (
        <ErrorState description={error} onRetry={onRetry} />
      ) : tasks.length === 0 ? (
        <Empty className="border-border border border-dashed py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CheckCircle2 />
            </EmptyMedia>
            <EmptyTitle>No action items in this meeting</EmptyTitle>
            <EmptyDescription>
              {meeting.status === 'scheduled'
                ? 'Action items are extracted automatically after the meeting ends and the AI report is generated.'
                : `MeetMind didn’t find any commitments in “${meeting.title}”. Nothing to follow up on from this conversation.`}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" render={<Link to="/app/action-items" />}>
              View all action items
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <ul className="-mx-2 flex flex-col divide-y divide-border/60">
          {tasks.map((task) => (
            <TaskRow key={task.id} task={task} onToggle={onToggle} showMeetingLink={false} />
          ))}
        </ul>
      )}
    </div>
  )
}

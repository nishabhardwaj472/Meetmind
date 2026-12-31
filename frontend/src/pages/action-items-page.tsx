import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarClock,
  CircleCheck,
  CircleDashed,
  ListChecks,
  Search,
  Sparkles,
  TriangleAlert,
  UserRound,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { ErrorState, PageHeader } from '@/components/shared/basics'
import { TaskListSkeleton, TaskRow } from '@/components/shared/task-row'
import { useMeetMind } from '@/store/meetmind-store'
import { isOverdue } from '@/lib/format'

type TaskFilter = 'all' | 'pending' | 'completed' | 'overdue'

export function ActionItemsPage() {
  const { tasks, isLoadingTasks, tasksError, refreshTasks, toggleTask } = useMeetMind()
  const [filter, setFilter] = useState<TaskFilter>('all')
  const [query, setQuery] = useState('')
  const [assignee, setAssignee] = useState('all')

  const counts = useMemo(() => {
    const overdue = tasks.filter((task) => !task.completed && isOverdue(task.dueDate)).length
    const completed = tasks.filter((task) => task.completed).length
    const pending = tasks.length - completed
    return { all: tasks.length, pending, completed, overdue }
  }, [tasks])

  const assigneeOptions = useMemo(() => {
    const names = Array.from(new Set(tasks.map((task) => task.assignee))).sort()
    return [
      { value: 'all', label: 'All assignees' },
      ...names.map((name) => ({ value: name, label: name })),
    ]
  }, [tasks])

  const filteredTasks = useMemo(() => {
    const cleanQuery = query.trim().toLowerCase()
    const list = tasks.filter((task) => {
      if (filter === 'pending' && task.completed) return false
      if (filter === 'completed' && !task.completed) return false
      if (filter === 'overdue' && (task.completed || !isOverdue(task.dueDate))) return false
      if (assignee !== 'all' && task.assignee !== assignee) return false
      if (cleanQuery) {
        const haystack = `${task.title} ${task.assignee} ${task.meetingTitle}`.toLowerCase()
        if (!haystack.includes(cleanQuery)) return false
      }
      return true
    })

    return [...list].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1
      if (!a.completed) return a.dueDate.localeCompare(b.dueDate)
      return b.dueDate.localeCompare(a.dueDate)
    })
  }, [tasks, filter, query, assignee])

  const hasActiveFilters = filter !== 'all' || query.trim().length > 0 || assignee !== 'all'

  function clearFilters() {
    setFilter('all')
    setQuery('')
    setAssignee('all')
  }

  const filterItems: { value: TaskFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'pending', label: 'Pending' },
    { value: 'completed', label: 'Completed' },
    { value: 'overdue', label: 'Overdue' },
  ]

  const emptyCopy: Record<TaskFilter, { title: string; description: string }> = {
    all: {
      title: 'No action items yet',
      description: 'Upload a meeting and MeetMind will pull out every commitment with an owner and due date.',
    },
    pending: {
      title: 'Nothing pending',
      description: 'Every action item has been completed. Nice work — check back after your next meeting.',
    },
    completed: {
      title: 'No completed items yet',
      description: 'Tick off an action item and it will appear here as part of your team’s follow-through.',
    },
    overdue: {
      title: 'Nothing overdue',
      description: 'Your team is on top of every commitment. Overdue items will show up here if due dates pass.',
    },
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Follow-through"
        title="Action items"
        description="Every commitment made in your meetings, with who owns it, when it’s due, and exactly where it was said."
        actions={
          <Button
            variant="outline"
            render={
              <Link to={`/app/assistant?q=${encodeURIComponent('What tasks were assigned to me?')}`} />
            }
          >
            <Sparkles data-icon="inline-start" />
            Ask about my tasks
          </Button>
        }
      />

      <section aria-label="Action item summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryTile icon={ListChecks} label="All tasks" value={counts.all} />
        <SummaryTile icon={CircleDashed} label="Pending" value={counts.pending} />
        <SummaryTile icon={CircleCheck} label="Completed" value={counts.completed} />
        <SummaryTile
          icon={TriangleAlert}
          label="Overdue"
          value={counts.overdue}
          tone={counts.overdue > 0 ? 'destructive' : 'default'}
        />
      </section>

      <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card/50 p-3">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <ToggleGroup
            value={[filter]}
            onValueChange={(value) => {
              const next = value[0] as TaskFilter | undefined
              if (next) setFilter(next)
            }}
            variant="outline"
            spacing={0}
            aria-label="Filter action items"
          >
            {filterItems.map((item) => (
              <ToggleGroupItem key={item.value} value={item.value} className="gap-1.5 px-3 text-sm">
                {item.label}
                <span className="text-[11px] text-muted-foreground tabular-nums">{counts[item.value]}</span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="w-full sm:w-64">
              <label htmlFor="tasks-search" className="sr-only">
                Search action items
              </label>
              <InputGroup className="h-9">
                <InputGroupAddon>
                  <Search className="size-4" />
                </InputGroupAddon>
                <InputGroupInput
                  id="tasks-search"
                  placeholder="Search tasks…"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                {query && (
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton size="icon-xs" onClick={() => setQuery('')} aria-label="Clear search">
                      <X />
                    </InputGroupButton>
                  </InputGroupAddon>
                )}
              </InputGroup>
            </div>
            <Select
              items={assigneeOptions}
              value={assignee}
              onValueChange={(next) => setAssignee((next as string | null) ?? 'all')}
            >
              <SelectTrigger className="h-9 min-w-[164px]" aria-label="Filter by assignee">
                <UserRound className="size-4 text-muted-foreground" />
                <SelectValue placeholder="All assignees" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {assigneeOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <CalendarClock className="size-3.5" />
            {isLoadingTasks
              ? 'Loading action items…'
              : `Showing ${filteredTasks.length} of ${tasks.length} action items`}
          </span>
          {hasActiveFilters && (
            <Button variant="ghost" size="xs" onClick={clearFilters} className="text-muted-foreground">
              <X data-icon="inline-start" />
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {isLoadingTasks ? (
        <Card className="px-5 py-5">
          <TaskListSkeleton rows={6} />
        </Card>
      ) : tasksError ? (
        <ErrorState description={tasksError} onRetry={() => void refreshTasks()} />
      ) : filteredTasks.length === 0 ? (
        <Empty className="border border-dashed border-border bg-card/40 py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ListChecks />
            </EmptyMedia>
            <EmptyTitle>{hasActiveFilters ? 'No action items match these filters' : emptyCopy[filter].title}</EmptyTitle>
            <EmptyDescription>
              {hasActiveFilters
                ? 'Try a different status, assignee, or keyword — or clear the filters to see everything.'
                : emptyCopy[filter].description}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            {hasActiveFilters ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Button render={<Link to="/app/upload" />}>Upload a meeting</Button>
            )}
          </EmptyContent>
        </Empty>
      ) : (
        <Card className="px-3 py-2 sm:px-4">
          <ul className="flex flex-col divide-y divide-border/60">
            {filteredTasks.map((task) => (
              <TaskRow key={task.id} task={task} onToggle={toggleTask} />
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}

function SummaryTile({
  icon: Icon,
  label,
  value,
  tone = 'default',
}: {
  icon: typeof ListChecks
  label: string
  value: number
  tone?: 'default' | 'destructive'
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-card/60 px-4 py-3.5">
      <span
        className={
          tone === 'destructive'
            ? 'flex size-9 shrink-0 items-center justify-center rounded-lg bg-destructive/12 text-destructive ring-1 ring-destructive/20'
            : 'flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary ring-1 ring-primary/20'
        }
      >
        <Icon className="size-4" />
      </span>
      <div className="flex flex-col">
        <span className="font-display text-xl leading-none font-semibold text-foreground tabular-nums">
          {value}
        </span>
        <span className="mt-1 text-xs text-muted-foreground">{label}</span>
      </div>
    </div>
  )
}

import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  Clock,
  FileText,
  ListChecks,
  LogIn,
  Sparkles,
  Upload,
  Video,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group'
import { Progress } from '@/components/ui/progress'
import { ActivityChart } from '@/components/shared/activity-chart'
import { ErrorState, StatusBadge } from '@/components/shared/basics'
import { MeetingCardSkeleton } from '@/components/shared/meeting-card'
import { StatCard, StatCardSkeleton } from '@/components/shared/stat-card'
import { TaskListSkeleton, TaskRow } from '@/components/shared/task-row'
import { useMeetMind } from '@/store/meetmind-store'
import { firstName, formatDate, formatDateLong, formatDuration, formatTime } from '@/lib/format'
import type { Meeting } from '@/data/types'

function greetingFor(date: Date) {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export function DashboardPage() {
  const navigate = useNavigate()
  const {
    profile,
    stats,
    activity,
    meetings,
    tasks,
    isLoadingMeetings,
    isLoadingTasks,
    meetingsError,
    tasksError,
    overdueTaskCount,
    refreshMeetings,
    refreshTasks,
    toggleTask,
  } = useMeetMind()
  const [question, setQuestion] = useState('')
  const now = new Date()
  const recentMeetings = meetings
    .filter((meeting) => meeting.status !== 'scheduled')
    .slice(0, 4)
  const upcomingTasks = tasks
    .filter((task) => !task.completed)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 4)
  const showStatsSkeleton = isLoadingMeetings && !stats

  function askQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = question.trim()
    navigate(trimmed ? `/app/assistant?q=${encodeURIComponent(trimmed)}` : '/app/assistant')
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
            {formatDateLong(now.toISOString())}
          </p>
          <h1 className="text-2xl font-semibold text-balance text-foreground sm:text-3xl">
            {greetingFor(now)}, {firstName(profile.name)}
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
            Your meeting memory is up to date.{' '}
            {stats
              ? `${stats.openActionItems} action items are open and ${stats.transcriptsReady} transcripts are ready to search.`
              : 'Here’s what happened across your workspace.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" render={<Link to="/app/join" />}>
            <LogIn data-icon="inline-start" />
            Join meeting
          </Button>
          <Button variant="outline" render={<Link to="/app/assistant" />}>
            <Sparkles data-icon="inline-start" />
            Ask MeetMind
          </Button>
          <Button render={<Link to="/app/meetings?new=1" />}>
            <Video data-icon="inline-start" />
            New meeting
          </Button>
        </div>
      </header>

      <section aria-label="Workspace statistics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {showStatsSkeleton || !stats ? (
          Array.from({ length: 4 }).map((_, index) => <StatCardSkeleton key={index} />)
        ) : (
          <>
            <StatCard
              label="Total Meetings"
              value={stats.totalMeetings}
              icon={Video}
              trend={`${stats.meetingsTrend}%`}
              hint="Compared with last month"
            />
            <StatCard
              label="Hours Processed"
              value={`${stats.hoursProcessed}h`}
              icon={Clock}
              trend={`${stats.hoursTrend}%`}
              hint="Across completed recordings"
            />
            <StatCard
              label="Action Items"
              value={stats.openActionItems}
              icon={ListChecks}
              hint={`${stats.totalActionItems} total · ${overdueTaskCount} overdue`}
            />
            <StatCard
              label="Transcripts"
              value={`${stats.transcriptsReady}/${stats.transcriptsTotal}`}
              icon={FileText}
              hint="Ready to search and summarize"
              footer={
                <Progress
                  value={(stats.transcriptsReady / Math.max(stats.transcriptsTotal, 1)) * 100}
                  className="gap-0"
                  aria-label="Transcripts ready"
                />
              }
            />
          </>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="gap-4 px-5 py-5 xl:col-span-2">
          <CardHeader className="px-0">
            <CardTitle className="text-base font-semibold">Weekly meeting activity</CardTitle>
            <CardDescription>
              Meetings captured and hours processed over the last eight weeks.
            </CardDescription>
            <CardAction>
              <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:inline-flex">
                <CalendarDays className="size-3.5" />
                Nov 3 – Dec 25
              </span>
            </CardAction>
          </CardHeader>
          <CardContent className="px-0">
            {isLoadingMeetings && activity.length === 0 ? (
              <div className="animate-shimmer h-64 w-full rounded-xl" />
            ) : meetingsError ? (
              <ErrorState description={meetingsError} onRetry={() => void refreshMeetings()} />
            ) : (
              <ActivityChart data={activity} className="h-64 w-full sm:h-72" />
            )}
          </CardContent>
        </Card>

        <Card className="gap-4 px-5 py-5">
          <CardHeader className="px-0">
            <CardTitle className="text-base font-semibold">Upcoming tasks</CardTitle>
            <CardDescription>Nearest due dates across your team.</CardDescription>
            <CardAction>
              <Button variant="ghost" size="xs" render={<Link to="/app/action-items" />}>
                View all
                <ArrowRight data-icon="inline-end" />
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="px-0">
            {isLoadingTasks ? (
              <TaskListSkeleton rows={4} />
            ) : tasksError ? (
              <ErrorState description={tasksError} onRetry={() => void refreshTasks()} />
            ) : upcomingTasks.length === 0 ? (
              <Empty className="border border-dashed border-border py-8">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <ListChecks />
                  </EmptyMedia>
                  <EmptyTitle>No open tasks</EmptyTitle>
                  <EmptyDescription>Every action item has been completed.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <ul className="-mx-2 flex flex-col divide-y divide-border/60">
                {upcomingTasks.map((task) => (
                  <TaskRow key={task.id} task={task} onToggle={toggleTask} compact showMeetingLink={false} />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="gap-4 px-5 py-5 xl:col-span-2">
          <CardHeader className="px-0">
            <CardTitle className="text-base font-semibold">Recent meetings</CardTitle>
            <CardDescription>The latest recordings processed by your workspace.</CardDescription>
            <CardAction>
              <Button variant="outline" size="sm" render={<Link to="/app/meetings" />}>
                View all meetings
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="px-0">
            {isLoadingMeetings ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {Array.from({ length: 4 }).map((_, index) => (
                  <MeetingCardSkeleton key={index} view="list" />
                ))}
              </div>
            ) : meetingsError ? (
              <ErrorState description={meetingsError} onRetry={() => void refreshMeetings()} />
            ) : recentMeetings.length === 0 ? (
              <Empty className="border border-dashed border-border py-10">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Video />
                  </EmptyMedia>
                  <EmptyTitle>No meetings yet</EmptyTitle>
                  <EmptyDescription>
                    Upload your first recording and MeetMind will build your meeting memory.
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button render={<Link to="/app/upload" />}>
                    <Upload data-icon="inline-start" />
                    Upload a meeting
                  </Button>
                </EmptyContent>
              </Empty>
            ) : (
              <ul className="flex flex-col divide-y divide-border/60">
                {recentMeetings.map((meeting) => (
                  <RecentMeetingRow key={meeting.id} meeting={meeting} />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="relative gap-4 overflow-hidden px-5 py-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-16 size-56 rounded-full bg-primary/15 blur-3xl"
          />
          <CardHeader className="relative px-0">
            <CardDescription className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wide text-primary uppercase">
              <Sparkles className="size-3.5" />
              Meeting Q&amp;A
            </CardDescription>
            <CardTitle className="text-base font-semibold">Ask your meeting memory</CardTitle>
            <CardDescription className="leading-relaxed">
              Get answers grounded in transcripts, decisions, and tasks — with sources for every
              claim.
            </CardDescription>
          </CardHeader>
          <CardContent className="relative flex flex-col gap-4 px-0">
            <form onSubmit={askQuestion}>
              <label htmlFor="dashboard-ask" className="sr-only">
                Ask a question about your meetings
              </label>
              <InputGroup className="h-10">
                <InputGroupAddon>
                  <Sparkles className="size-4 text-primary" />
                </InputGroupAddon>
                <InputGroupInput
                  id="dashboard-ask"
                  placeholder="What decisions were made?"
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton type="submit" size="icon-xs" aria-label="Ask MeetMind">
                    <ArrowUpRight />
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
            </form>

            <div className="flex flex-wrap gap-2">
              {['What tasks were assigned to me?', 'What deadlines were discussed?'].map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => navigate(`/app/assistant?q=${encodeURIComponent(suggestion)}`)}
                  className="rounded-full border border-border/80 bg-background/60 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  {suggestion}
                </button>
              ))}
            </div>

            <div className="mt-auto flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-background/50 px-3.5 py-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-medium text-foreground">Connected meetings</span>
                <span className="text-xs text-muted-foreground">
                  {stats ? `${stats.transcriptsReady} searchable transcripts` : 'Loading…'}
                </span>
              </div>
              <Button variant="ghost" size="icon-sm" render={<Link to="/app/assistant" />} aria-label="Open AI assistant">
                <ArrowRight />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function RecentMeetingRow({ meeting }: { meeting: Meeting }) {
  return (
    <li>
      <Link
        to={`/app/meetings/${meeting.id}`}
        className="group -mx-2 flex items-center gap-3 rounded-lg px-2 py-3.5 transition-colors outline-none hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50 sm:gap-4"
      >
        <span className="hidden size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-primary/12 group-hover:text-primary sm:flex">
          <Video className="size-[18px]" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate text-sm font-medium text-foreground transition-colors group-hover:text-primary">
              {meeting.title}
            </span>
            <StatusBadge status={meeting.status} />
          </div>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span>
              {formatDate(meeting.date, { year: undefined })} · {formatTime(meeting.date)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3" />
              {formatDuration(meeting.durationSec)}
            </span>
            <span className="hidden truncate sm:inline">
              {meeting.participants.length} participants
            </span>
          </span>
          <p className="line-clamp-1 mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {meeting.status === 'completed'
              ? meeting.summary || 'No summary was generated for this meeting.'
              : meeting.status === 'processing'
                ? `${meeting.progress?.stage ?? 'Processing'} — ${meeting.progress?.percent ?? 0}% complete`
                : meeting.status === 'live'
                  ? 'Happening now — open the meeting room to join.'
                  : (meeting.errorMessage ?? 'No summary available.')}
          </p>
        </div>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
      </Link>
    </li>
  )
}

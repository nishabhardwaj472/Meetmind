import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  XAxis,
} from 'recharts'
import {
  AudioLines,
  Check,
  CircleCheck,
  Clock,
  LayoutDashboard,
  ListChecks,
  Search,
  Sparkles,
  Upload,
  Video,
} from 'lucide-react'
import { Waveform } from '@/components/brand/logo'
import { PersonAvatar } from '@/components/shared/basics'

const activity = [
  { day: 'M', value: 5 },
  { day: 'T', value: 8 },
  { day: 'W', value: 6 },
  { day: 'T', value: 11 },
  { day: 'F', value: 9 },
  { day: 'S', value: 3 },
  { day: 'S', value: 2 },
]

const previewMeetings = [
  { title: 'Q1 Product Roadmap Review', meta: 'Dec 23 · 48 min', status: 'Completed', tone: 'success' },
  { title: 'Enterprise Pipeline Sync', meta: 'Dec 22 · 32 min', status: 'Completed', tone: 'success' },
  { title: 'Onboarding Flow Redesign', meta: 'Dec 19 · 41 min', status: 'Completed', tone: 'success' },
] as const

const navItems = [
  { label: 'Dashboard', icon: LayoutDashboard, active: true },
  { label: 'Meetings', icon: Video },
  { label: 'AI Assistant', icon: Sparkles },
  { label: 'Action items', icon: ListChecks },
  { label: 'Search', icon: Search },
]

export function DashboardPreview() {
  return (
    <div className="relative mx-auto w-full max-w-5xl">
      <div className="overflow-hidden rounded-2xl border border-border/80 bg-card/70 p-2 shadow-[0_50px_140px_-50px_var(--primary)] backdrop-blur-xl">
        <div className="flex items-center gap-3 px-2.5 py-2">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="size-2.5 rounded-full bg-destructive/70" />
            <span className="size-2.5 rounded-full bg-warning/70" />
            <span className="size-2.5 rounded-full bg-success/70" />
          </div>
          <div className="mx-auto hidden items-center gap-2 rounded-md bg-background/60 px-3 py-1 text-[11px] text-muted-foreground sm:flex">
            <AudioLines className="size-3 text-primary" />
            app.meetmind.ai/dashboard
          </div>
          <span className="ml-auto inline-flex items-center gap-1.5 text-[11px] font-medium text-success sm:ml-0">
            <span className="size-1.5 animate-pulse rounded-full bg-success" />
            Memory active
          </span>
        </div>

        <div className="overflow-hidden rounded-xl bg-background ring-1 ring-foreground/10">
          <div className="grid grid-cols-1 sm:grid-cols-[188px_minmax(0,1fr)]">
            <div className="hidden flex-col gap-5 border-r border-border/70 bg-sidebar p-4 sm:flex">
              <div className="flex items-center gap-2">
                <span className="flex size-6 items-center justify-center rounded-md bg-gradient-to-br from-primary to-chart-2">
                  <AudioLines className="size-3.5 text-primary-foreground" />
                </span>
                <span className="font-display text-[13px] font-semibold">MeetMind</span>
              </div>
              <div className="flex flex-col gap-1">
                {navItems.map((item) => (
                  <div
                    key={item.label}
                    className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-[11.5px] ${
                      item.active
                        ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                        : 'text-muted-foreground'
                    }`}
                  >
                    <item.icon className={`size-3.5 ${item.active ? 'text-primary' : ''}`} />
                    {item.label}
                  </div>
                ))}
              </div>
              <div className="mt-auto rounded-lg bg-sidebar-accent/50 p-2.5">
                <p className="text-[10px] font-medium text-muted-foreground">Weekly digest</p>
                <p className="mt-1 text-[11px] leading-snug text-foreground/90">
                  7.6 hours processed · 6 tasks closed
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-4 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex flex-col gap-0.5">
                  <span className="font-display text-sm font-semibold sm:text-base">
                    Good morning, Jordan
                  </span>
                  <span className="hidden text-[11px] text-muted-foreground sm:block">
                    Your meeting memory is up to date.
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-2.5 py-1.5 text-[11px] font-medium text-primary-foreground">
                  <Upload className="size-3" />
                  Upload meeting
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <PreviewStat label="Meetings" value="128" hint="+18% vs last month" icon={Video} />
                <PreviewStat label="Hours processed" value="42.5" hint="+12% vs last month" icon={Clock} />
                <PreviewStat label="Open action items" value="17" hint="4 due this week" icon={ListChecks} />
              </div>

              <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.35fr_1fr]">
                <div className="rounded-lg border border-border/70 bg-card/60 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11.5px] font-medium">Weekly activity</span>
                    <span className="text-[10px] text-muted-foreground">Meetings</span>
                  </div>
                  <div className="mt-2 h-[92px] w-full" aria-hidden="true">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={activity} margin={{ top: 4, right: 2, left: 2, bottom: 0 }}>
                        <defs>
                          <linearGradient id="preview-area" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.55} />
                            <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid vertical={false} strokeDasharray="3 5" />
                        <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={10} />
                        <Area
                          type="monotone"
                          dataKey="value"
                          stroke="var(--chart-1)"
                          strokeWidth={2}
                          fill="url(#preview-area)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="flex flex-col gap-2 rounded-lg border border-primary/25 bg-primary/[0.06] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-primary">
                    <Sparkles className="size-3.5" />
                    Ask your memory
                  </div>
                  <p className="text-[11px] leading-snug text-foreground/90">
                    “What changed on the Q1 roadmap?”
                  </p>
                  <p className="text-[10.5px] leading-relaxed text-muted-foreground">
                    CRM integration moved to Q2 so the team can protect the March 12 mobile launch.
                  </p>
                  <span className="mt-auto inline-flex w-fit items-center gap-1 rounded-md bg-background/70 px-1.5 py-0.5 text-[9.5px] text-muted-foreground ring-1 ring-border">
                    <Video className="size-2.5" />
                    Q1 Roadmap Review · 22:16
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-border/70 bg-card/60">
                {previewMeetings.map((meeting) => (
                  <div
                    key={meeting.title}
                    className="flex items-center gap-3 border-b border-border/60 px-3 py-2.5 last:border-b-0"
                  >
                    <Waveform bars={7} animated={false} className="hidden h-5 w-6 sm:flex" />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[11.5px] font-medium">{meeting.title}</span>
                      <span className="text-[10px] text-muted-foreground">{meeting.meta}</span>
                    </div>
                    <span className="hidden items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-medium text-success sm:inline-flex">
                      <CircleCheck className="size-2.5" />
                      {meeting.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="animate-rise absolute top-28 -right-60 hidden w-56 rounded-xl border border-border/80 bg-popover/95 p-3.5 shadow-2xl backdrop-blur 2xl:block"
        style={{ animationDelay: '260ms' }}
      >
        <div className="flex items-center gap-2 text-[11px] font-medium text-success">
          <CircleCheck className="size-3.5" />
          Decision captured
        </div>
        <p className="mt-2 text-xs leading-relaxed text-foreground/90">
          “Hold the mobile launch date at March 12 and protect it from scope changes.”
        </p>
        <div className="mt-2.5 flex items-center gap-1.5 text-[10px] text-muted-foreground">
          <PersonAvatar name="Maya Chen" size="xs" />
          Maya Chen · Q1 Roadmap Review
        </div>
      </div>

      <div
        aria-hidden="true"
        className="animate-rise absolute -bottom-2 -left-60 hidden w-56 rounded-xl border border-border/80 bg-popover/95 p-3.5 shadow-2xl backdrop-blur 2xl:block"
        style={{ animationDelay: '420ms' }}
      >
        <div className="flex items-center gap-2 text-[11px] font-medium text-primary">
          <ListChecks className="size-3.5" />
          Action item extracted
        </div>
        <div className="mt-2.5 flex items-start gap-2.5">
          <span className="mt-0.5 flex size-4 items-center justify-center rounded border border-primary/40 bg-primary/15 text-primary">
            <Check className="size-3" />
          </span>
          <div className="flex flex-col gap-1">
            <p className="text-xs leading-snug text-foreground/90">
              Finalize Q1 roadmap one-pager for the board
            </p>
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <PersonAvatar name="Maya Chen" size="xs" />
              Maya · Due Dec 30
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function PreviewStat({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string
  value: string
  hint: string
  icon: typeof Video
}) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-border/70 bg-card/60 p-2.5 sm:p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] leading-tight text-muted-foreground">{label}</span>
        <Icon className="hidden size-3.5 text-muted-foreground/70 sm:block" />
      </div>
      <span className="font-display text-lg leading-none font-semibold sm:text-xl">{value}</span>
      <span className="hidden text-[10px] text-muted-foreground/80 sm:block">{hint}</span>
    </div>
  )
}

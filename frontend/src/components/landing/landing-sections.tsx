import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  AudioLines,
  Check,
  CircleCheck,
  ListChecks,
  MessageSquareText,
  Quote,
  ScanSearch,
  Sparkles,
  Upload,
  Video,
  Wand2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Waveform } from '@/components/brand/logo'
import { PersonAvatar } from '@/components/shared/basics'

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string
  title: string
  description: string
}) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
      <span className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">{eyebrow}</span>
      <h2 className="text-3xl font-semibold text-balance text-foreground sm:text-4xl">{title}</h2>
      <p className="text-base leading-relaxed text-pretty text-muted-foreground">{description}</p>
    </div>
  )
}

function FeatureCard({
  icon: Icon,
  title,
  description,
  children,
  className,
}: {
  icon: typeof AudioLines
  title: string
  description: string
  children?: ReactNode
  className?: string
}) {
  return (
    <article
      className={`group flex flex-col gap-5 rounded-2xl border border-border/80 bg-card/70 p-6 transition-all duration-300 hover:border-primary/30 hover:bg-card ${className ?? ''}`}
    >
      <div className="flex flex-col gap-2.5">
        <span className="flex size-9 items-center justify-center rounded-lg bg-primary/12 text-primary ring-1 ring-primary/20">
          <Icon className="size-[18px]" />
        </span>
        <h3 className="text-lg font-semibold text-balance text-foreground">{title}</h3>
        <p className="text-sm leading-relaxed text-pretty text-muted-foreground">{description}</p>
      </div>
      {children}
    </article>
  )
}

export function LandingFeatures() {
  return (
    <section id="features" className="relative scroll-mt-20 px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-12">
        <SectionHeading
          eyebrow="Everything after the meeting"
          title="A recording is just the beginning."
          description="MeetMind turns raw audio into a structured, searchable record your whole team can use — without anyone opening a note doc."
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <FeatureCard
            icon={AudioLines}
            title="Accurate, speaker-labeled transcription"
            description="Every line is timestamped and attributed to the person who said it, so you can scan a 50-minute call in seconds. Upload MP3, WAV, M4A or MP4 from any platform."
            className="lg:col-span-2"
          >
            <div className="rounded-xl border border-border/70 bg-background/70 p-4">
              <div className="flex items-center justify-between gap-3">
                <Waveform bars={26} className="h-7 flex-1" />
                <span className="shrink-0 rounded-md bg-muted px-2 py-1 text-[11px] text-muted-foreground">
                  00:07:50
                </span>
              </div>
              <div className="mt-4 flex flex-col gap-3">
                <TranscriptLine speaker="Maya Chen" time="00:07:50" text="Mobile is where the urgency is. Three of our last five enterprise deals asked for an app during procurement." />
                <TranscriptLine speaker="Daniel Okafor" time="00:08:20" text="Two launch pillars with the current team means CRM integration can't start until April." />
                <TranscriptLine speaker="Jordan Ellis" time="00:09:20" text="Let's make the trade explicit rather than implicit." />
              </div>
            </div>
          </FeatureCard>

          <FeatureCard
            icon={Sparkles}
            title="AI summaries in seconds"
            description="A concise TL;DR plus the key points that matter — written in your team's language, not a robot's."
          >
            <div className="mt-auto rounded-xl border border-border/70 bg-background/70 p-4">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-primary uppercase">
                <Sparkles className="size-3" />
                TL;DR
              </span>
              <p className="mt-2 text-sm leading-relaxed text-foreground/90">
                Q1 is locked around AI search, workspace memory, and a focused mobile companion.
                CRM integration moves to Q2 to protect the March 12 launch.
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {['3 decisions', '5 key points', '1 risk'].map((chip) => (
                  <span key={chip} className="rounded-md bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                    {chip}
                  </span>
                ))}
              </div>
            </div>
          </FeatureCard>

          <FeatureCard
            icon={ListChecks}
            title="Action items that don't get lost"
            description="Commitments are pulled straight out of the conversation with an owner and a due date attached."
          >
            <div className="mt-auto flex flex-col gap-2 rounded-xl border border-border/70 bg-background/70 p-3">
              <MiniTask title="Finalize Q1 roadmap one-pager" assignee="Maya Chen" due="Dec 30" done />
              <MiniTask title="Draft the vector index rollout plan" assignee="Daniel Okafor" due="Dec 29" />
              <MiniTask title="Define mobile companion scope" assignee="Jordan Ellis" due="Dec 28" />
            </div>
          </FeatureCard>

          <FeatureCard
            icon={ScanSearch}
            title="Semantic search across your whole memory"
            description="Ask once and search every transcript, summary, decision and action item — results point to the exact meeting and timestamp."
            className="lg:col-span-2"
          >
            <div className="rounded-xl border border-border/70 bg-background/70 p-4">
              <div className="flex items-center gap-2.5 rounded-lg border border-input bg-card px-3 py-2 text-sm">
                <ScanSearch className="size-4 text-primary" />
                <span className="text-foreground">pricing decision for Bluepeak</span>
                <span className="ml-auto hidden text-[11px] text-muted-foreground sm:inline">
                  6 results · 0.4s
                </span>
              </div>
              <div className="mt-3 flex flex-col gap-2">
                <SearchHit
                  meeting="Enterprise Pipeline Sync — December"
                  meta="Dec 22 · 19:56 · Decision"
                  text="Hold the per-seat price and use annual commitment for volume discounts instead of cutting list price."
                  highlight={['Hold the per-seat price', 'volume discounts']}
                />
                <SearchHit
                  meeting="Enterprise Pipeline Sync — December"
                  meta="Dec 20 · 20:40 · Transcript · Jordan Ellis"
                  text="Let's hold the per-seat price and offer volume discounts only with an annual commit."
                  highlight={['hold the per-seat price', 'volume discounts']}
                />
              </div>
            </div>
          </FeatureCard>

          <FeatureCard
            icon={MessageSquareText}
            title="Meeting Q&A with sources"
            description="Ask questions in plain English. Every answer cites the meetings and timestamps it came from — so you can verify in one click."
            className="lg:col-span-2"
          >
            <AskPreview />
          </FeatureCard>

          <FeatureCard
            icon={Wand2}
            title="Ready in minutes, not evenings"
            description="Upload a recording and come back to a finished summary, decisions, tasks, and a searchable transcript."
          >
            <div className="mt-auto flex flex-col gap-2.5 rounded-xl border border-border/70 bg-background/70 p-4">
              {[
                { label: 'Uploading', done: true },
                { label: 'Transcribing', done: true },
                { label: 'Analyzing', done: true },
                { label: 'Generating summary', done: true },
              ].map((step) => (
                <div key={step.label} className="flex items-center gap-2 text-sm">
                  <span className="flex size-4 items-center justify-center rounded-full bg-success/15 text-success">
                    <Check className="size-3" />
                  </span>
                  <span className="text-foreground/90">{step.label}</span>
                </div>
              ))}
              <p className="pt-1 text-xs text-muted-foreground">Average processing time: 2 min 40 s</p>
            </div>
          </FeatureCard>
        </div>
      </div>
    </section>
  )
}

function TranscriptLine({ speaker, time, text }: { speaker: string; time: string; text: string }) {
  return (
    <div className="flex items-start gap-3">
      <PersonAvatar name={speaker} size="sm" />
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="flex items-center gap-2 text-xs">
          <span className="font-medium text-foreground">{speaker}</span>
          <span className="font-mono text-[10px] text-muted-foreground">{time}</span>
        </span>
        <p className="text-[13px] leading-relaxed text-muted-foreground">{text}</p>
      </div>
    </div>
  )
}

function MiniTask({
  title,
  assignee,
  due,
  done = false,
}: {
  title: string
  assignee: string
  due: string
  done?: boolean
}) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg bg-card px-2.5 py-2 ring-1 ring-border/70">
      <span
        className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border ${
          done ? 'border-success/40 bg-success/15 text-success' : 'border-input'
        }`}
      >
        {done && <Check className="size-3" />}
      </span>
      <div className="flex min-w-0 flex-col gap-1">
        <span className={`text-[13px] leading-snug ${done ? 'text-muted-foreground line-through' : 'text-foreground/90'}`}>
          {title}
        </span>
        <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <PersonAvatar name={assignee} size="xs" />
          {assignee} · Due {due}
        </span>
      </div>
    </div>
  )
}

function SearchHit({
  meeting,
  meta,
  text,
  highlight,
}: {
  meeting: string
  meta: string
  text: string
  highlight: string[]
}) {
  const parts = text.split(new RegExp(`(${highlight.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi'))
  return (
    <div className="rounded-lg bg-card px-3 py-2.5 ring-1 ring-border/70">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
          <Video className="size-3.5 text-muted-foreground" />
          {meeting}
        </span>
        <span className="text-[11px] text-muted-foreground">{meta}</span>
      </div>
      <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
        {parts.map((part, index) =>
          highlight.some((h) => h.toLowerCase() === part.toLowerCase()) ? (
            <mark key={index} className="rounded bg-primary/20 px-0.5 text-foreground">
              {part}
            </mark>
          ) : (
            <span key={index}>{part}</span>
          ),
        )}
      </p>
    </div>
  )
}

function AskPreview() {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-background/70 p-4">
      <div className="flex justify-end">
        <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-sm leading-relaxed text-primary-foreground">
          What deadlines were discussed this week?
        </p>
      </div>
      <div className="flex items-start gap-2.5">
        <span className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
          <Sparkles className="size-3.5" />
        </span>
        <div className="flex min-w-0 flex-col gap-2">
          <p className="text-sm leading-relaxed text-foreground/90">
            Three deadlines are coming up: the vector index rollout plan is due Dec 29, the Q1
            roadmap one-pager Dec 30, and the Meridian pilot agreement was due Dec 24.
          </p>
          <div className="flex flex-wrap gap-1.5">
            <SourceChip meeting="Q1 Product Roadmap Review" time="23:50" />
            <SourceChip meeting="Enterprise Pipeline Sync" time="08:32" />
          </div>
        </div>
      </div>
    </div>
  )
}

function SourceChip({ meeting, time }: { meeting: string; time: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-card px-2 py-1 text-[11px] text-muted-foreground ring-1 ring-border/80 transition-colors hover:text-primary">
      <Video className="size-3" />
      {meeting}
      <span className="font-mono text-[10px] text-primary">{time}</span>
    </span>
  )
}

const steps = [
  {
    step: '01',
    title: 'Upload a recording',
    description:
      'Drag in an MP3, WAV, M4A or MP4 from Zoom, Google Meet, Teams, or your phone. No bot has to join the call.',
    icon: Upload,
  },
  {
    step: '02',
    title: 'Transcribe and diarize',
    description:
      'MeetMind separates speakers, timestamps every line, and indexes the transcript the moment it is ready.',
    icon: AudioLines,
  },
  {
    step: '03',
    title: 'Summarize and extract',
    description:
      'Get a concise summary, key points, decisions, and assigned action items — all grounded in the transcript.',
    icon: Sparkles,
  },
  {
    step: '04',
    title: 'Search and ask',
    description:
      'Query your team’s memory in plain language and jump to the exact moment behind every answer.',
    icon: ScanSearch,
  },
]

export function LandingHowItWorks() {
  return (
    <section id="how-it-works" className="relative scroll-mt-20 border-y border-border/60 bg-card/25 px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-14">
        <SectionHeading
          eyebrow="How it works"
          title="From recording to recall in four steps."
          description="No new meeting habits, no bots to invite. Upload the recording you already have and MeetMind does the rest."
        />

        <ol className="relative grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          <span
            aria-hidden="true"
            className="absolute top-6 right-0 left-0 hidden border-t border-dashed border-border lg:block"
          />
          {steps.map((item) => (
            <li key={item.step} className="relative flex flex-col gap-3">
              <div className="relative w-fit">
                <span className="relative z-10 flex size-12 items-center justify-center rounded-xl border border-primary/25 bg-background text-primary shadow-[0_0_0_6px_var(--background)]">
                  <item.icon className="size-5" />
                </span>
                <span className="absolute -top-1.5 -right-2.5 z-20 rounded-full border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                  {item.step}
                </span>
              </div>
              <h3 className="mt-1 text-lg font-semibold text-balance text-foreground">{item.title}</h3>
              <p className="text-sm leading-relaxed text-pretty text-muted-foreground">{item.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export function LandingAsk() {
  return (
    <section id="ask" className="relative scroll-mt-20 px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col gap-5">
          <span className="w-fit text-xs font-semibold tracking-[0.16em] text-primary uppercase">
            Meeting Q&amp;A
          </span>
          <h2 className="text-3xl font-semibold text-balance text-foreground sm:text-4xl">
            Ask your meeting memory anything.
          </h2>
          <p className="max-w-xl text-base leading-relaxed text-pretty text-muted-foreground">
            &ldquo;What did we decide about pricing?&rdquo; &ldquo;What did the customer say about
            exports?&rdquo; &ldquo;What&apos;s due before the launch?&rdquo; MeetMind answers from
            what was actually said in your meetings, and shows you where each answer came from.
          </p>
          <ul className="flex flex-col gap-2.5">
            {[
              'Answers grounded in transcripts, not guesses',
              'Every response cites the meeting and timestamp',
              'Jump straight to the moment in the transcript',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5 text-sm text-foreground/90">
                <CircleCheck className="size-4 shrink-0 text-success" />
                {item}
              </li>
            ))}
          </ul>
          <div className="pt-1">
            <Button render={<Link to="/app/assistant" />}>
              Try the assistant
              <ArrowRight data-icon="inline-end" />
            </Button>
          </div>
        </div>

        <div className="rounded-2xl border border-border/80 bg-card/70 p-2 shadow-[0_40px_100px_-60px_var(--primary)]">
          <div className="flex flex-col gap-5 rounded-xl bg-background/80 p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-border/70 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <Sparkles className="size-4" />
                </span>
                <div className="flex flex-col">
                  <span className="text-sm font-medium">MeetMind Assistant</span>
                  <span className="text-[11px] text-muted-foreground">Connected to 10 meetings</span>
                </div>
              </div>
              <Quote className="size-4 text-muted-foreground/50" />
            </div>

            <div className="flex flex-col gap-2">
              {['What decisions were made?', 'What tasks were assigned to me?'].map((question) => (
                <p
                  key={question}
                  className="w-fit max-w-full rounded-2xl rounded-bl-md bg-muted px-3.5 py-2 text-sm text-foreground/90"
                >
                  {question}
                </p>
              ))}
            </div>

            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <Sparkles className="size-3.5" />
              </span>
              <div className="flex flex-col gap-2">
                <p className="text-sm leading-relaxed text-foreground/90">
                  Your team recorded 21 decisions this month. The most consequential: AI search and
                  the mobile companion are the Q1 pillars, and CRM integration moved to Q2.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <SourceChip meeting="Q1 Product Roadmap Review" time="22:12" />
                  <SourceChip meeting="Enterprise Pipeline Sync" time="08:32" />
                  <SourceChip meeting="Onboarding Critique" time="20:10" />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-input bg-card px-3 py-2.5">
              <MessageSquareText className="size-4 shrink-0 text-muted-foreground" />
              <span className="flex-1 truncate text-sm text-muted-foreground">
                Ask a follow-up about any meeting…
              </span>
              <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <ArrowRight className="size-3.5" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export function LandingCta() {
  return (
    <section className="px-4 pb-20 sm:px-6 sm:pb-28">
      <div className="mx-auto w-full max-w-6xl">
        <div className="rounded-3xl bg-gradient-to-br from-primary/50 via-border to-chart-2/50 p-px">
          <div className="relative overflow-hidden rounded-[calc(1.5rem-1px)] bg-card px-6 py-12 text-center sm:px-12 sm:py-16">
            <div
              aria-hidden="true"
              className="bg-grid-subtle pointer-events-none absolute inset-0 opacity-70 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
            />
            <div className="relative mx-auto flex max-w-2xl flex-col items-center gap-5">
              <Waveform bars={18} className="h-8" />
              <h2 className="text-3xl font-semibold text-balance text-foreground sm:text-4xl">
                Your next meeting is already worth remembering.
              </h2>
              <p className="text-base leading-relaxed text-pretty text-muted-foreground">
                Upload a recording and see the transcript, summary, decisions, and action items
                waiting for you — or explore the live demo workspace first.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <Button size="lg" render={<Link to="/signup" />}>
                  Get started free
                  <ArrowRight data-icon="inline-end" />
                </Button>
                <Button size="lg" variant="outline" render={<Link to="/app" />}>
                  <CircleCheck data-icon="inline-start" />
                  Open live demo
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                No credit card required · Sample workspace included
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export function LandingFooter() {
  return (
    <footer className="border-t border-border/70 px-4 py-12 sm:px-6">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="col-span-2 flex flex-col gap-3 lg:col-span-2">
          <span className="font-display text-lg font-semibold text-foreground">MeetMind</span>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            Every meeting. One intelligent memory. MeetMind turns recordings into searchable
            knowledge — transcripts, summaries, decisions, and tasks your team can act on.
          </p>
          <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
            <AudioLines className="size-3.5 text-primary" />
            Built for teams that talk for a living.
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <span className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Product
          </span>
          <a href="#features" className="w-fit text-sm text-foreground/80 transition-colors hover:text-primary">
            Features
          </a>
          <a href="#how-it-works" className="w-fit text-sm text-foreground/80 transition-colors hover:text-primary">
            How it works
          </a>
          <a href="#ask" className="w-fit text-sm text-foreground/80 transition-colors hover:text-primary">
            Meeting Q&amp;A
          </a>
          <Link to="/signup" className="w-fit text-sm text-foreground/80 transition-colors hover:text-primary">
            Get started
          </Link>
        </div>

        <div className="flex flex-col gap-3">
          <span className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Workspace
          </span>
          <Link to="/app" className="w-fit text-sm text-foreground/80 transition-colors hover:text-primary">
            Dashboard
          </Link>
          <Link to="/app/meetings" className="w-fit text-sm text-foreground/80 transition-colors hover:text-primary">
            Meetings
          </Link>
          <Link to="/app/action-items" className="w-fit text-sm text-foreground/80 transition-colors hover:text-primary">
            Action items
          </Link>
          <Link to="/app/assistant" className="w-fit text-sm text-foreground/80 transition-colors hover:text-primary">
            AI Assistant
          </Link>
        </div>
      </div>

      <div className="mx-auto mt-10 flex w-full max-w-6xl flex-col gap-3 border-t border-border/60 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <span>© 2026 MeetMind. Demo experience with sample data.</span>
        <div className="flex items-center gap-4">
          <Link to="/login" className="transition-colors hover:text-primary">
            Sign in
          </Link>
          <Link to="/app/settings" className="transition-colors hover:text-primary">
            Settings
          </Link>
          <a href="#top" className="transition-colors hover:text-primary">
            Back to top
          </a>
        </div>
      </div>
    </footer>
  )
}

import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, AudioLines, CircleCheck, ScanSearch, Sparkles } from 'lucide-react'
import { Logo } from '@/components/brand/logo'
import { Waveform } from '@/components/brand/logo'

const highlights = [
  {
    icon: AudioLines,
    title: 'Speaker-labeled transcripts',
    body: 'Every line timestamped and attributed, searchable the moment processing finishes.',
  },
  {
    icon: Sparkles,
    title: 'Summaries, decisions, action items',
    body: 'The structure of the meeting, extracted automatically and grounded in what was said.',
  },
  {
    icon: ScanSearch,
    title: 'Ask across every meeting',
    body: 'Answers in plain language, with the meetings and timestamps behind each one.',
  },
]

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: ReactNode
}) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-border/70 p-10 lg:flex xl:p-14">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="bg-grid-subtle absolute inset-0 opacity-80 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_75%)]" />
          <div className="absolute -top-32 -left-24 size-[440px] rounded-full bg-primary/20 blur-[120px]" />
          <div className="absolute -right-24 bottom-0 size-[360px] rounded-full bg-chart-2/20 blur-[120px]" />
        </div>

        <div className="relative">
          <Link to="/" aria-label="MeetMind home" className="inline-flex rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            <Logo />
          </Link>
        </div>

        <div className="relative flex max-w-lg flex-col gap-8">
          <div className="flex flex-col gap-4">
            <Waveform bars={22} className="h-8" />
            <h2 className="text-3xl leading-tight font-semibold text-balance text-foreground xl:text-4xl">
              Every meeting.
              <br />
              <span className="text-gradient-brand">One intelligent memory.</span>
            </h2>
            <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
              Northstar Labs runs its product, sales, and customer conversations on MeetMind. Sign
              in to pick up where your meetings left off.
            </p>
          </div>

          <ul className="flex flex-col gap-4">
            {highlights.map((item) => (
              <li key={item.title} className="flex items-start gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary ring-1 ring-primary/20">
                  <item.icon className="size-4" />
                </span>
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium text-foreground">{item.title}</span>
                  <span className="text-sm leading-relaxed text-muted-foreground">{item.body}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex flex-col gap-3 rounded-2xl border border-border/80 bg-card/70 p-5 backdrop-blur">
          <div className="flex items-center gap-2 text-xs font-medium text-primary">
            <Sparkles className="size-3.5" />
            Ask MeetMind
          </div>
          <p className="text-sm leading-relaxed text-foreground/90">
            &ldquo;What decisions were made this month?&rdquo;
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            AI search and the mobile companion are the Q1 pillars. CRM integration moved to Q2 to
            protect the March 12 launch.
          </p>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-background/70 px-2 py-1 ring-1 ring-border/80">
              <CircleCheck className="size-3 text-success" />
              Q1 Product Roadmap Review · 22:12
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-background/70 px-2 py-1 ring-1 ring-border/80">
              <CircleCheck className="size-3 text-success" />
              3 sources
            </span>
          </div>
        </div>
      </aside>

      <section className="relative flex flex-col px-4 py-6 sm:px-8">
        <div className="flex items-center justify-between gap-4">
          <Link to="/" aria-label="MeetMind home" className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50 lg:hidden">
            <Logo />
          </Link>
          <Link
            to="/"
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to home
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="flex w-full max-w-sm flex-col gap-7">
            <header className="flex flex-col gap-2">
              <h1 className="text-2xl font-semibold text-balance text-foreground sm:text-3xl">
                {title}
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground">{subtitle}</p>
            </header>
            {children}
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          Demo experience with local sample data · © 2026 MeetMind
        </p>
      </section>
    </div>
  )
}

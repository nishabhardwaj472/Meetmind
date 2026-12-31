import { Link } from 'react-router-dom'
import { ArrowRight, Sparkles, Video } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LandingNav } from '@/components/landing/landing-nav'
import { DashboardPreview } from '@/components/landing/dashboard-preview'
import {
  LandingAsk,
  LandingCta,
  LandingFeatures,
  LandingFooter,
  LandingHowItWorks,
} from '@/components/landing/landing-sections'

export function LandingPage() {
  return (
    <div id="top" className="relative min-h-screen overflow-x-hidden bg-background">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[760px] overflow-hidden">
        <div className="bg-grid-subtle absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black,transparent_72%)]" />
        <div className="absolute top-[-220px] left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-primary/25 blur-[130px]" />
      </div>

      <LandingNav />

      <main className="relative">
        <section className="px-4 pt-14 pb-16 sm:px-6 sm:pt-24 sm:pb-20">
          <div className="mx-auto flex max-w-4xl flex-col items-center gap-6 text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <Sparkles className="size-3.5" />
              New · Meeting Q&amp;A with cited sources
            </span>

            <h1 className="text-4xl leading-[1.06] font-semibold text-balance text-foreground sm:text-6xl lg:text-7xl">
              Every Meeting.{' '}
              <span className="text-gradient-brand">One Intelligent Memory.</span>
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">
              MeetMind turns your meeting recordings into searchable knowledge — accurate
              transcripts, concise summaries, clear decisions, and action items your team can
              actually act on.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Button size="lg" render={<Link to="/signup" />}>
                Get Started
                <ArrowRight data-icon="inline-end" />
              </Button>
              <Button size="lg" variant="outline" render={<a href="#features" />}>
                Explore Features
              </Button>
            </div>

            <p className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <Video className="size-3.5 text-primary" />
              Works with MP3, WAV, M4A and MP4 recordings
              <span className="text-muted-foreground/50">·</span>
              No meeting bot required
            </p>
          </div>

          <div className="relative mt-14 sm:mt-16">
            <DashboardPreview />
          </div>
        </section>

        <LandingFeatures />
        <LandingHowItWorks />
        <LandingAsk />
        <LandingCta />
      </main>

      <LandingFooter />
    </div>
  )
}

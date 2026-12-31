import { Link } from 'react-router-dom'
import { ArrowLeft, Compass } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Logo } from '@/components/brand/logo'

export function NotFoundPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-6 text-center">
      <div className="bg-grid-subtle absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
      <div className="relative flex flex-col items-center gap-6">
        <Link to="/" aria-label="MeetMind home">
          <Logo />
        </Link>
        <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
          <Compass className="size-7" />
        </span>
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">404</p>
          <h1 className="text-3xl font-semibold text-balance sm:text-4xl">
            This page wasn&apos;t in the meeting notes.
          </h1>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">
            The page you&apos;re looking for doesn&apos;t exist or has moved. Head back to your
            workspace and keep going.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button render={<Link to="/app" />}>
            <ArrowLeft data-icon="inline-start" />
            Back to dashboard
          </Button>
          <Button variant="outline" render={<Link to="/" />}>
            Go to homepage
          </Button>
        </div>
      </div>
    </div>
  )
}

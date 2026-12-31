import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CircleAlert, MailCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { AuthLayout } from '@/components/auth/auth-layout'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [formError, setFormError] = useState<string | undefined>()
  const [submitting, setSubmitting] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [resendIn, setResendIn] = useState(0)

  useEffect(() => {
    if (resendIn <= 0) return
    const timer = window.setTimeout(() => setResendIn((current) => current - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [resendIn])

  async function sendResetLink(target: string) {
    await new Promise((resolve) => setTimeout(resolve, 750))
    setSentTo(target)
    setResendIn(30)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanEmail = email.trim()
    if (!cleanEmail) {
      setError('Enter the email associated with your workspace.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setError('That email address doesn’t look right.')
      return
    }

    setError(undefined)
    setFormError(undefined)
    setSubmitting(true)
    try {
      await sendResetLink(cleanEmail)
      toast.success('Reset link sent', { description: `We sent a magic link to ${cleanEmail}.` })
    } catch {
      setFormError('We couldn’t send the reset link. Please try again in a moment.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResend() {
    if (!sentTo || resendIn > 0) return
    setResendIn(30)
    await sendResetLink(sentTo)
    toast.success('Reset link sent again', { description: `Check ${sentTo} for the new link.` })
  }

  return (
    <AuthLayout
      title={sentTo ? 'Check your inbox' : 'Reset your password'}
      subtitle={
        sentTo
          ? 'We’ve sent a temporary sign-in link so you can get back to your meetings.'
          : 'Enter the email you use for MeetMind and we’ll send you a link to reset your password.'
      }
    >
      {sentTo ? (
        <>
          <div className="flex flex-col gap-4 rounded-2xl border border-success/25 bg-success/[0.07] p-5">
            <span className="flex size-11 items-center justify-center rounded-xl bg-success/15 text-success ring-1 ring-success/25">
              <MailCheck className="size-5" />
            </span>
            <div className="flex flex-col gap-1.5">
              <p className="font-display text-base font-semibold text-foreground">
                Reset link sent to
              </p>
              <p className="break-all text-sm font-medium text-primary">{sentTo}</p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                The link expires in 30 minutes. This is a demo, so no real email is sent — use the
                link below to continue.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <Button
              size="lg"
              className="h-10 w-full"
              variant="outline"
              onClick={() => toast.info('This is a demo reset link', { description: 'Set a new password from the login page instead.' })}
            >
              Open reset link (demo)
            </Button>
            <Button
              size="lg"
              className="h-10 w-full"
              variant="ghost"
              disabled={resendIn > 0}
              onClick={() => void handleResend()}
            >
              {resendIn > 0 ? `Resend email in ${resendIn}s` : 'Resend email'}
            </Button>
          </div>

          <div className="flex flex-col items-center gap-2 text-sm">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline"
            >
              <ArrowLeft className="size-4" />
              Back to sign in
            </Link>
            <button
              type="button"
              onClick={() => {
                setSentTo(null)
                setResendIn(0)
                setEmail('')
              }}
              className="text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
            >
              Use a different email address
            </button>
          </div>
        </>
      ) : (
        <>
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
            {formError && (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertTitle>Couldn’t send the link</AlertTitle>
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            )}

            <FieldGroup>
              <Field data-invalid={error ? true : undefined}>
                <FieldLabel htmlFor="forgot-email">Work email</FieldLabel>
                <Input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  aria-invalid={error ? true : undefined}
                  className="h-10"
                />
                <FieldError>{error}</FieldError>
                <FieldDescription>
                  The link will be valid for 30 minutes and can only be used once.
                </FieldDescription>
              </Field>
            </FieldGroup>

            <Button type="submit" size="lg" className="h-10 w-full" disabled={submitting}>
              {submitting ? (
                <>
                  <Spinner data-icon="inline-start" />
                  Sending link…
                </>
              ) : (
                'Send reset link'
              )}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            Remembered it?{' '}
            <Link to="/login" className="font-medium text-primary underline-offset-4 hover:underline">
              Back to sign in
            </Link>
          </p>
        </>
      )}
    </AuthLayout>
  )
}

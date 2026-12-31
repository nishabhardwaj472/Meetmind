import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CircleAlert, Eye, EyeOff, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { Label } from '@/components/ui/label'
import { Spinner } from '@/components/ui/spinner'
import { AuthLayout } from '@/components/auth/auth-layout'
import { useMeetMind } from '@/store/meetmind-store'
import { firstName } from '@/lib/format'

const DEMO_EMAIL = 'jordan.ellis@northstar.app'
const DEMO_PASSWORD = 'meetmind2026'

interface FormErrors {
  email?: string
  password?: string
  form?: string
}

export function LoginPage() {
  const navigate = useNavigate()
  const { signIn } = useMeetMind()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: FormErrors = {}
    const cleanEmail = email.trim()

    if (!cleanEmail) next.email = 'Enter your work email.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) next.email = 'That email address doesn’t look right.'
    if (!password) next.password = 'Enter your password.'
    else if (password.length < 6) next.password = 'Your password must be at least 6 characters.'

    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSubmitting(true)
    try {
      const profile = await signIn(cleanEmail,password)
      toast.success(`Welcome back, ${firstName(profile.name)}`, {
        description: 'You’re signed in to the demo workspace.',
      })
      navigate('/app')
    } catch {
      setErrors({ form: 'We couldn’t sign you in right now. Please try again.' })
    } finally {
      setSubmitting(false)
    }
  }

  function fillDemoCredentials() {
    setEmail(DEMO_EMAIL)
    setPassword(DEMO_PASSWORD)
    setErrors({})
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your MeetMind workspace to pick up where your meetings left off."
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        {errors.form && (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>Sign-in failed</AlertTitle>
            <AlertDescription>{errors.form}</AlertDescription>
          </Alert>
        )}

        <FieldGroup className="gap-4">
          <Field data-invalid={errors.email ? true : undefined}>
            <FieldLabel htmlFor="login-email">Work email</FieldLabel>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={errors.email ? true : undefined}
              className="h-10"
            />
            <FieldError>{errors.email}</FieldError>
          </Field>

          <Field data-invalid={errors.password ? true : undefined}>
            <div className="flex items-center justify-between gap-3">
              <FieldLabel htmlFor="login-password">Password</FieldLabel>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-primary underline-offset-4 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <InputGroup className="h-10">
              <InputGroupInput
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                aria-invalid={errors.password ? true : undefined}
              />
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  size="icon-xs"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
            <FieldError>{errors.password}</FieldError>
          </Field>

          <div className="flex items-center gap-2">
            <Checkbox
              id="login-remember"
              checked={remember}
              onCheckedChange={(checked) => setRemember(Boolean(checked))}
            />
            <Label htmlFor="login-remember" className="text-sm font-normal text-muted-foreground">
              Remember this device
            </Label>
          </div>
        </FieldGroup>

        <Button type="submit" size="lg" className="h-10 w-full" disabled={submitting}>
          {submitting ? (
            <>
              <Spinner data-icon="inline-start" />
              Signing in…
            </>
          ) : (
            'Sign in'
          )}
        </Button>
      </form>

      <div className="flex flex-col gap-3 rounded-xl border border-primary/20 bg-primary/[0.06] p-4">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          <Sparkles className="size-4 text-primary" />
          Exploring the demo?
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Use any email and a password of 6 or more characters. Everything you see is local sample
          data — no real account is created.
        </p>
        <Button variant="outline" size="sm" className="w-fit" onClick={fillDemoCredentials}>
          Fill demo credentials
        </Button>
      </div>

      <p className="text-center text-sm text-muted-foreground">
        New to MeetMind?{' '}
        <Link to="/signup" className="font-medium text-primary underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  )
}

import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CircleAlert, Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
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
import { cn } from '@/lib/utils'

interface FormErrors {
  name?: string
  email?: string
  password?: string
  terms?: string
  form?: string
}

function passwordScore(password: string) {
  if (!password) return 0
  let score = 0
  if (password.length >= 8) score += 1
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1
  return score
}

const STRENGTH_LABELS = ['Too short', 'Weak', 'Good', 'Strong'] as const

export function SignupPage() {
  const navigate = useNavigate()
  const { signUp } = useMeetMind()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const score = useMemo(() => passwordScore(password), [password])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: FormErrors = {}
    const cleanName = name.trim()
    const cleanEmail = email.trim()

    if (cleanName.length < 2) next.name = 'Enter your full name.'
    if (!cleanEmail) next.email = 'Enter your work email.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) next.email = 'That email address doesn’t look right.'
    if (!password) next.password = 'Create a password.'
    else if (password.length < 8) next.password = 'Use at least 8 characters.'
    if (!agreed) next.terms = 'Please accept the demo terms to continue.'

    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSubmitting(true)
    try {
      const profile = await signUp(cleanName, cleanEmail, password)
      toast.success(`Welcome to MeetMind, ${firstName(profile.name)}`, {
        description: 'Your demo workspace is ready with sample meetings.',
      })
      navigate('/app')
    } catch {
      setErrors({ form: 'We couldn’t create your workspace right now. Please try again.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Create your workspace"
      subtitle="Start turning recordings into transcripts, summaries, decisions, and action items."
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        {errors.form && (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>Couldn’t create account</AlertTitle>
            <AlertDescription>{errors.form}</AlertDescription>
          </Alert>
        )}

        <FieldGroup className="gap-4">
          <Field data-invalid={errors.name ? true : undefined}>
            <FieldLabel htmlFor="signup-name">Full name</FieldLabel>
            <Input
              id="signup-name"
              autoComplete="name"
              placeholder="Alex Morgan"
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={errors.name ? true : undefined}
              className="h-10"
            />
            <FieldError>{errors.name}</FieldError>
          </Field>

          <Field data-invalid={errors.email ? true : undefined}>
            <FieldLabel htmlFor="signup-email">Work email</FieldLabel>
            <Input
              id="signup-email"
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
            <FieldLabel htmlFor="signup-password">Password</FieldLabel>
            <InputGroup className="h-10">
              <InputGroupInput
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="At least 8 characters"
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
            <div className="flex items-center gap-2" aria-live="polite">
              <div className="flex flex-1 gap-1">
                {[0, 1, 2].map((index) => (
                  <span
                    key={index}
                    className={cn(
                      'h-1 flex-1 rounded-full transition-colors',
                      index < score
                        ? score === 1
                          ? 'bg-destructive'
                          : score === 2
                            ? 'bg-warning'
                            : 'bg-success'
                        : 'bg-muted',
                    )}
                  />
                ))}
              </div>
              <span className="w-16 text-right text-[11px] text-muted-foreground">
                {password ? STRENGTH_LABELS[score] : ''}
              </span>
            </div>
            <FieldError>{errors.password}</FieldError>
            <FieldDescription>
              Mix upper and lower case letters with a number or symbol for a stronger password.
            </FieldDescription>
          </Field>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-start gap-2">
              <Checkbox
                id="signup-terms"
                checked={agreed}
                onCheckedChange={(checked) => setAgreed(Boolean(checked))}
                aria-invalid={errors.terms ? true : undefined}
                className="mt-0.5"
              />
              <Label htmlFor="signup-terms" className="text-sm leading-relaxed font-normal text-muted-foreground">
                I agree to the demo terms and privacy notice. This workspace uses local sample
                data only.
              </Label>
            </div>
            <FieldError>{errors.terms}</FieldError>
          </div>
        </FieldGroup>

        <Button type="submit" size="lg" className="h-10 w-full" disabled={submitting}>
          {submitting ? (
            <>
              <Spinner data-icon="inline-start" />
              Creating workspace…
            </>
          ) : (
            'Create account'
          )}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-primary underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  )
}

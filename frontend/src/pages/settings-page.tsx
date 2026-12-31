import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  BellRing,
  CircleAlert,
  Palette,
  Save,
  SlidersHorizontal,
  Sparkles,
  UserRound,
} from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { PageHeader, PersonAvatar } from '@/components/shared/basics'
import type { NotificationSettings, UserPreferences } from '@/data/types'
import { useMeetMind } from '@/store/meetmind-store'
import { cn } from '@/lib/utils'

const LANGUAGE_OPTIONS = [
  { value: 'English (US)', label: 'English (US)' },
  { value: 'English (UK)', label: 'English (UK)' },
  { value: 'Español', label: 'Español' },
  { value: 'Deutsch', label: 'Deutsch' },
  { value: 'Français', label: 'Français' },
  { value: '日本語', label: '日本語' },
]

const TIMEZONE_OPTIONS = [
  { value: 'America/Los_Angeles', label: 'Los Angeles (UTC−08:00)' },
  { value: 'America/New_York', label: 'New York (UTC−05:00)' },
  { value: 'Europe/London', label: 'London (UTC+00:00)' },
  { value: 'Europe/Berlin', label: 'Berlin (UTC+01:00)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (UTC+09:00)' },
]

const VIEW_OPTIONS = [
  { value: 'grid', label: 'Grid view' },
  { value: 'list', label: 'List view' },
]

const SECTION_LINKS = [
  { id: 'profile', label: 'Profile', icon: UserRound },
  { id: 'account', label: 'Account preferences', icon: SlidersHorizontal },
  { id: 'appearance', label: 'Theme', icon: Palette },
  { id: 'notifications', label: 'Notifications', icon: BellRing },
]

const NOTIFICATION_COPY: {
  key: keyof NotificationSettings
  title: string
  description: string
}[] = [
  {
    key: 'meetingReady',
    title: 'Meeting ready',
    description: 'Notify me when a recording finishes transcribing and the summary is ready.',
  },
  {
    key: 'taskReminders',
    title: 'Action item reminders',
    description: 'Remind me the day before an action item assigned to me is due.',
  },
  {
    key: 'weeklyDigest',
    title: 'Weekly digest',
    description: 'A Monday summary of meetings processed, decisions made, and tasks closed.',
  },
  {
    key: 'mentions',
    title: 'Mentions in transcripts',
    description: 'Alert me when my name is mentioned in a meeting I didn’t attend.',
  },
  {
    key: 'productUpdates',
    title: 'Product updates',
    description: 'Occasional emails about new MeetMind features and early access programs.',
  },
]

interface ProfileErrors {
  name?: string
  email?: string
  role?: string
  form?: string
}

export function SettingsPage() {
  const {
    profile,
    preferences,
    notificationSettings,
    updateProfile,
    updatePreferences,
    updateNotificationSettings,
  } = useMeetMind()

  const [name, setName] = useState(profile.name)
  const [email, setEmail] = useState(profile.email)
  const [role, setRole] = useState(profile.role)
  const [company, setCompany] = useState(profile.company)
  const [profileErrors, setProfileErrors] = useState<ProfileErrors>({})
  const [savingProfile, setSavingProfile] = useState(false)

  const [language, setLanguage] = useState(profile.language)
  const [timezone, setTimezone] = useState(profile.timezone)
  const [defaultView, setDefaultView] = useState<UserPreferences['defaultView']>(
    preferences.defaultView,
  )
  const [savingAccount, setSavingAccount] = useState(false)
  const [accountError, setAccountError] = useState<string | null>(null)
  const [savingTheme, setSavingTheme] = useState(false)
  const [savingNotificationKey, setSavingNotificationKey] = useState<string | null>(null)

  useEffect(() => {
    setName(profile.name)
    setEmail(profile.email)
    setRole(profile.role)
    setCompany(profile.company)
    setLanguage(profile.language)
    setTimezone(profile.timezone)
  }, [profile])

  useEffect(() => {
    setDefaultView(preferences.defaultView)
  }, [preferences.defaultView])

  const accountDirty = useMemo(
    () =>
      language !== profile.language ||
      timezone !== profile.timezone ||
      defaultView !== preferences.defaultView,
    [language, timezone, defaultView, profile.language, profile.timezone, preferences.defaultView],
  )

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: ProfileErrors = {}
    if (name.trim().length < 2) next.name = 'Enter your full name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) next.email = 'Enter a valid email address.'
    if (role.trim().length < 2) next.role = 'Enter your role.'
    setProfileErrors(next)
    if (Object.keys(next).length > 0) return

    setSavingProfile(true)
    try {
      await updateProfile({
        ...profile,
        name: name.trim(),
        email: email.trim(),
        role: role.trim(),
        company: company.trim(),
      })
      toast.success('Profile updated', { description: 'Your details are saved to this workspace.' })
    } catch {
      setProfileErrors({ form: 'We couldn’t save your profile. Please try again.' })
    } finally {
      setSavingProfile(false)
    }
  }

  async function handleSaveAccount() {
    setAccountError(null)
    setSavingAccount(true)
    try {
      await updateProfile({ ...profile, language, timezone })
      await updatePreferences({ ...preferences, defaultView })
      toast.success('Account preferences saved')
    } catch {
      setAccountError('We couldn’t save these preferences. Please try again.')
    } finally {
      setSavingAccount(false)
    }
  }

  async function handleAppearanceChange(next: Partial<UserPreferences>) {
    const updated: UserPreferences = { ...preferences, ...next }
    setSavingTheme(true)
    try {
      await updatePreferences(updated)
      if (next.accent !== undefined) {
        toast.success(`Accent changed to ${updated.accent === 'violet' ? 'Violet' : 'Indigo'}`)
      }
      if (next.reduceMotion !== undefined) {
        toast.success(updated.reduceMotion ? 'Reduced motion enabled' : 'Reduced motion disabled')
      }
    } catch {
      toast.error('We couldn’t update your appearance settings.')
    } finally {
      setSavingTheme(false)
    }
  }

  async function handleNotificationToggle(key: keyof NotificationSettings, value: boolean) {
    setSavingNotificationKey(key)
    const updated = { ...notificationSettings, [key]: value }
    try {
      await updateNotificationSettings(updated)
      toast.success('Notification settings updated', {
        description: NOTIFICATION_COPY.find((item) => item.key === key)?.title,
      })
    } catch {
      toast.error('We couldn’t update your notification settings.')
    } finally {
      setSavingNotificationKey(null)
    }
  }

  function scrollToSection(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        description="Manage your profile, account preferences, appearance, and how MeetMind keeps you informed."
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav
          aria-label="Settings sections"
          className="flex flex-row gap-1 overflow-x-auto rounded-xl border border-border/70 bg-card/60 p-2 lg:sticky lg:top-24 lg:flex-col"
        >
          {SECTION_LINKS.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => scrollToSection(link.id)}
              className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
            >
              <link.icon className="size-4" />
              {link.label}
            </button>
          ))}
        </nav>

        <div className="flex min-w-0 flex-col gap-6">
          <Card id="profile" className="scroll-mt-28 gap-5 px-5 py-5 sm:px-6 sm:py-6">
            <CardHeader className="px-0">
              <CardTitle className="text-base font-semibold">Profile information</CardTitle>
              <CardDescription>
                This is how you appear across your workspace, transcripts, and action items.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-0">
              <form onSubmit={handleSaveProfile} noValidate className="flex flex-col gap-5">
                {profileErrors.form && (
                  <Alert variant="destructive">
                    <CircleAlert />
                    <AlertTitle>Couldn’t save profile</AlertTitle>
                    <AlertDescription>{profileErrors.form}</AlertDescription>
                  </Alert>
                )}

                <div className="flex items-center gap-4">
                  <PersonAvatar name={name || profile.name} size="lg" />
                  <div className="flex flex-col">
                    <span className="text-sm font-medium text-foreground">{name || 'Your name'}</span>
                    <span className="text-xs text-muted-foreground">
                      Initials are generated from your name · avatar uploads are not part of this demo
                    </span>
                  </div>
                </div>

                <FieldGroup className="gap-4 sm:grid sm:grid-cols-2 sm:gap-x-4">
                  <Field data-invalid={profileErrors.name ? true : undefined}>
                    <FieldLabel htmlFor="settings-name">Full name</FieldLabel>
                    <Input
                      id="settings-name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      aria-invalid={profileErrors.name ? true : undefined}
                      className="h-10"
                    />
                    <FieldError>{profileErrors.name}</FieldError>
                  </Field>

                  <Field data-invalid={profileErrors.email ? true : undefined}>
                    <FieldLabel htmlFor="settings-email">Work email</FieldLabel>
                    <Input
                      id="settings-email"
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      aria-invalid={profileErrors.email ? true : undefined}
                      className="h-10"
                    />
                    <FieldError>{profileErrors.email}</FieldError>
                  </Field>

                  <Field data-invalid={profileErrors.role ? true : undefined}>
                    <FieldLabel htmlFor="settings-role">Role</FieldLabel>
                    <Input
                      id="settings-role"
                      value={role}
                      onChange={(event) => setRole(event.target.value)}
                      aria-invalid={profileErrors.role ? true : undefined}
                      className="h-10"
                    />
                    <FieldError>{profileErrors.role}</FieldError>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="settings-company">Company</FieldLabel>
                    <Input
                      id="settings-company"
                      value={company}
                      onChange={(event) => setCompany(event.target.value)}
                      className="h-10"
                    />
                    <FieldDescription>The workspace this demo profile belongs to.</FieldDescription>
                  </Field>
                </FieldGroup>

                <div className="flex justify-end">
                  <Button type="submit" disabled={savingProfile}>
                    {savingProfile ? (
                      <>
                        <Spinner data-icon="inline-start" />
                        Saving…
                      </>
                    ) : (
                      <>
                        <Save data-icon="inline-start" />
                        Save changes
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card id="account" className="scroll-mt-28 gap-5 px-5 py-5 sm:px-6 sm:py-6">
            <CardHeader className="px-0">
              <CardTitle className="text-base font-semibold">Account preferences</CardTitle>
              <CardDescription>
                Defaults for how meetings are organized and displayed across your workspace.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-5 px-0">
              {accountError && (
                <Alert variant="destructive">
                  <CircleAlert />
                  <AlertTitle>Couldn’t save preferences</AlertTitle>
                  <AlertDescription>{accountError}</AlertDescription>
                </Alert>
              )}

              <FieldGroup className="gap-4 sm:grid sm:grid-cols-2 sm:gap-x-4">
                <Field>
                  <FieldLabel htmlFor="settings-language">Language</FieldLabel>
                  <Select items={LANGUAGE_OPTIONS} value={language} onValueChange={(next) => setLanguage(next ?? 'English (US)')}>
                    <SelectTrigger id="settings-language" className="h-10 w-full">
                      <SelectValue placeholder="Language" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {LANGUAGE_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  <FieldDescription>Used for the interface and summary tone.</FieldDescription>
                </Field>

                <Field>
                  <FieldLabel htmlFor="settings-timezone">Timezone</FieldLabel>
                  <Select items={TIMEZONE_OPTIONS} value={timezone} onValueChange={(next) => setTimezone(next ?? 'America/Los_Angeles')}>
                    <SelectTrigger id="settings-timezone" className="h-10 w-full">
                      <SelectValue placeholder="Timezone" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {TIMEZONE_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  <FieldDescription>Meeting dates and due dates are shown in this timezone.</FieldDescription>
                </Field>

                <Field>
                  <FieldLabel htmlFor="settings-view">Default meetings view</FieldLabel>
                  <Select
                    items={VIEW_OPTIONS}
                    value={defaultView}
                    onValueChange={(next) => setDefaultView((next as UserPreferences['defaultView'] | null) ?? 'grid')}
                  >
                    <SelectTrigger id="settings-view" className="h-10 w-full">
                      <SelectValue placeholder="Default view" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {VIEW_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  <FieldDescription>Used when you open the Meetings page.</FieldDescription>
                </Field>
              </FieldGroup>

              <div className="flex flex-wrap items-center justify-end gap-2">
                {accountDirty && (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setLanguage(profile.language)
                      setTimezone(profile.timezone)
                      setDefaultView(preferences.defaultView)
                      setAccountError(null)
                    }}
                  >
                    Reset
                  </Button>
                )}
                <Button onClick={() => void handleSaveAccount()} disabled={!accountDirty || savingAccount}>
                  {savingAccount ? (
                    <>
                      <Spinner data-icon="inline-start" />
                      Saving…
                    </>
                  ) : (
                    <>
                      <Save data-icon="inline-start" />
                      Save preferences
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card id="appearance" className="scroll-mt-28 gap-5 px-5 py-5 sm:px-6 sm:py-6">
            <CardHeader className="px-0">
              <CardTitle className="text-base font-semibold">Theme preferences</CardTitle>
              <CardDescription>
                MeetMind uses a dark workspace built for long review sessions. Choose the accent
                that feels right and control motion.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-6 px-0">
              <div className="flex flex-col gap-2.5">
                <Label className="text-sm font-medium text-foreground">Accent color</Label>
                <ToggleGroup
                  value={[preferences.accent]}
                  onValueChange={(value) => {
                    const next = value[0] as UserPreferences['accent'] | undefined
                    if (next && next !== preferences.accent) void handleAppearanceChange({ accent: next })
                  }}
                  variant="outline"
                  spacing={0}
                  disabled={savingTheme}
                  aria-label="Accent color"
                >
                  <ToggleGroupItem value="violet" className="gap-2 px-4">
                    <span className="size-3 rounded-full bg-[oklch(0.63_0.22_288)]" aria-hidden="true" />
                    Violet
                  </ToggleGroupItem>
                  <ToggleGroupItem value="indigo" className="gap-2 px-4">
                    <span className="size-3 rounded-full bg-[oklch(0.57_0.2_265)]" aria-hidden="true" />
                    Indigo
                  </ToggleGroupItem>
                </ToggleGroup>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Accent applies to buttons, highlights, charts, and focus rings across the app.
                </p>
              </div>

              <div className="flex items-start justify-between gap-4 rounded-xl border border-border/70 bg-background/40 p-4">
                <div className="flex flex-col gap-1">
                  <Label htmlFor="settings-reduce-motion" className="text-sm font-medium text-foreground">
                    Reduce motion
                  </Label>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Turns off waveform animation, chart transitions, and entrance animations. Useful
                    for motion sensitivity or slower devices.
                  </p>
                </div>
                <Switch
                  id="settings-reduce-motion"
                  checked={preferences.reduceMotion}
                  disabled={savingTheme}
                  onCheckedChange={(checked) => void handleAppearanceChange({ reduceMotion: Boolean(checked) })}
                />
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-background/40 p-4">
                <span
                  className={cn(
                    'flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary ring-1 ring-primary/20',
                  )}
                >
                  <Sparkles className="size-4" />
                </span>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-foreground">Dark theme · active</span>
                  <span className="text-xs text-muted-foreground">
                    This demo ships with a single refined dark theme; more themes are on the roadmap.
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card id="notifications" className="scroll-mt-28 gap-5 px-5 py-5 sm:px-6 sm:py-6">
            <CardHeader className="px-0">
              <CardTitle className="text-base font-semibold">Notification settings</CardTitle>
              <CardDescription>
                Choose what MeetMind tells you about, in-app and by email. Changes save instantly.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-0">
              <ul className="flex flex-col divide-y divide-border/60">
                {NOTIFICATION_COPY.map((item) => (
                  <li key={item.key} className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-col gap-1">
                      <Label htmlFor={`notification-${item.key}`} className="text-sm font-medium text-foreground">
                        {item.title}
                      </Label>
                      <p className="max-w-xl text-xs leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                    </div>
                    <Switch
                      id={`notification-${item.key}`}
                      checked={notificationSettings[item.key]}
                      disabled={savingNotificationKey === item.key}
                      onCheckedChange={(checked) => void handleNotificationToggle(item.key, Boolean(checked))}
                    />
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

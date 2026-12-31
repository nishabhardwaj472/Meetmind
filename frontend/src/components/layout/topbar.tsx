import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  CheckCheck,
  ListChecks,
  Menu as MenuIcon,
  Search,
  Settings,
  Sparkles,
  Upload,
  UserRound,
  Video,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Kbd } from '@/components/ui/kbd'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet'
import { PersonAvatar } from '@/components/shared/basics'
import { SidebarNav } from '@/components/layout/sidebar-nav'
import { CommandMenu } from '@/components/layout/command-menu'
import { useMeetMind } from '@/store/meetmind-store'
import { formatRelative } from '@/lib/format'
import { cn } from '@/lib/utils'

const PAGE_LABELS: Record<string, string> = {
  '/app': 'Dashboard',
  '/app/meetings': 'Meeting history',
  '/app/join': 'Join meeting',
  '/app/upload': 'Upload meeting',
  '/app/assistant': 'AI Assistant',
  '/app/action-items': 'Action items',
  '/app/search': 'Search',
  '/app/settings': 'Settings',
}

const NOTIFICATION_ICONS = {
  meeting: Video,
  task: ListChecks,
  system: Sparkles,
}

export function Topbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const {
    profile,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    signOut,
  } = useMeetMind()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setCommandOpen(true)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const pageLabel = location.pathname.startsWith('/app/meetings/')
    ? 'Meeting report'
    : location.pathname.startsWith('/app/join')
      ? 'Join meeting'
      : (PAGE_LABELS[location.pathname] ?? 'Workspace')

  function handleSignOut() {
    signOut()
    toast.success('Signed out of the demo workspace')
    navigate('/')
  }

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border/80 bg-background/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation"
        >
          <MenuIcon />
        </Button>

        <div className="flex min-w-0 items-center gap-2">
          <span className="text-sm font-medium text-muted-foreground">Workspace</span>
          <span className="text-muted-foreground/40">/</span>
          <span className="truncate text-sm font-medium text-foreground">{pageLabel}</span>
        </div>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="hidden h-9 w-64 items-center gap-2 rounded-lg border border-input bg-input/20 px-3 text-left text-sm text-muted-foreground transition-colors outline-none hover:bg-input/40 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 md:flex xl:w-80"
          >
            <Search className="size-4 shrink-0" />
            <span className="flex-1 truncate">Search meetings, decisions, tasks…</span>
            <Kbd className="bg-background/60">⌘K</Kbd>
          </button>
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setCommandOpen(true)}
            aria-label="Open search"
          >
            <Search />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="relative"
                  aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
                />
              }
            >
              <Bell />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-primary" />
                </span>
              )}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[min(22rem,calc(100vw-2rem))] p-0">
              <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                <span className="text-sm font-medium text-foreground">Notifications</span>
                {unreadCount > 0 && (
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => void markAllNotificationsRead()}
                    className="text-muted-foreground"
                  >
                    <CheckCheck data-icon="inline-start" />
                    Mark all read
                  </Button>
                )}
              </div>
              <DropdownMenuSeparator className="my-0" />
              <DropdownMenuGroup className="max-h-96 overflow-y-auto p-1">
                {notifications.length === 0 && (
                  <p className="px-2 py-6 text-center text-sm text-muted-foreground">
                    You&apos;re all caught up.
                  </p>
                )}
                {notifications.map((notification) => {
                  const Icon = NOTIFICATION_ICONS[notification.kind]
                  return (
                    <DropdownMenuItem
                      key={notification.id}
                      onClick={() => {
                        void markNotificationRead(notification.id)
                        if (notification.meetingId) {
                          navigate(`/app/meetings/${notification.meetingId}`)
                        }
                      }}
                      className={cn(
                        'flex items-start gap-2.5 px-2 py-2.5',
                        !notification.read && 'bg-primary/5',
                      )}
                    >
                      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                        <Icon className="size-3.5" />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="flex items-start justify-between gap-2">
                          <span
                            className={cn(
                              'text-[13px] leading-snug',
                              !notification.read ? 'font-medium text-foreground' : 'text-foreground/85',
                            )}
                          >
                            {notification.title}
                          </span>
                          {!notification.read && (
                            <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                          )}
                        </span>
                        <span className="text-xs leading-relaxed text-muted-foreground">
                          {notification.body}
                        </span>
                        <span className="text-[11px] text-muted-foreground/75">
                          {formatRelative(notification.createdAt)}
                        </span>
                      </span>
                    </DropdownMenuItem>
                  )
                })}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  aria-label="Open profile menu"
                />
              }
            >
              <PersonAvatar name={profile.name} size="sm" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="flex flex-col gap-0.5 py-1.5">
                  <span className="truncate text-sm font-medium text-foreground">{profile.name}</span>
                  <span className="truncate text-xs font-normal text-muted-foreground">
                    {profile.email}
                  </span>
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => navigate('/app/settings')}>
                  <UserRound />
                  View profile
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/app/upload')}>
                  <Upload />
                  Upload a meeting
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/app/settings')}>
                  <Settings />
                  Settings
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem variant="destructive" onClick={handleSignOut}>
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent side="left" className="w-[280px] max-w-[85vw] gap-0 p-0 sm:max-w-[280px]">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">
            Navigate between MeetMind workspace pages
          </SheetDescription>
          <SidebarNav onNavigate={() => setMobileNavOpen(false)} />
        </SheetContent>
      </Sheet>

      <CommandMenu open={commandOpen} onOpenChange={setCommandOpen} />
    </>
  )
}

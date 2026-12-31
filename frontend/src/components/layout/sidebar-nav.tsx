import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  ListChecks,
  LogIn,
  LogOut,
  Plus,
  Search,
  Settings,
  Sparkles,
  Upload,
  Video,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Logo } from '@/components/brand/logo'
import { PersonAvatar } from '@/components/shared/basics'
import { useMeetMind } from '@/store/meetmind-store'
import { cn } from '@/lib/utils'

const primaryNav = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/meetings', label: 'Meeting history', icon: Video },
  { to: '/app/join', label: 'Join meeting', icon: LogIn },
  { to: '/app/assistant', label: 'AI Assistant', icon: Sparkles },
  { to: '/app/action-items', label: 'Action items', icon: ListChecks },
  { to: '/app/search', label: 'Search', icon: Search },
]

const manageNav = [
  { to: '/app/upload', label: 'Upload meeting', icon: Upload },
  { to: '/app/settings', label: 'Settings', icon: Settings },
]

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const { profile, pendingTaskCount, overdueTaskCount, signOut } = useMeetMind()
  const navigate = useNavigate()

  function handleSignOut() {
    signOut()
    toast.success('Signed out of the demo workspace')
    navigate('/')
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'group relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
      isActive
        ? 'bg-sidebar-accent text-sidebar-accent-foreground'
        : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
    )

  return (
    <div className="flex h-full flex-col bg-sidebar">
      <div className="flex h-16 items-center border-b border-sidebar-border px-5">
        <NavLink to="/app" onClick={onNavigate} aria-label="MeetMind dashboard" className="outline-none focus-visible:ring-3 focus-visible:ring-ring/50 rounded-lg">
          <Logo />
        </NavLink>
      </div>

      <nav className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-5" aria-label="Main navigation">
        <Button
          className="w-full justify-start"
          render={<NavLink to="/app/meetings?new=1" onClick={onNavigate} />}
        >
          <Plus data-icon="inline-start" />
          New meeting
        </Button>

        <div className="flex flex-col gap-1">
          <span className="px-3 pb-1 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground/80 uppercase">
            Workspace
          </span>
          {primaryNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={linkClass}
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1/2 left-0 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-primary"
                    />
                  )}
                  <item.icon className={cn('size-4', isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground')} />
                  <span className="flex-1">{item.label}</span>
                  {item.to === '/app/action-items' && pendingTaskCount > 0 && (
                    <span className="inline-flex items-center gap-1.5">
                      {overdueTaskCount > 0 && (
                        <span
                          aria-hidden="true"
                          title={`${overdueTaskCount} overdue`}
                          className="size-1.5 rounded-full bg-destructive"
                        />
                      )}
                      <Badge variant="secondary" className="h-5 min-w-5 px-1.5 tabular-nums">
                        {pendingTaskCount}
                      </Badge>
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </div>

        <div className="flex flex-col gap-1">
          <span className="px-3 pb-1 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground/80 uppercase">
            Manage
          </span>
          {manageNav.map((item) => (
            <NavLink key={item.to} to={item.to} onClick={onNavigate} className={linkClass}>
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1/2 left-0 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-primary"
                    />
                  )}
                  <item.icon className={cn('size-4', isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground')} />
                  <span className="flex-1">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      <div className="flex flex-col gap-3 border-t border-sidebar-border p-3">
        <div className="flex flex-col gap-2 rounded-xl bg-sidebar-accent/50 p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-sidebar-foreground">Processing hours</span>
            <span className="text-muted-foreground tabular-nums">7.2 / 10</span>
          </div>
          <Progress value={72} />
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Resets on January 1 · Pro workspace
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-xl px-1.5 py-1">
          <PersonAvatar name={profile.name} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-medium text-sidebar-foreground">{profile.name}</span>
            <span className="truncate text-xs text-muted-foreground">{profile.role}</span>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground hover:text-foreground"
            onClick={handleSignOut}
            aria-label="Sign out"
          >
            <LogOut />
          </Button>
        </div>
      </div>
    </div>
  )
}

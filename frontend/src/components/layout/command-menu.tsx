import { useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  ListChecks,
  Search,
  Settings,
  Sparkles,
  Upload,
  Video,
} from 'lucide-react'
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command'
import { StatusBadge } from '@/components/shared/basics'
import { useMeetMind } from '@/store/meetmind-store'
import { formatDate } from '@/lib/format'

const pages = [
  { label: 'Dashboard', to: '/app', icon: LayoutDashboard },
  { label: 'Meetings', to: '/app/meetings', icon: Video },
  { label: 'AI Assistant', to: '/app/assistant', icon: Sparkles },
  { label: 'Action items', to: '/app/action-items', icon: ListChecks },
  { label: 'Search', to: '/app/search', icon: Search },
  { label: 'Upload meeting', to: '/app/upload', icon: Upload },
  { label: 'Settings', to: '/app/settings', icon: Settings },
]

export function CommandMenu({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const navigate = useNavigate()
  const { meetings } = useMeetMind()

  function go(to: string) {
    onOpenChange(false)
    navigate(to)
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search MeetMind"
      description="Jump to a page, open a meeting, or start an action."
      className="sm:max-w-xl"
    >
      <Command className="rounded-xl! bg-transparent p-0">
        <CommandInput placeholder="Search pages and meetings…" />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Pages">
            {pages.map((page) => (
              <CommandItem key={page.to} value={page.label} onSelect={() => go(page.to)}>
                <page.icon className="size-4 text-muted-foreground" />
                {page.label}
                <CommandShortcut>Open</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Meetings">
            {meetings.map((meeting) => (
              <CommandItem
                key={meeting.id}
                value={`${meeting.title} ${meeting.type} ${meeting.participants.map((p) => p.name).join(' ')}`}
                onSelect={() => go(`/app/meetings/${meeting.id}`)}
                className="gap-2.5"
              >
                <Video className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate">{meeting.title}</span>
                <span className="hidden text-xs text-muted-foreground sm:inline">
                  {formatDate(meeting.date, { year: undefined })}
                </span>
                <StatusBadge status={meeting.status} className="shrink-0" />
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  )
}

import { MessageSquareText, Plus, Sparkles, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useMeetMind } from '@/store/meetmind-store'
import { formatRelative } from '@/lib/format'
import { cn } from '@/lib/utils'

export function ChatHistory({ onNavigate }: { onNavigate?: () => void }) {
  const {
    sessions,
    activeSessionId,
    selectChat,
    startNewChat,
    removeChat,
    isLoadingSessions,
    isResponding,
  } = useMeetMind()

  async function handleNewChat() {
    await startNewChat()
    onNavigate?.()
  }

  function handleSelect(id: string) {
    selectChat(id)
    onNavigate?.()
  }

  async function handleDelete(id: string) {
    await removeChat(id)
    toast.success('Conversation deleted')
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-3">
        <span className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
          Chat history
        </span>
        <Button
          variant="outline"
          size="xs"
          onClick={() => void handleNewChat()}
          disabled={isResponding}
        >
          <Plus data-icon="inline-start" />
          New chat
        </Button>
      </div>

      <div className="scrollbar-thin flex-1 overflow-y-auto px-2 pb-3">
        {isLoadingSessions && sessions.length === 0 ? (
          <div className="flex flex-col gap-2 px-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="animate-shimmer h-12 rounded-lg" />
            ))}
          </div>
        ) : sessions.length === 0 ? (
          <p className="px-3 py-6 text-center text-xs leading-relaxed text-muted-foreground">
            No conversations yet. Ask a question to start your first thread.
          </p>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {sessions.map((session) => {
              const isActive = session.id === activeSessionId
              return (
                <li
                  key={session.id}
                  className={cn(
                    'group flex items-center gap-1 rounded-lg pr-1 transition-colors',
                    isActive ? 'bg-primary/12' : 'hover:bg-muted/60',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => handleSelect(session.id)}
                    aria-current={isActive ? 'true' : undefined}
                    className="flex min-w-0 flex-1 items-start gap-2.5 rounded-lg px-3 py-2.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <MessageSquareText
                      className={cn(
                        'mt-0.5 size-4 shrink-0',
                        isActive ? 'text-primary' : 'text-muted-foreground',
                      )}
                    />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span
                        className={cn(
                          'truncate text-sm',
                          isActive ? 'font-medium text-foreground' : 'text-foreground/85',
                        )}
                      >
                        {session.title}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {formatRelative(session.updatedAt)}
                      </span>
                    </span>
                  </button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Delete conversation: ${session.title}`}
                    onClick={() => void handleDelete(session.id)}
                    className="shrink-0 text-muted-foreground/60 opacity-0 transition-opacity hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100"
                  >
                    <Trash2 />
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="m-3 flex items-start gap-2.5 rounded-xl border border-border/70 bg-background/50 p-3">
        <Sparkles className="mt-0.5 size-3.5 shrink-0 text-primary" />
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Answers come only from meetings in this workspace, and every answer links back to the
          moments it came from.
        </p>
      </div>
    </div>
  )
}

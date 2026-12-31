import { Link } from 'react-router-dom'
import { ArrowUpRight, Clock, Sparkles, Video } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatDate, formatTimestamp } from '@/lib/format'
import type { ChatMessage } from '@/data/types'

export function MessageBubble({
  message,
  onAsk,
  askDisabled,
}: {
  message: ChatMessage
  onAsk: (question: string) => void
  askDisabled?: boolean
}) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[88%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-sm leading-relaxed text-primary-foreground shadow-[0_10px_30px_-18px_var(--primary)] sm:max-w-[75%]">
          {message.content}
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/25">
        <Sparkles className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-col gap-2.5">
          {message.blocks?.map((block, index) => {
            if (block.type === 'heading') {
              return (
                <h3 key={index} className="pt-0.5 text-sm font-semibold text-foreground">
                  {block.text}
                </h3>
              )
            }
            if (block.type === 'paragraph') {
              return (
                <p key={index} className="text-sm leading-relaxed text-pretty text-foreground/90">
                  {block.text}
                </p>
              )
            }
            return (
              <ul key={index} className="flex flex-col gap-2">
                {block.items.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground/90">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )
          })}
        </div>

        {message.sources && message.sources.length > 0 && (
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              Sources · {message.sources.length}
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {message.sources.map((source, index) => (
                <Link
                  key={`${source.meetingId}-${source.timestampSec}-${index}`}
                  to={`/app/meetings/${source.meetingId}?tab=transcript&t=${source.timestampSec}`}
                  className="group flex flex-col gap-1.5 rounded-xl border border-border/70 bg-background/40 p-3 transition-colors outline-none hover:border-primary/40 hover:bg-primary/[0.04] focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span className="flex items-center gap-2">
                    <Video className="size-3.5 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
                    <span className="min-w-0 flex-1 truncate text-xs font-medium text-foreground">
                      {source.meetingTitle}
                    </span>
                    <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-all group-hover:text-primary group-hover:opacity-100" />
                  </span>
                  <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span>{formatDate(source.meetingDate, { year: undefined })}</span>
                    <span className="inline-flex items-center gap-1 font-mono text-primary">
                      <Clock className="size-3" />
                      {formatTimestamp(source.timestampSec)}
                    </span>
                  </span>
                  <span className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    “{source.quote}”
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {message.followUps && message.followUps.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {message.followUps.map((followUp) => (
              <Button
                key={followUp}
                variant="outline"
                size="sm"
                className="h-auto py-1.5 text-xs whitespace-normal"
                disabled={askDisabled}
                onClick={() => onAsk(followUp)}
              >
                {followUp}
              </Button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

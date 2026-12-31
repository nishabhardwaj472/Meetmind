import { useEffect, useRef, useState } from 'react'
import { SendHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { formatTime } from '@/lib/format'
import type { RoomChatMessage } from './types'

export function ChatPanel({
  messages,
  onSend,
  className,
}: {
  messages: RoomChatMessage[]
  onSend: (text: string) => void
  className?: string
}) {
  const [text, setText] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = scrollRef.current
    if (element) element.scrollTop = element.scrollHeight
  }, [messages.length])

  function send() {
    const trimmed = text.trim()
    if (!trimmed) return
    onSend(trimmed)
    setText('')
  }

  return (
    <div className={cn('flex min-h-0 flex-1 flex-col', className)}>
      <div
        ref={scrollRef}
        role="log"
        aria-label="Meeting chat messages"
        aria-live="polite"
        className="scrollbar-thin flex-1 space-y-3 overflow-y-auto px-4 py-3"
      >
        {messages.map((message) =>
          message.system ? (
            <p
              key={message.id}
              className="bg-muted/60 text-muted-foreground mx-auto w-fit max-w-[95%] rounded-full px-3 py-1 text-center text-[11px] leading-relaxed"
            >
              {message.text}
            </p>
          ) : (
            <div
              key={message.id}
              className={cn('flex flex-col gap-1', message.fromLocal ? 'items-end' : 'items-start')}
            >
              <span className="text-muted-foreground px-1 text-[11px]">
                {message.fromLocal ? 'You' : message.author} · {formatTime(message.createdAt)}
              </span>
              <p
                className={cn(
                  'max-w-[88%] text-sm leading-relaxed break-words',
                  message.fromLocal
                    ? 'bg-primary text-primary-foreground rounded-2xl rounded-br-sm px-3 py-2'
                    : 'bg-muted text-foreground/90 rounded-2xl rounded-bl-sm px-3 py-2',
                )}
              >
                {message.text}
              </p>
            </div>
          ),
        )}
      </div>

      <div className="border-border/70 flex items-center gap-2 border-t p-3">
        <label htmlFor="meeting-chat-input" className="sr-only">
          Message everyone in the meeting
        </label>
        <Input
          id="meeting-chat-input"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return
            if (event.nativeEvent.isComposing || event.keyCode === 229) return
            event.preventDefault()
            send()
          }}
          placeholder="Message everyone…"
          autoComplete="off"
          className="h-9"
        />
        <Button type="button" size="icon" onClick={send} disabled={!text.trim()} aria-label="Send message">
          <SendHorizontal />
        </Button>
      </div>
    </div>
  )
}

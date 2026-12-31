import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowUp,
  CircleAlert,
  History,
  MessageSquareText,
  Plus,
  Sparkles,
} from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from '@/components/ui/input-group'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet'
import { Spinner } from '@/components/ui/spinner'
import { ChatHistory } from '@/components/assistant/chat-history'
import { MessageBubble } from '@/components/assistant/message-bubble'
import { SUGGESTED_QUESTIONS } from '@/data/mock-data'
import { useMeetMind } from '@/store/meetmind-store'

export function AssistantPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    activeSession,
    sessions,
    activeSessionId,
    isResponding,
    chatError,
    isLoadingSessions,
    meetings,
    sendMessage,
    retryLastAnswer,
    startNewChat,
    clearChatError,
  } = useMeetMind()

  const [input, setInput] = useState('')
  const [historyOpen, setHistoryOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const autoAskedRef = useRef<string | null>(null)
  const queryParam = searchParams.get('q')

  const searchableMeetings = meetings.filter((meeting) => meeting.transcript.length > 0).length
  const messages = activeSession?.messages ?? []

  useEffect(() => {
    if (!queryParam) {
      autoAskedRef.current = null
      return
    }
    if (isLoadingSessions) return
    const question = queryParam.trim()
    if (!question || autoAskedRef.current === question) return
    autoAskedRef.current = question

    const next = new URLSearchParams(searchParams)
    next.delete('q')
    setSearchParams(next, { replace: true })
    void sendMessage(question)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryParam, isLoadingSessions])

  useEffect(() => {
    const container = scrollRef.current
    if (!container) return
    container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' })
  }, [messages.length, isResponding, activeSessionId])

  function submitQuestion(question: string) {
    const trimmed = question.trim()
    if (!trimmed || isResponding) return
    clearChatError()
    setInput('')
    void sendMessage(trimmed)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    submitQuestion(input)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Enter' || event.shiftKey) return
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    event.preventDefault()
    submitQuestion(input)
  }

  async function handleNewChat() {
    await startNewChat()
    setInput('')
    setHistoryOpen(false)
    textareaRef.current?.focus()
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] min-h-[600px] flex-col overflow-hidden rounded-2xl border border-border/70 bg-card/40 lg:h-[calc(100vh-8.5rem)]">
      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-[272px] shrink-0 flex-col border-r border-border/70 bg-card/40 lg:flex">
          <ChatHistory />
        </aside>

        <section className="flex min-h-0 min-w-0 flex-1 flex-col">
          <header className="flex items-center gap-3 border-b border-border/70 px-4 py-3.5 sm:px-6">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/25">
              <Sparkles className="size-4" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <h1 className="truncate font-display text-base font-semibold text-foreground">
                AI Assistant
              </h1>
              <p className="truncate text-xs text-muted-foreground">
                Grounded in {searchableMeetings} meetings · Every answer cites its sources
              </p>
            </div>
            <Button
              variant="outline"
              size="icon"
              className="lg:hidden"
              onClick={() => setHistoryOpen(true)}
              aria-label="Open chat history"
            >
              <History />
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="lg:hidden"
              onClick={() => void handleNewChat()}
              disabled={isResponding}
            >
              <Plus data-icon="inline-start" />
              New chat
            </Button>
          </header>

          <div
            ref={scrollRef}
            className="scrollbar-thin flex min-h-0 flex-1 flex-col overflow-y-auto"
          >
            <div
              role="log"
              aria-label="Conversation with MeetMind"
              aria-live="polite"
              className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6"
            >
              {isLoadingSessions && sessions.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 py-10">
                  <Spinner className="size-5 text-primary" />
                  <p className="text-sm text-muted-foreground">Loading your conversations…</p>
                </div>
              ) : messages.length === 0 && !isResponding ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-6 py-6 text-center">
                  <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/12 text-primary ring-1 ring-primary/25">
                    <Sparkles className="size-6" />
                  </span>
                  <div className="flex max-w-lg flex-col gap-2">
                    <h2 className="font-display text-xl font-semibold text-balance text-foreground sm:text-2xl">
                      Ask your meeting memory
                    </h2>
                    <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
                      Decisions, owners, deadlines, or what a customer actually said — MeetMind
                      answers from your transcripts and shows the moment behind every answer.
                    </p>
                  </div>
                  <div className="grid w-full max-w-xl grid-cols-1 gap-2 sm:grid-cols-2">
                    {SUGGESTED_QUESTIONS.map((question) => (
                      <button
                        key={question}
                        type="button"
                        onClick={() => submitQuestion(question)}
                        disabled={isResponding}
                        className="group flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-background/50 px-4 py-3 text-left text-sm text-foreground/90 transition-all outline-none hover:border-primary/40 hover:bg-primary/[0.05] focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
                      >
                        <span className="flex items-center gap-2.5">
                          <MessageSquareText className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
                          {question}
                        </span>
                        <ArrowUp className="size-3.5 shrink-0 rotate-45 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {messages.map((message) => (
                    <MessageBubble
                      key={message.id}
                      message={message}
                      onAsk={submitQuestion}
                      askDisabled={isResponding}
                    />
                  ))}

                  {isResponding && (
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/25">
                        <Sparkles className="size-4" />
                      </span>
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-2.5 rounded-xl border border-border/70 bg-background/50 px-3.5 py-2.5 text-sm text-muted-foreground">
                          <Spinner className="size-4 text-primary" />
                          Searching {searchableMeetings} meetings for sources…
                        </div>
                        <div className="flex gap-1.5" aria-hidden="true">
                          <span className="animate-shimmer h-3 w-40 rounded-md" />
                          <span className="animate-shimmer h-3 w-24 rounded-md" />
                        </div>
                      </div>
                    </div>
                  )}

                  {chatError && (
                    <Alert variant="destructive" className="bg-card">
                      <CircleAlert />
                      <AlertTitle>MeetMind couldn&apos;t answer that</AlertTitle>
                      <AlertDescription className="flex flex-col gap-3">
                        <span>{chatError}</span>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => void retryLastAnswer()}
                            disabled={isResponding}
                          >
                            Try again
                          </Button>
                          <Button variant="ghost" size="sm" onClick={clearChatError}>
                            Dismiss
                          </Button>
                        </div>
                      </AlertDescription>
                    </Alert>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="border-t border-border/70 bg-background/40 px-4 py-4 sm:px-6">
            <form onSubmit={handleSubmit} className="mx-auto w-full max-w-3xl">
              <label htmlFor="assistant-input" className="sr-only">
                Ask a question about your meetings
              </label>
              <InputGroup className="items-end gap-2 rounded-2xl bg-card/80 py-1.5 pr-2 shadow-[0_20px_50px_-35px_var(--primary)]">
                <InputGroupTextarea
                  ref={textareaRef}
                  id="assistant-input"
                  rows={1}
                  placeholder="Ask anything about your meetings…"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={handleKeyDown}
                  className="max-h-40 min-h-10 px-3 py-2 text-sm leading-relaxed"
                />
                <InputGroupAddon align="inline-end" className="self-end pb-0.5">
                  <InputGroupButton
                    type="submit"
                    size="icon-sm"
                    variant="default"
                    disabled={!input.trim() || isResponding}
                    aria-label="Send message"
                    className="rounded-lg"
                  >
                    {isResponding ? <Spinner /> : <ArrowUp />}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              <p className="mt-2 text-center text-[11px] leading-relaxed text-muted-foreground">
                Press Enter to send · Shift + Enter for a new line · MeetMind only answers from
                meetings in this workspace.
              </p>
            </form>
          </div>
        </section>
      </div>

      <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
        <SheetContent side="left" className="w-[300px] max-w-[88vw] gap-0 p-0 sm:max-w-[300px]">
          <SheetTitle className="sr-only">Chat history</SheetTitle>
          <SheetDescription className="sr-only">
            Switch between conversations or start a new chat
          </SheetDescription>
          <ChatHistory onNavigate={() => setHistoryOpen(false)} />
        </SheetContent>
      </Sheet>
    </div>
  )
}

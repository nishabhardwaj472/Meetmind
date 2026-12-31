import { useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  AudioLines,
  CircleAlert,
  CircleCheck,
  FileAudio,
  FileVideo,
  Info,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Video,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Spinner } from '@/components/ui/spinner'
import { PageHeader, StatusBadge } from '@/components/shared/basics'
import { ProcessingSteps } from '@/components/upload/processing-steps'
import { ACCEPTED_UPLOAD_TYPES, MAX_UPLOAD_BYTES } from '@/data/mock-data'
import type { Meeting, UploadInput, UploadProgress } from '@/data/types'
import { useMeetMind } from '@/store/meetmind-store'
import { formatBytes, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'

type UploadPhase = 'idle' | 'selected' | 'processing' | 'completed' | 'failed'

interface SelectedFile extends UploadInput {
  file?: File
}

function extensionOf(name: string) {
  const dot = name.lastIndexOf('.')
  return dot === -1 ? '' : name.slice(dot).toLowerCase()
}

function validateFile(file: File): string | null {
  const extension = extensionOf(file.name)
  if (!ACCEPTED_UPLOAD_TYPES.includes(extension)) {
    return `“${file.name}” isn’t a supported format. Upload an MP3, WAV, M4A, or MP4 file.`
  }
  if (file.size === 0) return 'That file is empty. Choose a recording with audio in it.'
  if (file.size > MAX_UPLOAD_BYTES) return 'That file is larger than 2 GB. Trim the recording or split it into parts.'
  return null
}

export function UploadPage() {
  const navigate = useNavigate()
  const { uploadRecording, meetings } = useMeetMind()
  const inputRef = useRef<HTMLInputElement>(null)
  const [phase, setPhase] = useState<UploadPhase>('idle')
  const [selected, setSelected] = useState<SelectedFile | null>(null)
  const [progress, setProgress] = useState<UploadProgress | null>(null)
  const [dragActive, setDragActive] = useState(false)
  const [fileError, setFileError] = useState<string | null>(null)
  const [processingError, setProcessingError] = useState<string | null>(null)
  const [result, setResult] = useState<Meeting | null>(null)

  const recentUploads = meetings.slice(0, 3)

  function chooseFile(nextFile: File | undefined) {
    if (!nextFile) return
    const error = validateFile(nextFile)
    if (error) {
      setFileError(error)
      setSelected(null)
      setPhase('idle')
      return
    }
    setFileError(null)
    setSelected({
      fileName: nextFile.name,
      fileSize: nextFile.size,
      fileType: nextFile.type || `audio/${extensionOf(nextFile.name).replace('.', '')}`,
      file: nextFile,
    })
    setPhase('selected')
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    chooseFile(event.target.files?.[0])
    event.target.value = ''
  }

  function handleDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault()
    setDragActive(false)
    chooseFile(event.dataTransfer.files?.[0])
  }

  function resetAll() {
    setSelected(null)
    setProgress(null)
    setResult(null)
    setFileError(null)
    setProcessingError(null)
    setPhase('idle')
  }

  async function startProcessing(input: UploadInput) {
    setProcessingError(null)
    setProgress({ stage: 'uploading', percent: 1 })
    setPhase('processing')

    try {
      const meeting = await uploadRecording(input, (next) => setProgress(next))
      setResult(meeting)
      setPhase('completed')
      toast.success('Meeting processed', {
        description: `“${meeting.title}” is transcribed and summarized.`,
      })
    } catch (error) {
      setProcessingError(
        error instanceof Error ? error.message : 'Processing failed before the meeting was saved.',
      )
      setPhase('failed')
    }
  }

  function processSelected() {
    if (!selected) return
    void startProcessing({
      fileName: selected.fileName,
      fileSize: selected.fileSize,
      fileType: selected.fileType,
    })
  }

  function processSample() {
    void startProcessing({
      fileName: 'q4-win-loss-review.mp3',
      fileSize: 23_593_574,
      fileType: 'audio/mpeg',
      isSample: true,
    })
  }

  function retryProcessing() {
    if (selected) {
      processSelected()
    } else {
      processSample()
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Capture"
        title="Upload a meeting"
        description="Drop in a recording and MeetMind will transcribe it, summarize it, and extract the decisions and action items — usually in under three minutes."
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="gap-5 self-start px-5 py-5 sm:px-6 sm:py-6">
          <CardHeader className="px-0">
            <CardTitle className="text-base font-semibold">
              {phase === 'processing'
                ? 'Processing your recording'
                : phase === 'completed'
                  ? 'Your meeting is ready'
                  : 'Add a recording'}
            </CardTitle>
            <CardDescription className="leading-relaxed">
              {phase === 'idle' && 'Drag and drop an audio or video file, or choose one from your device.'}
              {phase === 'selected' && 'Check the file details below, then start processing.'}
              {phase === 'processing' && 'Keep this tab open while MeetMind builds your meeting memory.'}
              {phase === 'completed' && 'The transcript, summary, decisions, and action items are saved to your workspace.'}
              {phase === 'failed' && 'Something interrupted processing. You can retry without losing the file.'}
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-5 px-0">
            {fileError && (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertTitle>That file can’t be uploaded</AlertTitle>
                <AlertDescription>{fileError}</AlertDescription>
              </Alert>
            )}

            {(phase === 'idle' || phase === 'selected') && (
              <>
                <input
                  ref={inputRef}
                  id="meeting-file"
                  type="file"
                  accept=".mp3,.wav,.m4a,.mp4,audio/mpeg,audio/wav,audio/x-m4a,audio/mp4,video/mp4"
                  onChange={handleInputChange}
                  className="sr-only"
                  aria-describedby="upload-help"
                />

                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  onDragOver={(event) => {
                    event.preventDefault()
                    setDragActive(true)
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={handleDrop}
                  className={cn(
                    'flex w-full flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:py-12',
                    dragActive
                      ? 'border-primary bg-primary/10'
                      : 'border-border bg-background/40 hover:border-primary/50 hover:bg-primary/[0.04]',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-14 items-center justify-center rounded-2xl bg-primary/12 text-primary ring-1 ring-primary/25 transition-transform',
                      dragActive && 'scale-105',
                    )}
                  >
                    <UploadCloud className="size-6" />
                  </span>
                  <span className="flex flex-col gap-1.5">
                    <span className="font-display text-base font-semibold text-foreground">
                      {dragActive ? 'Drop the recording to upload' : 'Drag and drop your recording here'}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      or <span className="font-medium text-primary">browse files</span> from your device
                    </span>
                  </span>
                  <span
                    id="upload-help"
                    className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-muted-foreground"
                  >
                    <span>MP3, WAV, M4A, MP4</span>
                    <span className="text-muted-foreground/40">·</span>
                    <span>Up to 2 GB</span>
                    <span className="text-muted-foreground/40">·</span>
                    <span>One meeting per file</span>
                  </span>
                </button>

                {selected && (
                  <div className="flex flex-col gap-3 rounded-xl border border-border/80 bg-background/50 p-4 sm:flex-row sm:items-center">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary ring-1 ring-primary/20">
                      {extensionOf(selected.fileName) === '.mp4' ? (
                        <FileVideo className="size-5" />
                      ) : (
                        <FileAudio className="size-5" />
                      )}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-sm font-medium text-foreground">
                        {selected.fileName}
                      </span>
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                        <span>{formatBytes(selected.fileSize)}</span>
                        <span className="text-muted-foreground/40">·</span>
                        <span className="uppercase">
                          {extensionOf(selected.fileName).replace('.', '') || selected.fileType}
                        </span>
                        <span className="text-muted-foreground/40">·</span>
                        <span>Ready to process</span>
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={resetAll}
                      aria-label={`Remove ${selected.fileName}`}
                      className="self-start text-muted-foreground sm:self-center"
                    >
                      <X />
                    </Button>
                  </div>
                )}

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Button
                    size="lg"
                    className="h-10 w-full sm:w-auto"
                    disabled={!selected}
                    onClick={processSelected}
                  >
                    <UploadCloud data-icon="inline-start" />
                    Upload &amp; process
                  </Button>
                  <div className="flex items-center gap-2 sm:ml-auto">
                    <span className="hidden text-xs text-muted-foreground sm:inline">No recording handy?</span>
                    <Button variant="outline" size="lg" className="h-10 w-full sm:w-auto" onClick={processSample}>
                      <Sparkles data-icon="inline-start" />
                      Try a sample demo meeting
                    </Button>
                  </div>
                </div>
              </>
            )}

            {phase === 'processing' && (
              <>
                {selected && (
                  <div className="flex items-center gap-3 rounded-xl border border-border/80 bg-background/50 px-4 py-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                      <AudioLines className="size-4" />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-medium text-foreground">
                        {selected.fileName}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatBytes(selected.fileSize)} · uploading securely
                      </span>
                    </div>
                  </div>
                )}
                <ProcessingSteps progress={progress} />
              </>
            )}

            {phase === 'failed' && (
              <div className="flex flex-col gap-4">
                <Alert variant="destructive">
                  <CircleAlert />
                  <AlertTitle>Processing was interrupted</AlertTitle>
                  <AlertDescription>
                    {processingError ?? 'Something went wrong while processing the recording.'}
                  </AlertDescription>
                </Alert>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={retryProcessing}>Try again</Button>
                  <Button variant="outline" onClick={resetAll}>
                    Choose a different file
                  </Button>
                </div>
              </div>
            )}

            {phase === 'completed' && result && (
              <div className="flex flex-col gap-5">
                <div className="flex flex-col items-center gap-4 rounded-2xl border border-success/25 bg-success/[0.06] px-6 py-8 text-center">
                  <span className="flex size-14 items-center justify-center rounded-full bg-success/15 text-success ring-1 ring-success/25">
                    <CircleCheck className="size-7" />
                  </span>
                  <div className="flex flex-col gap-1.5">
                    <span className="font-display text-lg font-semibold text-foreground">
                      {result.title}
                    </span>
                    <span className="text-sm leading-relaxed text-muted-foreground">
                      {result.decisions.length} decisions, {result.keyPoints.length} key points, and a
                      searchable transcript are ready.
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <Button size="lg" className="h-10" onClick={() => navigate(`/app/meetings/${result.id}`)}>
                      Open meeting
                      <ArrowRight data-icon="inline-end" />
                    </Button>
                    <Button size="lg" variant="outline" className="h-10" onClick={resetAll}>
                      Upload another
                    </Button>
                  </div>
                </div>
                <ProcessingSteps progress={{ stage: 'completed', percent: 100 }} />
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <Card className="gap-4 px-5 py-5">
            <CardHeader className="px-0">
              <CardDescription className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wide text-primary uppercase">
                <Sparkles className="size-3.5" />
                Sample demo
              </CardDescription>
              <CardTitle className="text-base font-semibold">See it without a recording</CardTitle>
              <CardDescription className="leading-relaxed">
                The sample runs a full 24-minute win-loss review through every processing step so you
                can explore the transcript, summary, decisions, and action items right away.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-0">
              <Button
                variant="outline"
                className="w-full"
                onClick={processSample}
                disabled={phase === 'processing'}
              >
                {phase === 'processing' ? (
                  <>
                    <Spinner data-icon="inline-start" />
                    Processing…
                  </>
                ) : (
                  <>
                    <Sparkles data-icon="inline-start" />
                    Run the sample meeting
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          <Card className="gap-4 px-5 py-5">
            <CardHeader className="px-0">
              <CardTitle className="text-base font-semibold">For the cleanest results</CardTitle>
            </CardHeader>
            <CardContent className="px-0">
              <ul className="flex flex-col gap-3 text-sm text-muted-foreground">
                {[
                  { icon: AudioLines, text: 'Use a recording where every speaker is clearly audible.' },
                  { icon: ShieldCheck, text: 'Recordings stay private to your workspace.' },
                  { icon: Info, text: 'One meeting per file — split day-long recordings for better summaries.' },
                  { icon: Video, text: 'Video files are supported; MeetMind processes the audio track.' },
                ].map((tip) => (
                  <li key={tip.text} className="flex items-start gap-2.5">
                    <tip.icon className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span className="leading-relaxed">{tip.text}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card className="gap-4 px-5 py-5">
            <CardHeader className="px-0">
              <CardTitle className="text-base font-semibold">Recent uploads</CardTitle>
              <CardDescription>Latest recordings in your workspace.</CardDescription>
            </CardHeader>
            <CardContent className="px-0">
              <ul className="flex flex-col">
                {recentUploads.map((meeting, index) => (
                  <li key={meeting.id}>
                    {index > 0 && <Separator className="my-1" />}
                    <Link
                      to={`/app/meetings/${meeting.id}`}
                      className="group flex items-center gap-3 rounded-lg py-2.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="truncate text-sm font-medium text-foreground transition-colors group-hover:text-primary">
                          {meeting.title}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {formatDate(meeting.date, { year: undefined })}
                        </span>
                      </div>
                      <StatusBadge status={meeting.status} />
                    </Link>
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

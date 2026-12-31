import {
  CURRENT_USER,
  DEFAULT_NOTIFICATION_SETTINGS,
  MOCK_ACTION_ITEMS,
  MOCK_ACTIVITY,
  MOCK_MEETINGS,
  MOCK_NOTIFICATIONS,
  MOCK_SESSIONS,
} from '@/data/mock-data'
import { buildAiReportFromMeeting, buildLiveReportContent } from '@/data/live-report'
import type {
  ActionItem,
  ActivityPoint,
  AppNotification,
  AssistantBlock,
  AssistantReply,
  AssistantSource,
  ChatMessage,
  ChatSession,
  CreateMeetingInput,
  DashboardStats,
  Decision,
  FinalizeLiveMeetingInput,
  Meeting,
  MeetingLocation,
  NotificationSettings,
  RecordingConsent,
  SearchResult,
  SearchResultType,
  UploadInput,
  UploadProgress,
  UserPreferences,
  UserProfile,
} from '@/data/types'

/**
 * Mock implementation of the MeetMind API.
 * Every function is async and returns plain data so it can be swapped for real
 * Node.js API calls (LiveKit, PostgreSQL, AI backend) without touching components
 * or the store.
 *
 * Until those services exist, created meetings, live recordings, tasks and
 * notifications are mirrored into localStorage so invitation links opened in
 * another tab resolve to the same mock workspace. Recording blob URLs are
 * intentionally never persisted — they only live for the current session.
 */

const STORAGE_KEY = 'meetmind:mock-workspace:v1'

interface PersistedWorkspace {
  meetings?: Meeting[]
  tasks?: ActionItem[]
  notifications?: AppNotification[]
}

function readPersistedWorkspace(): PersistedWorkspace | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as PersistedWorkspace
    if (!parsed || !Array.isArray(parsed.meetings) || !Array.isArray(parsed.tasks)) return null
    return parsed
  } catch {
    return null
  }
}

function createSeedWorkspace() {
  return {
    meetings: structuredClone(MOCK_MEETINGS),
    tasks: structuredClone(MOCK_ACTION_ITEMS),
    notifications: structuredClone(MOCK_NOTIFICATIONS),
    sessions: structuredClone(MOCK_SESSIONS),
    profile: structuredClone(CURRENT_USER),
    preferences: { accent: 'violet', reduceMotion: false, defaultView: 'grid' } as UserPreferences,
    notificationSettings: { ...DEFAULT_NOTIFICATION_SETTINGS } as NotificationSettings,
  }
}

const persisted = readPersistedWorkspace()
const db = {
  ...createSeedWorkspace(),
  ...(persisted
    ? {
        meetings: persisted.meetings ?? [],
        tasks: persisted.tasks ?? [],
        notifications: persisted.notifications ?? [],
      }
    : {}),
}

function persist() {
  if (typeof window === 'undefined') return
  try {
    const meetings = db.meetings.map((meeting) =>
      meeting.recording?.blobUrl
        ? { ...meeting, recording: { ...meeting.recording, blobUrl: undefined } }
        : meeting,
    )
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ meetings, tasks: db.tasks, notifications: db.notifications }),
    )
  } catch {
    // Storage can be unavailable (private mode, quota). The in-memory mock keeps working.
  }
}

function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms))
}

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`
}

// ---------------------------------------------------------------------------
// Meeting metadata normalization (location, recording, AI report)
// ---------------------------------------------------------------------------

const VENUE_DEFAULTS: Record<string, MeetingLocation> = {
  'm-005': { kind: 'venue', venueName: 'The Lancaster Room', address: 'San Francisco, CA' },
  'm-008': { kind: 'venue', venueName: 'Boardroom B, Northstar HQ', address: '400 Mission St, San Francisco' },
}

const ROOM_CODE_DEFAULTS: Record<string, string> = {
  'm-001': 'mnm-q1rd-26',
  'm-002': 'mnm-pipe-26',
  'm-003': 'mnm-onbd-ux',
  'm-004': 'mnm-stnd-28',
  'm-005': 'mnm-cab-win',
  'm-006': 'mnm-brnd-q1',
  'm-007': 'mnm-11-maya',
  'm-008': 'mnm-brd-26',
  'm-009': 'mnm-zoom-kick',
  'm-010': 'mnm-vndr-demo',
}

const ROOM_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'

function generateRoomCode() {
  const existing = new Set(db.meetings.map((meeting) => meeting.roomCode?.toLowerCase()))
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const chunk = () =>
      Array.from({ length: 4 }, () => ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)]).join('')
    const code = `mnm-${chunk()}-${chunk()}`
    if (!existing.has(code)) return code
  }
  return `mnm-${Math.random().toString(36).slice(2, 10)}`
}

function roomCodeForMeeting(meeting: Meeting) {
  return ROOM_CODE_DEFAULTS[meeting.id] ?? `mnm-${meeting.id.replace(/^m-/, '')}`
}

function buildConsent(
  meeting: Meeting,
  required: boolean,
  status: RecordingConsent['status'] = 'pending',
): RecordingConsent[] {
  const names = Array.from(
    new Set([meeting.host, ...meeting.participants.map((person) => person.name)].filter(Boolean)),
  )
  return names.map((name, index) => {
    const person = meeting.participants.find((item) => item.name === name)
    const respondedAt =
      status === 'granted'
        ? new Date(new Date(meeting.date).getTime() + index * 4200 + 2000).toISOString()
        : undefined
    return {
      participantId: person?.id ?? (name === meeting.host ? 'p-host' : `p-guest-${index}`),
      name,
      required,
      status: required ? status : 'not_required',
      respondedAt,
    }
  })
}

function defaultRecordingFor(meeting: Meeting): NonNullable<Meeting['recording']> {
  if (meeting.status === 'scheduled') {
    const autoRecord = true
    return {
      status: autoRecord ? 'scheduled' : 'none',
      autoRecord,
      consentRequired: autoRecord,
      durationSec: 0,
      consent: buildConsent(meeting, autoRecord),
    }
  }

  if (meeting.status === 'failed') {
    return {
      status: 'available',
      autoRecord: true,
      consentRequired: true,
      durationSec: meeting.durationSec,
      sizeBytes: Math.round(meeting.durationSec * 15_000),
      format: 'WebM · 720p',
      startedAt: meeting.date,
      savedAt: new Date(new Date(meeting.date).getTime() + meeting.durationSec * 1000).toISOString(),
      consent: buildConsent(meeting, true, 'granted'),
    }
  }

  // Completed and processing meetings have their recording safely stored.
  const isProcessing = meeting.status === 'processing'
  return {
    status: 'available',
    autoRecord: true,
    consentRequired: true,
    durationSec: meeting.durationSec,
    sizeBytes: meeting.durationSec ? Math.round(meeting.durationSec * 15_000) : undefined,
    format: 'WebM · 720p',
    startedAt: meeting.date,
    savedAt: isProcessing
      ? meeting.date
      : new Date(new Date(meeting.date).getTime() + meeting.durationSec * 1000).toISOString(),
    consent: buildConsent(meeting, true, 'granted'),
  }
}

function normalizeMeeting(meeting: Meeting): Meeting {
  if (!meeting.roomCode) meeting.roomCode = roomCodeForMeeting(meeting)
  if (!meeting.location) {
    const venue = VENUE_DEFAULTS[meeting.id]
    meeting.location = venue ? { ...venue } : { kind: 'online' }
  }
  if (!meeting.recording) {
    meeting.recording = defaultRecordingFor(meeting)
  } else if (meeting.recording.consent.length === 0) {
    const required = meeting.recording.consentRequired
    meeting.recording.consent = buildConsent(
      meeting,
      required,
      meeting.recording.status === 'available' ? 'granted' : 'pending',
    )
  }
  if (!meeting.aiReport) meeting.aiReport = buildAiReportFromMeeting(meeting)
  return meeting
}

const PROCESSING_MS = 18_000

function completeProcessing(meeting: Meeting) {
  if (meeting.status !== 'processing') return
  if (!meeting.durationSec) meeting.durationSec = 240
  const generated = buildLiveReportContent(meeting)
  meeting.status = 'completed'
  meeting.summary = generated.summary
  meeting.keyPoints = generated.keyPoints
  meeting.decisions = generated.decisions
  meeting.transcript = generated.transcript
  meeting.insights = generated.insights
  meeting.aiReport = generated.aiReport
  meeting.progress = undefined
  meeting.errorMessage = undefined

  const recording = meeting.recording ?? defaultRecordingFor(meeting)
  meeting.recording = {
    ...recording,
    status: 'available',
    durationSec: meeting.durationSec,
    sizeBytes: recording.sizeBytes ?? Math.round(meeting.durationSec * 15_000),
    format: recording.format ?? 'WebM · 720p',
    startedAt: recording.startedAt ?? meeting.date,
    savedAt: recording.savedAt ?? new Date().toISOString(),
    consent: recording.consent.length
      ? recording.consent
      : buildConsent(meeting, true, 'granted'),
  }

  const existingTaskCount = db.tasks.filter((task) => task.meetingId === meeting.id).length
  if (existingTaskCount === 0) {
    generated.tasks.forEach((seed) => {
      db.tasks.push({
        id: uid('t'),
        meetingId: meeting.id,
        meetingTitle: meeting.title,
        title: seed.title,
        assignee: seed.assignee,
        dueDate: seed.dueDate,
        completed: false,
        priority: seed.priority,
        timestampSec: seed.timestampSec,
      })
    })
  }

  db.notifications.unshift({
    id: uid('n'),
    title: `Summary ready: ${meeting.title}`,
    body: `${meeting.decisions.length} decisions and ${generated.tasks.length} action items were extracted from the recording.`,
    createdAt: new Date().toISOString(),
    read: false,
    kind: 'meeting',
    meetingId: meeting.id,
  })
  persist()
}

/**
 * Advances the simulated AI pipeline based on elapsed time. Seeded processing
 * rows stay frozen until they are opened, while freshly saved live recordings
 * advance on their own.
 */
function updateProcessing(meeting: Meeting, startClock: boolean): boolean {
  if (meeting.status !== 'processing') return false
  if (!meeting.processingStartedAt) {
    if (!startClock) return false
    meeting.processingStartedAt = new Date().toISOString()
  }
  const elapsed = Date.now() - new Date(meeting.processingStartedAt).getTime()
  const ratio = Math.min(1, elapsed / PROCESSING_MS)
  if (ratio >= 1) {
    completeProcessing(meeting)
    return true
  }
  const percent = Math.min(99, Math.round(8 + ratio * 91))
  const stage =
    ratio < 0.34
      ? 'Transcribing audio'
      : ratio < 0.58
        ? 'Identifying speakers'
        : ratio < 0.8
          ? 'Extracting decisions & action items'
          : 'Generating AI summary'
  meeting.progress = { percent, stage }
  return false
}

function completedMeetings() {
  return db.meetings.filter((meeting) => meeting.status === 'completed')
}

function sortByDateDesc(meetings: Meeting[]) {
  return [...meetings].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
}

export async function listMeetings(): Promise<Meeting[]> {
  await wait(320)
  for (const meeting of db.meetings) {
    normalizeMeeting(meeting)
    updateProcessing(meeting, false)
  }
  return sortByDateDesc(structuredClone(db.meetings))
}

export async function getMeeting(id: string): Promise<Meeting | null> {
  await wait(180)
  const meeting = db.meetings.find((item) => item.id === id)
  if (!meeting) return null
  normalizeMeeting(meeting)
  updateProcessing(meeting, true)
  return structuredClone(meeting)
}

export async function createMeeting(input: CreateMeetingInput): Promise<Meeting> {
  await wait(420)
  const host = {
    id: 'p-you',
    name: db.profile.name,
    role: db.profile.role,
    email: db.profile.email,
  }
  const invitees = input.participants.filter((person) => person.name !== host.name)
  const participants = [host, ...invitees].filter(
    (person, index, list) => list.findIndex((item) => item.name === person.name) === index,
  )
  const id = uid('m')
  const autoRecord = input.autoRecord
  const date = input.instant ? new Date().toISOString() : input.date
  const location: MeetingLocation =
    input.location.kind === 'venue'
      ? {
          kind: 'venue',
          venueName: input.location.venueName?.trim() || 'Custom venue',
          address: input.location.address?.trim() || undefined,
        }
      : { kind: 'online' }

  const meeting: Meeting = {
    id,
    title: input.title.trim() || 'Untitled meeting',
    type: input.type,
    date,
    durationSec: 0,
    status: 'scheduled',
    host: host.name,
    participants,
    tags: [input.type, input.instant ? 'Instant' : 'Scheduled'],
    summary: '',
    keyPoints: [],
    decisions: [],
    transcript: [],
    location,
    roomCode: generateRoomCode(),
    recording: {
      status: autoRecord ? 'scheduled' : 'none',
      autoRecord,
      consentRequired: autoRecord,
      durationSec: 0,
      consent: participants.map((person) => ({
        participantId: person.id,
        name: person.name,
        required: autoRecord,
        status: autoRecord ? 'pending' : 'not_required',
      })),
    },
    aiReport: {
      status: 'not_started',
      executiveSummary: '',
      discussionTopics: [],
      risks: [],
      blockers: [],
      openQuestions: [],
    },
  }

  db.meetings.push(meeting)
  persist()
  return structuredClone(meeting)
}

export async function findMeetingByRoomCode(code: string): Promise<Meeting | null> {
  await wait(260)
  const clean = code.trim().toLowerCase()
  if (!clean) return null
  for (const meeting of db.meetings) {
    normalizeMeeting(meeting)
  }
  const meeting = db.meetings.find((item) => item.roomCode?.toLowerCase() === clean)
  if (!meeting) return null
  updateProcessing(meeting, false)
  return structuredClone(meeting)
}

export async function finalizeLiveMeeting(input: FinalizeLiveMeetingInput): Promise<Meeting> {
  await wait(650)
  const meeting = db.meetings.find((item) => item.id === input.meetingId)
  if (!meeting) throw new Error('This meeting is no longer available.')
  normalizeMeeting(meeting)

  const autoRecord = meeting.recording?.autoRecord ?? false
  const savedAt = new Date().toISOString()
  const durationSec = Math.max(12, Math.round(input.durationSec))
  const required = input.consent.filter((entry) => entry.required)
  const consentComplete = required.length > 0 && required.every((entry) => entry.status === 'granted')
  const recordingSaved = autoRecord && consentComplete

  meeting.date = savedAt
  meeting.durationSec = durationSec
  meeting.summary = ''
  meeting.keyPoints = []
  meeting.decisions = []
  meeting.transcript = []
  meeting.insights = undefined
  meeting.errorMessage = undefined
  meeting.liveChat = input.chat.map((line, index) => ({
    id: `${meeting.id}-live-${index}`,
    author: line.author,
    text: line.text,
    atSec: line.atSec,
    fromLocal: line.fromLocal,
  }))

  const consent: RecordingConsent[] = input.consent.map((entry) => ({
    ...entry,
    status: entry.required ? entry.status : 'not_required',
    respondedAt: entry.respondedAt ?? (entry.status === 'granted' ? savedAt : undefined),
  }))

  if (recordingSaved) {
    meeting.status = 'processing'
    meeting.recording = {
      status: 'available',
      autoRecord: true,
      consentRequired: true,
      durationSec,
      sizeBytes: input.recording?.sizeBytes ?? Math.round(durationSec * 15_000),
      format: 'WebM · 720p',
      startedAt: savedAt,
      savedAt,
      blobUrl: input.recording?.blobUrl,
      consent,
    }
    meeting.aiReport = {
      status: 'processing',
      executiveSummary: '',
      discussionTopics: [],
      risks: [],
      blockers: [],
      openQuestions: [],
    }
    meeting.progress = { percent: 8, stage: 'Transcribing audio' }
    meeting.processingStartedAt = savedAt
  } else {
    meeting.status = 'completed'
    meeting.recording = {
      status: 'none',
      autoRecord,
      consentRequired: autoRecord,
      durationSec: 0,
      consent,
    }
    meeting.aiReport = {
      status: 'not_started',
      executiveSummary: '',
      discussionTopics: [],
      risks: [],
      blockers: [],
      openQuestions: [],
    }
    meeting.progress = undefined
    meeting.processingStartedAt = undefined
  }

  persist()
  return structuredClone(meeting)
}

export async function getDashboardStats(): Promise<DashboardStats> {
  await wait(300)
  const totalActionItems = db.tasks.length
  const openActionItems = db.tasks.filter((task) => !task.completed).length
  const hoursProcessed =
    completedMeetings().reduce((sum, meeting) => sum + meeting.durationSec, 0) / 3600
  const contentMeetings = db.meetings.filter((meeting) => meeting.status !== 'scheduled')
  return {
    totalMeetings: db.meetings.length,
    meetingsTrend: 18,
    hoursProcessed: Math.round(hoursProcessed * 10) / 10,
    hoursTrend: 12,
    openActionItems,
    totalActionItems,
    transcriptsReady: contentMeetings.filter((meeting) => meeting.transcript.length > 0).length,
    transcriptsTotal: contentMeetings.length,
  }
}

export async function getWeeklyActivity(): Promise<ActivityPoint[]> {
  await wait(240)
  return structuredClone(MOCK_ACTIVITY)
}

export async function listActionItems(): Promise<ActionItem[]> {
  await wait(350)
  return structuredClone(db.tasks)
}

export async function setActionItemCompleted(id: string, completed: boolean): Promise<ActionItem> {
  await wait(320)
  const task = db.tasks.find((item) => item.id === id)
  if (!task) throw new Error('That action item no longer exists.')
  task.completed = completed
  persist()
  return structuredClone(task)
}

export async function listNotifications(): Promise<AppNotification[]> {
  await wait(200)
  return structuredClone(db.notifications).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )
}

export async function markNotificationRead(id: string): Promise<AppNotification[]> {
  await wait(120)
  const notification = db.notifications.find((item) => item.id === id)
  if (notification) notification.read = true
  persist()
  return structuredClone(db.notifications)
}

export async function markAllNotificationsRead(): Promise<AppNotification[]> {
  await wait(160)
  db.notifications.forEach((notification) => {
    notification.read = true
  })
  persist()
  return structuredClone(db.notifications)
}

export async function listChatSessions(): Promise<ChatSession[]> {
  await wait(240)
  return structuredClone(db.sessions).sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  )
}

export async function createChatSession(): Promise<ChatSession> {
  await wait(140)
  const now = new Date().toISOString()
  const session: ChatSession = {
    id: uid('chat'),
    title: 'New conversation',
    createdAt: now,
    updatedAt: now,
    messages: [],
  }
  db.sessions.unshift(session)
  return structuredClone(session)
}

export async function deleteChatSession(id: string): Promise<void> {
  await wait(160)
  db.sessions = db.sessions.filter((session) => session.id !== id)
}

export async function saveChatMessage(sessionId: string, message: ChatMessage): Promise<ChatSession | null> {
  const session = db.sessions.find((item) => item.id === sessionId)
  if (!session) return null
  session.messages.push(structuredClone(message))
  session.updatedAt = message.createdAt
  if (message.role === 'user' && session.messages.filter((m) => m.role === 'user').length === 1) {
    session.title = message.content ? message.content.slice(0, 48) : 'New conversation'
  }
  return structuredClone(session)
}

// ---------------------------------------------------------------------------
// Search
// ---------------------------------------------------------------------------

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'what', 'were', 'was', 'are', 'our', 'about',
  'from', 'have', 'has', 'did', 'does', 'into', 'your', 'you', 'will', 'can', 'how', 'who',
  'when', 'where', 'which', 'there', 'their', 'them', 'they', 'over', 'last', 'meeting',
  'meetings', 'made', 'been', 'being', 'not', 'but', 'all', 'any', 'more',
])

function tokenize(query: string): string[] {
  return query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOPWORDS.has(word))
}

function countMatches(text: string, terms: string[]): number {
  if (!terms.length) return 0
  const haystack = text.toLowerCase()
  return terms.reduce((score, term) => {
    let count = 0
    let index = haystack.indexOf(term)
    while (index !== -1) {
      count += 1
      index = haystack.indexOf(term, index + term.length)
    }
    return score + count
  }, 0)
}

export async function searchMeetings(
  query: string,
  type: SearchResultType | 'all' = 'all',
): Promise<SearchResult[]> {
  await wait(380)
  const trimmed = query.trim()
  if (!trimmed) return []

  const terms = tokenize(trimmed)
  if (!terms.length) return []

  const results: SearchResult[] = []

  for (const meeting of completedMeetings()) {
    const titleBoost = countMatches(meeting.title, terms) * 3

    if (type === 'all' || type === 'summary') {
      if (countMatches(meeting.summary, terms) > 0) {
        results.push({
          id: `${meeting.id}-summary`,
          type: 'summary',
          meetingId: meeting.id,
          meetingTitle: meeting.title,
          meetingDate: meeting.date,
          text: meeting.summary,
          score: countMatches(meeting.summary, terms) + titleBoost,
        })
      }
      meeting.keyPoints.forEach((point, index) => {
        if (countMatches(point, terms) > 0) {
          results.push({
            id: `${meeting.id}-keypoint-${index}`,
            type: 'summary',
            meetingId: meeting.id,
            meetingTitle: meeting.title,
            meetingDate: meeting.date,
            timestampSec: meeting.decisions[0]?.timestampSec,
            text: point,
            score: countMatches(point, terms) + titleBoost,
          })
        }
      })
    }

    if (type === 'all' || type === 'decision') {
      meeting.decisions.forEach((item) => {
        if (countMatches(item.text, terms) > 0) {
          results.push({
            id: `${meeting.id}-${item.id}`,
            type: 'decision',
            meetingId: meeting.id,
            meetingTitle: meeting.title,
            meetingDate: meeting.date,
            timestampSec: item.timestampSec,
            speaker: item.madeBy,
            text: item.text,
            score: countMatches(item.text, terms) + titleBoost + 1,
          })
        }
      })
    }

    if (type === 'all' || type === 'transcript') {
      meeting.transcript.forEach((segment) => {
        if (countMatches(segment.text, terms) > 0) {
          results.push({
            id: `${meeting.id}-${segment.id}`,
            type: 'transcript',
            meetingId: meeting.id,
            meetingTitle: meeting.title,
            meetingDate: meeting.date,
            timestampSec: segment.startSec,
            speaker: segment.speaker,
            text: segment.text,
            score: countMatches(segment.text, terms) + titleBoost,
          })
        }
      })
    }

    if (type === 'all' || type === 'action') {
      db.tasks
        .filter((task) => task.meetingId === meeting.id)
        .forEach((task) => {
          if (countMatches(task.title, terms) > 0) {
            results.push({
              id: `${meeting.id}-${task.id}`,
              type: 'action',
              meetingId: meeting.id,
              meetingTitle: meeting.title,
              meetingDate: meeting.date,
              timestampSec: task.timestampSec,
              speaker: task.assignee,
              text: task.title,
              score: countMatches(task.title, terms) + titleBoost + 1,
            })
          }
        })
    }
  }

  return results
    .sort((a, b) => b.score - a.score || new Date(b.meetingDate).getTime() - new Date(a.meetingDate).getTime())
    .slice(0, 24)
}

// ---------------------------------------------------------------------------
// AI assistant (deterministic, grounded in the mock meeting memory)
// ---------------------------------------------------------------------------

const FOLLOW_UPS = {
  decisions: ['What tasks were assigned to me?', 'What deadlines were discussed?'],
  tasks: ['What deadlines were discussed?', 'What decisions were made?'],
  deadlines: ['What tasks were assigned to me?', 'Summarize the last project meeting.'],
  summary: ['What decisions were made?', 'What tasks were assigned to me?'],
}

function decisionSources(decisions: { meeting: Meeting; decision: Decision }[]): AssistantSource[] {
  return decisions.map(({ meeting, decision: item }) => ({
    meetingId: meeting.id,
    meetingTitle: meeting.title,
    meetingDate: meeting.date,
    timestampSec: item.timestampSec,
    quote: item.text,
  }))
}

function taskSources(tasks: ActionItem[]): AssistantSource[] {
  return tasks
    .map((task) => {
      const meeting = db.meetings.find((item) => item.id === task.meetingId)
      if (!meeting) return null
      return {
        meetingId: meeting.id,
        meetingTitle: meeting.title,
        meetingDate: meeting.date,
        timestampSec: task.timestampSec,
        quote: task.title,
      }
    })
    .filter((source): source is AssistantSource => source !== null)
}

function meetingDateLabel(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function dueDateLabel(iso: string) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export async function askAssistant(question: string): Promise<AssistantReply> {
  await wait(1100)
  const trimmed = question.trim()
  if (!trimmed) throw new Error('Ask a question to search your meeting memory.')
  const q = trimmed.toLowerCase()
  const meetings = sortByDateDesc(completedMeetings())

  const wantsDecisions = /(decision|decide|decided|agreement|agreed)/.test(q)
  const wantsMine = /(assigned to me|my tasks|my action|for me|to me)/.test(q)
  const wantsTasks = wantsMine || /(task|assigned|action item|to-?do|follow.?up)/.test(q)
  const wantsDeadlines = /(deadline|due|timeline|by when|dates?|when is|when are)/.test(q)
  const wantsSummary = /(summarize|summary|recap|catch me up|last project|last meeting)/.test(q)

  if (wantsMine) {
    const mine = db.tasks
      .filter((task) => !task.completed && task.assignee === db.profile.name)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    if (!mine.length) {
      return {
        blocks: [{ type: 'paragraph', text: 'You have no open action items right now. Everything assigned to you is complete.' }],
        sources: [],
        followUps: ['What tasks were assigned to me?', 'What deadlines were discussed?'],
      }
    }
    return {
      blocks: [
        {
          type: 'paragraph',
          text: `You have ${mine.length} open action items. Ordered by due date:`,
        },
        {
          type: 'bullets',
          items: mine.map(
            (task) => `${task.title} — due ${dueDateLabel(task.dueDate)} (from “${task.meetingTitle}”)`,
          ),
        },
      ],
      sources: taskSources(mine).slice(0, 4),
      followUps: FOLLOW_UPS.tasks,
    }
  }

  if (wantsDecisions) {
    const picked = meetings
      .flatMap((meeting) => meeting.decisions.map((item) => ({ meeting, decision: item })))
      .slice(0, 5)
    if (!picked.length) {
      return {
        blocks: [{ type: 'paragraph', text: 'No decisions have been captured from your meetings yet.' }],
        sources: [],
        followUps: FOLLOW_UPS.tasks,
      }
    }
    return {
      blocks: [
        {
          type: 'paragraph',
          text: `Your team recorded ${db.meetings.reduce((sum, m) => sum + m.decisions.length, 0)} decisions this month. Here are the most recent:`,
        },
        {
          type: 'bullets',
          items: picked.map(
            ({ meeting, decision: item }) =>
              `${item.text} — ${item.madeBy}, ${meeting.title} (${meetingDateLabel(meeting.date)})`,
          ),
        },
      ],
      sources: decisionSources(picked).slice(0, 4),
      followUps: FOLLOW_UPS.decisions,
    }
  }

  if (wantsDeadlines) {
    const pending = db.tasks
      .filter((task) => !task.completed)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 6)
    const now = new Date()
    return {
      blocks: [
        {
          type: 'heading',
          text: 'Upcoming deadlines',
        },
        {
          type: 'bullets',
          items: pending.map((task) => {
            const overdue = new Date(`${task.dueDate}T23:59:59`) < now
            return `${dueDateLabel(task.dueDate)}${overdue ? ' (overdue)' : ''} — ${task.title} · ${task.assignee}`
          }),
        },
      ],
      sources: taskSources(pending.slice(0, 4)),
      followUps: FOLLOW_UPS.deadlines,
    }
  }

  if (wantsTasks) {
    const open = db.tasks
      .filter((task) => !task.completed)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 6)
    return {
      blocks: [
        {
          type: 'paragraph',
          text: `${db.tasks.filter((task) => !task.completed).length} action items are open across the team. The nearest due dates:`,
        },
        {
          type: 'bullets',
          items: open.map((task) => `${task.title} — ${task.assignee}, due ${dueDateLabel(task.dueDate)}`),
        },
      ],
      sources: taskSources(open.slice(0, 4)),
      followUps: FOLLOW_UPS.tasks,
    }
  }

  if (wantsSummary) {
    const latest = meetings[0]
    if (!latest) {
      return {
        blocks: [{ type: 'paragraph', text: 'There are no completed meetings to summarize yet.' }],
        sources: [],
        followUps: FOLLOW_UPS.decisions,
      }
    }
    return {
      blocks: [
        {
          type: 'paragraph',
          text: `Here is a summary of your most recent meeting — “${latest.title}” on ${meetingDateLabel(latest.date)}:`,
        },
        { type: 'paragraph', text: latest.summary },
        { type: 'bullets', items: latest.keyPoints.slice(0, 4) },
      ],
      sources: [
        {
          meetingId: latest.id,
          meetingTitle: latest.title,
          meetingDate: latest.date,
          timestampSec: latest.decisions[0]?.timestampSec ?? 0,
          quote: latest.keyPoints[0] ?? latest.summary,
        },
      ],
      followUps: FOLLOW_UPS.summary,
    }
  }

  // Keyword-grounded fallback: find the most relevant transcript moments.
  const terms = tokenize(trimmed)
  const scored = meetings
    .flatMap((meeting) =>
      meeting.transcript.map((segment) => ({
        meeting,
        segment,
        score: countMatches(`${segment.text} ${meeting.title}`, terms),
      })),
    )
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || new Date(b.meeting.date).getTime() - new Date(a.meeting.date).getTime())
    .slice(0, 4)

  if (scored.length) {
    const sources: AssistantSource[] = scored.slice(0, 3).map(({ meeting, segment }) => ({
      meetingId: meeting.id,
      meetingTitle: meeting.title,
      meetingDate: meeting.date,
      timestampSec: segment.startSec,
      quote: segment.text,
    }))
    return {
      blocks: [
        {
          type: 'paragraph',
          text: `Here is what your meetings say about “${trimmed}”:`,
        },
        {
          type: 'bullets',
          items: scored.map(
            ({ meeting, segment }) =>
              `${segment.speaker} in “${meeting.title}” at ${formatClock(segment.startSec)}: “${trimText(segment.text, 190)}”`,
          ),
        },
      ],
      sources,
      followUps: FOLLOW_UPS.decisions,
    }
  }

  return {
    blocks: [
      {
        type: 'paragraph',
        text: `I couldn't find anything about “${trimmed}” in your meeting memory. Try a customer name, a project, or ask about decisions, action items, or deadlines.`,
      },
    ],
    sources: [],
    followUps: ['What decisions were made?', 'Summarize the last project meeting.'],
  }
}

function formatClock(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = Math.floor(totalSeconds % 60)
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

function trimText(text: string, limit: number) {
  return text.length > limit ? `${text.slice(0, limit - 1).trimEnd()}…` : text
}

// ---------------------------------------------------------------------------
// Upload + processing simulation
// ---------------------------------------------------------------------------

function prettifyFileName(name: string) {
  return name
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .map((word) => (word.length > 1 ? word[0].toUpperCase() + word.slice(1) : word.toUpperCase()))
    .join(' ')
}

export function createMeetingFromUpload(input: UploadInput): Meeting {
  const now = new Date().toISOString()
  const id = uid('m')
  const isSample = Boolean(input.isSample)

  if (isSample) {
    return {
      id,
      title: 'Q4 Customer Win-Loss Review',
      type: 'Product',
      date: now,
      durationSec: 1482,
      status: 'completed',
      host: 'Jordan Ellis',
      participants: [db.profile, { id: 'p-maya', name: 'Maya Chen', role: 'Product Manager' }, { id: 'p-ethan', name: 'Ethan Brooks', role: 'Sales Director' }, { id: 'p-priya', name: 'Priya Nair', role: 'Customer Success Lead' }] as Meeting['participants'],
      tags: ['Demo', 'Win-loss', 'Enterprise'],
      summary:
        'The team reviewed why Northstar won and lost five enterprise deals in Q4. Search across meetings and automatic action items were named the top reasons for wins, while security reviews and missing exports cost us two deals. The group agreed that a customer-facing security packet and PDF exports should be prioritized in the first half of the year.',
      keyPoints: [
        'Wins cluster around two capabilities: cross-meeting search and automatic action-item capture.',
        'Two losses cited slow security reviews; a reusable security packet would shorten sales cycles.',
        'PDF and CSV exports were requested in four of five deal reviews.',
        'Buyers consistently compared MeetMind against note-taking tools, not AI companions.',
        'Enterprise procurement expects SSO and audit logs as standard features.',
      ],
      decisions: [
        { id: `${id}-d1`, text: 'Prioritize a customer-facing security packet for the sales team by the end of January.', madeBy: 'Jordan Ellis', timestampSec: 486 },
        { id: `${id}-d2`, text: 'Add PDF summary export and CSV action-item export to the first-half roadmap.', madeBy: 'Maya Chen', timestampSec: 1094 },
      ],
      transcript: [
        { id: `${id}-s1`, startSec: 12, endSec: 48, speaker: 'Jordan Ellis', text: 'We are here to look at five closed deals from Q4 without being polite about it. Why did we win, and why did we lose?' },
        { id: `${id}-s2`, startSec: 52, endSec: 122, speaker: 'Ethan Brooks', text: 'Three wins and two losses. In all three wins, the customer mentioned search across all meetings and the automatic action items. Not the transcripts — the memory.' },
        { id: `${id}-s3`, startSec: 128, endSec: 204, speaker: 'Maya Chen', text: 'The two losses both stalled in security review. One asked for a security packet and we sent a forty-page document instead of a one-pager. That slowed the deal by five weeks.' },
        { id: `${id}-s4`, startSec: 212, endSec: 300, speaker: 'Priya Nair', text: 'Four of the five buyers asked about exporting. Executives wanted a PDF summary, and project managers wanted a CSV of action items. We told them it was coming, but we have no date yet.' },
        { id: `${id}-s5`, startSec: 470, endSec: 540, speaker: 'Jordan Ellis', text: 'Then let us commit: a customer-facing security packet owned by sales and engineering, ready by the end of January. Agreed?' },
        { id: `${id}-s6`, startSec: 1086, endSec: 1150, speaker: 'Maya Chen', text: 'And PDF summary export plus CSV action-item export go on the first-half roadmap. I will own that with design.' },
        { id: `${id}-s7`, startSec: 1320, endSec: 1390, speaker: 'Ethan Brooks', text: 'One more pattern: we keep competing against note-taking tools in the buyer conversation. We need to frame the category differently on the first call.' },
      ],
      insights: {
        sentiment: 'positive',
        engagement: 83,
        talkTime: [
          { name: 'Ethan Brooks', percent: 34 },
          { name: 'Jordan Ellis', percent: 27 },
          { name: 'Maya Chen', percent: 22 },
          { name: 'Priya Nair', percent: 17 },
        ],
        topics: [
          { label: 'Win reasons', percent: 34 },
          { label: 'Security review', percent: 26 },
          { label: 'Exports', percent: 24 },
          { label: 'Category positioning', percent: 16 },
        ],
        risks: ['Security review duration is directly extending enterprise sales cycles.'],
        openQuestions: ['Should the security packet be published publicly or shared on request?'],
        highlight: '“Not the transcripts — the memory.” — Ethan Brooks, 01:30',
      },
      sourceFile: { name: 'q4-win-loss-review.mp3', size: 23_593_574, type: 'audio/mpeg' },
    }
  }

  const generatedActions: ActionItem[] = [
    { id: uid('t'), meetingId: id, meetingTitle: 'temp', title: 'Share the meeting recap with all participants', assignee: db.profile.name, dueDate: '2026-12-29', completed: false, priority: 'medium', timestampSec: 96 },
    { id: uid('t'), meetingId: id, meetingTitle: 'temp', title: 'Follow up on the open questions raised in the call', assignee: 'Maya Chen', dueDate: '2027-01-02', completed: false, priority: 'medium', timestampSec: 244 },
  ]

  const title = prettifyFileName(input.fileName) || 'Uploaded Meeting'
  const meeting: Meeting = {
    id,
    title,
    type: 'Product',
    date: now,
    durationSec: 1080,
    status: 'completed',
    host: db.profile.name,
    participants: [
      db.profile,
      { id: 'p-maya', name: 'Maya Chen', role: 'Product Manager' },
      { id: 'p-daniel', name: 'Daniel Okafor', role: 'Engineering Lead' },
    ] as Meeting['participants'],
    tags: ['Uploaded'],
    summary:
      'The team aligned on next steps for the upcoming release and reviewed open risks. Ownership was confirmed for the two highest-priority workstreams, and both owners will report progress at the next check-in. Open questions were captured for follow-up.',
    keyPoints: [
      'The group confirmed the release scope and left room for one late addition.',
      'Two workstreams now have explicit owners and check-in dates.',
      'A dependency outside the team was flagged as the main schedule risk.',
      'Open questions will be answered in writing before the next meeting.',
    ],
    decisions: [
      { id: `${id}-d1`, text: 'Keep the current release scope and review any late additions at the next check-in.', madeBy: 'Jordan Ellis', timestampSec: 312 },
      { id: `${id}-d2`, text: 'Hold the next check-in on the same weekday next week.', madeBy: 'Maya Chen', timestampSec: 702 },
    ],
    transcript: [
      { id: `${id}-s1`, startSec: 6, endSec: 38, speaker: 'Jordan Ellis', text: 'Thanks for joining. Let us walk through where things stand and leave with clear owners for the week.' },
      { id: `${id}-s2`, startSec: 44, endSec: 116, speaker: 'Maya Chen', text: 'Scope is holding. We have one item that might come in late, and I would rather decide now than at the end of the week.' },
      { id: `${id}-s3`, startSec: 122, endSec: 198, speaker: 'Daniel Okafor', text: 'The dependency outside the team is the main risk. If it slips by a day or two we are fine, anything longer and we need to cut something.' },
      { id: `${id}-s4`, startSec: 308, endSec: 360, speaker: 'Jordan Ellis', text: 'Then we keep the current scope and review any late additions at the next check-in. That keeps the team from context switching.' },
      { id: `${id}-s5`, startSec: 560, endSec: 640, speaker: 'Maya Chen', text: 'I will share a recap with everyone, and I will follow up in writing on the two open questions from today.' },
      { id: `${id}-s6`, startSec: 698, endSec: 760, speaker: 'Jordan Ellis', text: 'Let us hold the next check-in on the same weekday next week. Same time works for everyone?' },
    ],
    insights: {
      sentiment: 'neutral',
      engagement: 76,
      talkTime: [
        { name: 'Jordan Ellis', percent: 40 },
        { name: 'Maya Chen', percent: 34 },
        { name: 'Daniel Okafor', percent: 26 },
      ],
      topics: [
        { label: 'Release scope', percent: 46 },
        { label: 'Dependencies', percent: 32 },
        { label: 'Next steps', percent: 22 },
      ],
      risks: ['An external dependency could delay the release if it slips more than two days.'],
      openQuestions: ['Should the late addition be cut automatically if the dependency slips?'],
      highlight: '“Let us decide now rather than at the end of the week.” — Maya Chen, 00:44',
    },
    sourceFile: { name: input.fileName, size: input.fileSize, type: input.fileType },
  }

  generatedActions.forEach((task) => {
    task.meetingTitle = title
  })
  db.tasks.push(...generatedActions)
  return meeting
}

const STAGES: { stage: UploadProgress['stage']; until: number; label: string }[] = [
  { stage: 'uploading', until: 42, label: 'Uploading' },
  { stage: 'transcribing', until: 68, label: 'Transcribing' },
  { stage: 'analyzing', until: 84, label: 'Analyzing' },
  { stage: 'generating', until: 98, label: 'Generating Summary' },
  { stage: 'completed', until: 100, label: 'Completed' },
]

export const UPLOAD_STAGES = STAGES

export async function uploadMeeting(
  input: UploadInput,
  onProgress: (progress: UploadProgress) => void,
): Promise<Meeting> {
  const meeting = createMeetingFromUpload(input)
  const totalTicks = 44

  for (let tick = 1; tick <= totalTicks; tick += 1) {
    const percent = Math.round((tick / totalTicks) * 100)
    const current = STAGES.find((item) => percent <= item.until) ?? STAGES[STAGES.length - 1]
    onProgress({ stage: current.stage, percent })
    const stepDelay =
      current.stage === 'uploading' ? 70 : current.stage === 'transcribing' ? 85 : current.stage === 'analyzing' ? 80 : 70
    await wait(stepDelay)
  }

  onProgress({ stage: 'completed', percent: 100 })

  normalizeMeeting(meeting)
  db.meetings.unshift(meeting)
  db.notifications.unshift({
    id: uid('n'),
    title: `Summary ready: ${meeting.title}`,
    body: `${meeting.decisions.length} decisions and ${db.tasks.filter((task) => task.meetingId === meeting.id).length} action items were extracted from your recording.`,
    createdAt: new Date().toISOString(),
    read: false,
    kind: 'meeting',
    meetingId: meeting.id,
  })
  persist()
  return structuredClone(meeting)
}

// ---------------------------------------------------------------------------
// Profile + preferences + notification settings
// ---------------------------------------------------------------------------

export async function updateProfile(profile: UserProfile): Promise<UserProfile> {
  await wait(480)
  db.profile = { ...profile }
  return structuredClone(db.profile)
}

export async function updatePreferences(preferences: UserPreferences): Promise<UserPreferences> {
  await wait(220)
  db.preferences = { ...preferences }
  return structuredClone(db.preferences)
}

export async function updateNotificationSettings(
  settings: NotificationSettings,
): Promise<NotificationSettings> {
  await wait(260)
  db.notificationSettings = { ...settings }
  return structuredClone(db.notificationSettings)
}

export async function resetMockState() {
  db.meetings = structuredClone(MOCK_MEETINGS)
  db.tasks = structuredClone(MOCK_ACTION_ITEMS)
  db.notifications = structuredClone(MOCK_NOTIFICATIONS)
  db.sessions = structuredClone(MOCK_SESSIONS)
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Ignore unavailable storage.
    }
  }
}

export type { AssistantBlock }

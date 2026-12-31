export type MeetingStatus = 'scheduled' | 'live' | 'completed' | 'processing' | 'failed'

export type MeetingLocationKind = 'online' | 'venue'

export interface MeetingLocation {
  kind: MeetingLocationKind
  venueName?: string
  address?: string
}

export type RecordingStatus = 'none' | 'scheduled' | 'recording' | 'processing' | 'available' | 'failed'

export type RecordingConsentStatus = 'pending' | 'granted' | 'declined' | 'not_required'

export interface RecordingConsent {
  participantId: string
  name: string
  required: boolean
  status: RecordingConsentStatus
  respondedAt?: string
}

export interface MeetingRecording {
  status: RecordingStatus
  autoRecord: boolean
  consentRequired: boolean
  durationSec: number
  sizeBytes?: number
  format?: string
  startedAt?: string
  savedAt?: string
  blobUrl?: string
  consent: RecordingConsent[]
}

export type AiStatus = 'not_started' | 'queued' | 'processing' | 'ready' | 'failed'

export interface AiDiscussionTopic {
  label: string
  summary: string
  share: number
}

export interface AiMeetingReport {
  status: AiStatus
  model?: string
  generatedAt?: string
  confidence?: number
  executiveSummary: string
  discussionTopics: AiDiscussionTopic[]
  risks: string[]
  blockers: string[]
  openQuestions: string[]
}

export interface LiveChatLine {
  id: string
  author: string
  text: string
  atSec: number
  fromLocal?: boolean
}

export interface CreateMeetingInput {
  title: string
  type: MeetingType
  date: string
  location: MeetingLocation
  autoRecord: boolean
  participants: Person[]
  instant?: boolean
}

export interface FinalizeLiveMeetingInput {
  meetingId: string
  durationSec: number
  recording: {
    blobUrl?: string
    mimeType?: string
    sizeBytes?: number
  } | null
  consent: RecordingConsent[]
  chat: { author: string; text: string; atSec: number; fromLocal?: boolean }[]
}

export type MeetingType =
  | 'Product'
  | 'Sales'
  | 'Engineering'
  | 'Design'
  | 'Client'
  | 'Marketing'
  | 'One-on-One'
  | 'Board'

export interface Person {
  id: string
  name: string
  role: string
  email?: string
}

export interface TranscriptSegment {
  id: string
  startSec: number
  endSec: number
  speaker: string
  text: string
}

export interface Decision {
  id: string
  text: string
  madeBy: string
  timestampSec: number
}

export interface ActionItem {
  id: string
  meetingId: string
  meetingTitle: string
  title: string
  assignee: string
  dueDate: string
  completed: boolean
  priority: 'high' | 'medium' | 'low'
  timestampSec: number
}

export interface MeetingInsights {
  sentiment: 'positive' | 'neutral' | 'mixed'
  engagement: number
  talkTime: { name: string; percent: number }[]
  topics: { label: string; percent: number }[]
  risks: string[]
  openQuestions: string[]
  highlight: string
}

export interface Meeting {
  id: string
  title: string
  type: MeetingType
  date: string
  durationSec: number
  status: MeetingStatus
  host: string
  participants: Person[]
  tags: string[]
  summary: string
  keyPoints: string[]
  decisions: Decision[]
  transcript: TranscriptSegment[]
  insights?: MeetingInsights
  sourceFile?: { name: string; size: number; type: string }
  errorMessage?: string
  progress?: { percent: number; stage: string }
  location?: MeetingLocation
  roomCode?: string
  recording?: MeetingRecording
  aiReport?: AiMeetingReport
  liveChat?: LiveChatLine[]
  processingStartedAt?: string
}

export interface DashboardStats {
  totalMeetings: number
  meetingsTrend: number
  hoursProcessed: number
  hoursTrend: number
  openActionItems: number
  totalActionItems: number
  transcriptsReady: number
  transcriptsTotal: number
}

export interface ActivityPoint {
  week: string
  meetings: number
  hours: number
}

export type SearchResultType = 'transcript' | 'summary' | 'decision' | 'action'

export interface SearchResult {
  id: string
  type: SearchResultType
  meetingId: string
  meetingTitle: string
  meetingDate: string
  timestampSec?: number
  speaker?: string
  text: string
  score: number
}

export interface AssistantSource {
  meetingId: string
  meetingTitle: string
  meetingDate: string
  timestampSec: number
  quote: string
}

export type AssistantBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'bullets'; items: string[] }

export interface AssistantReply {
  blocks: AssistantBlock[]
  sources: AssistantSource[]
  followUps: string[]
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content?: string
  blocks?: AssistantBlock[]
  sources?: AssistantSource[]
  followUps?: string[]
  createdAt: string
}

export interface ChatSession {
  id: string
  title: string
  createdAt: string
  updatedAt: string
  messages: ChatMessage[]
}

export interface AppNotification {
  id: string
  title: string
  body: string
  createdAt: string
  read: boolean
  kind: 'meeting' | 'task' | 'system'
  meetingId?: string
}

export interface UserProfile {
  name: string
  email: string
  role: string
  company: string
  timezone: string
  language: string
}

export interface UserPreferences {
  accent: 'violet' | 'indigo'
  reduceMotion: boolean
  defaultView: 'grid' | 'list'
}

export interface NotificationSettings {
  meetingReady: boolean
  taskReminders: boolean
  weeklyDigest: boolean
  mentions: boolean
  productUpdates: boolean
}

export type UploadStage =
  | 'uploading'
  | 'transcribing'
  | 'analyzing'
  | 'generating'
  | 'completed'

export interface UploadProgress {
  stage: UploadStage
  percent: number
}

export interface UploadInput {
  fileName: string
  fileSize: number
  fileType: string
  isSample?: boolean
}

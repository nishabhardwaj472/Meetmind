import type { AiStatus, Meeting, RecordingStatus } from '@/data/types'

export function isOnlineMeeting(meeting: Pick<Meeting, 'location'>): boolean {
  return (meeting.location?.kind ?? 'online') === 'online'
}

export function meetingLocationLabel(meeting: Pick<Meeting, 'location'>): string {
  if (meeting.location?.kind === 'venue') return meeting.location.venueName || 'In-person venue'
  return 'Online'
}

export function meetingLocationDetail(meeting: Pick<Meeting, 'location'>): string {
  if (meeting.location?.kind === 'venue') return meeting.location.address || 'Custom venue'
  return 'MeetMind video room'
}

export function meetingRoomCode(meeting: Pick<Meeting, 'roomCode' | 'id'>): string {
  return meeting.roomCode ?? `mnm-${meeting.id.replace(/^m-/, '')}`
}

export function inviteLink(meetingOrCode: Pick<Meeting, 'roomCode' | 'id'> | string): string {
  const code =
    typeof meetingOrCode === 'string' ? meetingOrCode : meetingRoomCode(meetingOrCode)
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  return `${origin}/meet/${code}`
}

export function meetingJoinPath(meeting: Pick<Meeting, 'roomCode' | 'id'>): string {
  return `/meet/${meetingRoomCode(meeting)}`
}

export function extractRoomCode(input: string): string {
  const trimmed = input.trim()
  if (!trimmed) return ''
  const fromUrl = trimmed.match(/\/meet\/([A-Za-z0-9-]+)/)
  if (fromUrl?.[1]) return fromUrl[1].toLowerCase()
  const fromQuery = trimmed.match(/[?&]code=([A-Za-z0-9-]+)/)
  if (fromQuery?.[1]) return fromQuery[1].toLowerCase()
  return trimmed.replace(/^\/+|\/+$/g, '').toLowerCase()
}

export function recordingStatusOf(meeting: Pick<Meeting, 'recording' | 'status'>): RecordingStatus {
  if (meeting.recording) return meeting.recording.status
  if (meeting.status === 'scheduled') return 'scheduled'
  if (meeting.status === 'processing') return 'processing'
  if (meeting.status === 'completed') return 'available'
  return 'none'
}

export function aiStatusOf(meeting: Pick<Meeting, 'aiReport' | 'status'>): AiStatus {
  if (meeting.aiReport) return meeting.aiReport.status
  if (meeting.status === 'completed') return 'ready'
  if (meeting.status === 'processing') return 'processing'
  if (meeting.status === 'failed') return 'failed'
  return 'not_started'
}

export function summaryAvailable(meeting: Pick<Meeting, 'summary' | 'status'>): boolean {
  return meeting.status === 'completed' && meeting.summary.trim().length > 0
}

export function recordingStatusLabel(status: RecordingStatus): string {
  switch (status) {
    case 'available':
      return 'Recording saved'
    case 'scheduled':
      return 'Auto-record on'
    case 'recording':
      return 'Recording'
    case 'processing':
      return 'Saving recording'
    case 'failed':
      return 'Recording failed'
    default:
      return 'Not recorded'
  }
}

export function aiStatusLabel(status: AiStatus): string {
  switch (status) {
    case 'ready':
      return 'AI report ready'
    case 'processing':
      return 'AI processing'
    case 'queued':
      return 'AI queued'
    case 'failed':
      return 'AI failed'
    default:
      return 'AI not started'
  }
}

export function consentCounts(meeting: Pick<Meeting, 'recording'>) {
  const entries = meeting.recording?.consent ?? []
  const required = entries.filter((entry) => entry.required)
  return {
    granted: required.filter((entry) => entry.status === 'granted').length,
    total: required.length,
    pending: required.filter((entry) => entry.status === 'pending').length,
    entries,
  }
}

export function fileSafeName(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'meeting'
  )
}

export function meetingDurationLabel(meeting: Pick<Meeting, 'durationSec' | 'status'>): string {
  if (!meeting.durationSec) return '—'
  const hours = Math.floor(meeting.durationSec / 3600)
  const minutes = Math.floor((meeting.durationSec % 3600) / 60)
  const seconds = Math.floor(meeting.durationSec % 60)
  if (hours > 0) return `${hours}h ${String(minutes).padStart(2, '0')}m`
  if (minutes > 0) return `${minutes}m ${String(seconds).padStart(2, '0')}s`
  return `${seconds}s`
}

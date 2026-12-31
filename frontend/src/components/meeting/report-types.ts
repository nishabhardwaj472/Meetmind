export type ReportTab =
  | 'overview'
  | 'recording'
  | 'transcript'
  | 'ai'
  | 'decisions'
  | 'actions'
  | 'participants'

export function isReportTab(value: string | null): value is ReportTab {
  return (
    value === 'overview' ||
    value === 'recording' ||
    value === 'transcript' ||
    value === 'ai' ||
    value === 'decisions' ||
    value === 'actions' ||
    value === 'participants'
  )
}

import type {
  AiMeetingReport,
  Decision,
  Meeting,
  MeetingInsights,
  MeetingType,
  TranscriptSegment,
} from './types'

export interface GeneratedTaskSeed {
  title: string
  assignee: string
  dueDate: string
  priority: 'high' | 'medium' | 'low'
  timestampSec: number
}

export interface GeneratedMeetingContent {
  summary: string
  keyPoints: string[]
  decisions: Decision[]
  transcript: TranscriptSegment[]
  insights: MeetingInsights
  aiReport: AiMeetingReport
  tasks: GeneratedTaskSeed[]
}

type SpeakerSlot = 'host' | 'second' | 'third'

interface Blueprint {
  summary: string
  keyPoints: string[]
  topics: { label: string; detail: string; share: number }[]
  decisions: string[]
  actions: { title: string; dueInDays: number; priority: 'high' | 'medium' | 'low' }[]
  risks: string[]
  blockers: string[]
  openQuestions: string[]
  dialogue: { speaker: SpeakerSlot; text: string }[]
  highlight: string
  sentiment: MeetingInsights['sentiment']
}

const BLUEPRINTS: Record<MeetingType, Blueprint> = {
  Product: {
    summary:
      'The team reviewed “{title}” and aligned on the next milestone. Scope was narrowed to the capabilities that directly support launch, and the group agreed to protect the date over adding new work. Engineering and design each left with clear owners, while one pricing detail remains open for a written decision.',
    keyPoints: [
      'Launch scope is narrowed to three shippable capabilities; everything else waits for the next cycle.',
      'The timeline is protected — no new scope enters the release after the freeze.',
      'Design and engineering share the critical path, with a joint review before the freeze date.',
      'A written pricing decision is still needed before customer-facing copy is finalized.',
      'Progress and risks will be reviewed together in the weekly sync.',
    ],
    topics: [
      { label: 'Scope & priorities', detail: 'Lower-impact requests were cut so the team can protect the launch date and focus on three capabilities.', share: 38 },
      { label: 'Timeline & owners', detail: 'Milestones were confirmed, owners were named for each track, and a joint review was set before the freeze.', share: 27 },
      { label: 'Launch risks', detail: 'Late scope changes and an unresolved pricing question were flagged as the main risks to the date.', share: 21 },
      { label: 'Next steps', detail: 'Follow-ups were assigned for the launch checklist, pricing copy, and a partner preview.', share: 14 },
    ],
    decisions: [
      'Limit launch scope to three capabilities and defer every other request to the next cycle.',
      'Protect the launch date — no new scope enters the release after the freeze.',
      'Hold a joint design and engineering review before the freeze date.',
    ],
    actions: [
      { title: 'Update the launch checklist with final owners and dates', dueInDays: 2, priority: 'high' },
      { title: 'Draft the pricing copy once the final number is confirmed', dueInDays: 5, priority: 'medium' },
      { title: 'Schedule the joint design and engineering review', dueInDays: 3, priority: 'medium' },
    ],
    risks: ['Late scope requests could pressure the protected launch date.'],
    blockers: ['Final launch price is undecided, which blocks customer-facing copy.'],
    openQuestions: ['Which partner customers should get early access before launch?'],
    dialogue: [
      { speaker: 'host', text: 'Thanks for joining. I want to leave this call with a launch plan we are willing to defend, not a wish list.' },
      { speaker: 'second', text: 'I went through the open requests. Three items directly support launch; the rest can wait without hurting adoption.' },
      { speaker: 'third', text: 'Design can support a tight review cadence, but adding another surface late would put the freeze at risk.' },
      { speaker: 'host', text: 'Then let us protect the date. We keep the three capabilities and everything else moves to the next cycle.' },
      { speaker: 'second', text: 'Engineering will need the final pricing copy before the freeze so we can finish the upgrade flow.' },
      { speaker: 'third', text: 'I will own the launch checklist with names and dates, and we can review it together in the weekly sync.' },
      { speaker: 'host', text: 'Great. One detail is still open — the final price. Let us resolve that in writing and keep moving.' },
    ],
    highlight: '“We keep the three capabilities and everything else moves to the next cycle.”',
    sentiment: 'positive',
  },
  Sales: {
    summary:
      'Sales reviewed the open pipeline for “{title}” and agreed how to handle the opportunities furthest along. The team will lead with the paid pilot motion, keep list pricing intact, and answer the top security questions before the next buyer meeting. One commercial detail remains open and will be confirmed in writing.',
    keyPoints: [
      'Two late-stage opportunities are ready to move to a paid pilot.',
      'Pricing stays anchored on list price; discounts require an annual commitment.',
      'Security review answers are the main gate for the largest deal.',
      'A customer reference call is needed to strengthen the final proposal.',
      'Pipeline hygiene will be refreshed before the forecast review.',
    ],
    topics: [
      { label: 'Late-stage pipeline', detail: 'The two largest open deals were reviewed and both were confirmed ready for the next step.', share: 36 },
      { label: 'Pricing & packaging', detail: 'The group agreed to protect list pricing and offer commitment-based discounts only.', share: 26 },
      { label: 'Security review', detail: 'The buyer’s security questionnaire is the main gate, with answers due before the next call.', share: 22 },
      { label: 'Next steps', detail: 'Reference calls and updated proposals were assigned as immediate follow-ups.', share: 16 },
    ],
    decisions: [
      'Offer the first late-stage account a 30-day paid pilot that converts at the pilot price.',
      'Hold list pricing and use annual commitment credits for volume discounts.',
      'Treat the security questionnaire as a priority and deliver answers before the next buyer call.',
    ],
    actions: [
      { title: 'Send the paid pilot agreement to the customer', dueInDays: 1, priority: 'high' },
      { title: 'Complete the security questionnaire answers', dueInDays: 4, priority: 'high' },
      { title: 'Line up a customer reference call', dueInDays: 6, priority: 'medium' },
    ],
    risks: ['The largest opportunity may slip if the security review is delayed.'],
    blockers: ['The deal is waiting on the buyer’s completed security questionnaire.'],
    openQuestions: ['Will the customer agree to a public case study if the pilot succeeds?'],
    dialogue: [
      { speaker: 'host', text: 'Quick agenda: the two deals closest to closing, the pricing question, and what we need to unblock the security review.' },
      { speaker: 'second', text: 'The first account is ready for a paid pilot. Procurement has budget, and their only condition is a clear conversion price.' },
      { speaker: 'third', text: 'On the larger deal, the security questionnaire is the only thing standing between us and a signature.' },
      { speaker: 'host', text: 'Then we hold list price and use an annual commitment for any volume discount. I do not want to reset the anchor for everyone else.' },
      { speaker: 'second', text: 'Agreed. I can send the pilot agreement today and confirm the conversion price in writing.' },
      { speaker: 'third', text: 'I will coordinate the security answers with engineering and get them back before the next buyer call.' },
      { speaker: 'host', text: 'Good. Let us also ask a reference customer for a short call to strengthen the final proposal.' },
    ],
    highlight: '“We protect the price by selling commitment, not by discounting under pressure.”',
    sentiment: 'positive',
  },
  Engineering: {
    summary:
      'Engineering reviewed delivery for “{title}”. The critical migration is on track, a rollback rule was agreed, and a small set of fixes will ship with the release. The team kept release notes conservative and confirmed a feature freeze date to protect quality.',
    keyPoints: [
      'The critical migration is roughly on track and remains the release’s critical path.',
      'A rollback threshold was agreed if validation overruns the test window.',
      'Two small fixes were confirmed for the release candidate.',
      'Feature freeze begins as scheduled; afterward only release-blocker fixes ship.',
      'Release notes will describe only what customers can actually turn on.',
    ],
    topics: [
      { label: 'Migration status', detail: 'The migration is progressing against plan, with validation scheduled before the release candidate.', share: 40 },
      { label: 'Release scope', detail: 'Only blocker fixes will ship after the freeze; no new features enter the build.', share: 25 },
      { label: 'Reliability & rollback', detail: 'A clear rollback rule was agreed if the validation window overruns.', share: 21 },
      { label: 'Release notes', detail: 'Documentation will stay conservative about features that are not yet enabled.', share: 14 },
    ],
    decisions: [
      'Feature freeze starts as scheduled; only release-blocker fixes are allowed afterward.',
      'Roll back the migration if validation takes longer than the agreed window.',
    ],
    actions: [
      { title: 'Finish migration validation and share the results', dueInDays: 2, priority: 'high' },
      { title: 'Write the release notes for the upcoming build', dueInDays: 4, priority: 'medium' },
      { title: 'Prepare a rollout and rollback runbook', dueInDays: 5, priority: 'medium' },
    ],
    risks: ['Validation overruns could delay the release candidate.', 'A single engineer owns the critical migration path.'],
    blockers: ['AI search cannot be enabled until the migration is validated and live.'],
    openQuestions: ['Should the staging demo happen before or after the freeze?'],
    dialogue: [
      { speaker: 'host', text: 'Let us keep this tight: migration status, the release candidate, and what ships after the freeze.' },
      { speaker: 'second', text: 'The migration is on track. The pipeline is stable, and validation against the old index is scheduled next.' },
      { speaker: 'host', text: 'What is the failure mode if validation runs long?' },
      { speaker: 'second', text: 'If it goes past two hours, we roll back instead of letting the release slip. The rollback steps are already documented.' },
      { speaker: 'third', text: 'The two release-candidate fixes are ready. One was the scroll anchor bug that had been open for weeks.' },
      { speaker: 'host', text: 'Good. Feature freeze starts on schedule, and after that only blocker fixes go in. Release notes stay honest about search.' },
      { speaker: 'third', text: 'I will have the release notes draft ready before the freeze, and the staging demo can follow validation.' },
    ],
    highlight: '“Let us keep the release notes honest — only what customers can turn on.”',
    sentiment: 'neutral',
  },
  Design: {
    summary:
      'The team reviewed “{title}” and simplified the work to what users need first. A proposed extra step was cut, the core flow was reduced to three steps, and success measures were defined before rollout. One open question about the first-run experience remains for testing.',
    keyPoints: [
      'The core flow is reduced to three steps to get users to value faster.',
      'A proposed animated tour was cut in favor of learning through the real product.',
      'Success is measured by time-to-value and a clearer activation definition.',
      'The change will roll out gradually and be evaluated step by step.',
      'Copy is a design material — the first-run text needs to feel real, not placeholder.',
    ],
    topics: [
      { label: 'Flow simplification', detail: 'The flow was cut to three steps and anything that did not speed up time-to-value was removed.', share: 36 },
      { label: 'First-run experience', detail: 'The real product replaces the animated tour as the teaching moment.', share: 28 },
      { label: 'Success metrics', detail: 'The group defined activation precisely and agreed to track drop-off at each step.', share: 22 },
      { label: 'Rollout plan', detail: 'A gradual rollout will validate the redesign before a full launch.', share: 14 },
    ],
    decisions: [
      'Reduce the flow to three steps and remove the animated tour.',
      'Define activation as completing the core action and viewing the first result.',
      'Roll out gradually and measure step-level drop-off before full release.',
    ],
    actions: [
      { title: 'Update the design file with the simplified flow', dueInDays: 2, priority: 'high' },
      { title: 'Instrument step-level analytics events', dueInDays: 5, priority: 'medium' },
      { title: 'Write the first-run copy for the new step', dueInDays: 4, priority: 'medium' },
    ],
    risks: ['Without step-level analytics, the gradual rollout cannot be evaluated.'],
    blockers: ['Analytics events are not instrumented yet, which limits early readouts.'],
    openQuestions: ['Does skipping the optional setup step hurt long-term retention?'],
    dialogue: [
      { speaker: 'host', text: 'Today is a critique of the new flow. I want honest feedback, especially where it still feels longer than it needs to be.' },
      { speaker: 'second', text: 'The drop-off data is clear: most people who leave do it before they have seen the product work once.' },
      { speaker: 'third', text: 'From implementation, the progress indicator should let people go back without losing what they entered.' },
      { speaker: 'host', text: 'So we cut the flow to three steps and remove the tour. Let the product itself be the teaching moment.' },
      { speaker: 'second', text: 'I agree with cutting it, but we still need step-level analytics or we will not know where people get stuck.' },
      { speaker: 'third', text: 'I can instrument started, completed, skipped, and abandoned for each step within a week.' },
      { speaker: 'host', text: 'Perfect. We will define activation as the core action completed and the first result viewed, then roll out gradually.' },
    ],
    highlight: '“If everyone skips it, it is decoration — cut it.”',
    sentiment: 'positive',
  },
  Client: {
    summary:
      'The customer session for “{title}” surfaced a clear set of priorities. Customers want faster answers across all their meetings, stronger controls for sensitive recordings, and exports they can share with leadership. The team committed to a follow-up plan and agreed to a recurring check-in.',
    keyPoints: [
      'Customers value cross-meeting search most, especially when answers cite the exact moment.',
      'Sensitive recordings need stronger retention controls and audit visibility.',
      'Exports for leadership summaries and task lists were requested by multiple customers.',
      'Customers want a predictable cadence for follow-up sessions.',
      'A customer advocate offered to join a reference session.',
    ],
    topics: [
      { label: 'Cross-meeting search', detail: 'Customers want to ask questions across quarters and see citations they can trust.', share: 34 },
      { label: 'Security & controls', detail: 'Retention policies and audit logs for sensitive recordings were a shared requirement.', share: 25 },
      { label: 'Exports & sharing', detail: 'PDF summaries and spreadsheet exports were requested for leadership and project teams.', share: 22 },
      { label: 'Relationship next steps', detail: 'The group agreed to a recurring check-in and a reference session.', share: 19 },
    ],
    decisions: [
      'Add retention controls and audit logs to the first-half roadmap.',
      'Set a recurring quarterly customer check-in cadence.',
    ],
    actions: [
      { title: 'Share the session recap with every attendee', dueInDays: 1, priority: 'medium' },
      { title: 'Draft the retention controls proposal for customer review', dueInDays: 7, priority: 'high' },
      { title: 'Schedule a customer reference session', dueInDays: 6, priority: 'medium' },
    ],
    risks: ['Customers with legal and strategy recordings may delay expansion without stronger controls.'],
    blockers: ['Compliance review of recording retention is pending customer feedback.'],
    openQuestions: ['Should audit logs be included in every plan or only enterprise?'],
    dialogue: [
      { speaker: 'host', text: 'Thank you all for making time. This is a working session, so let us start with what is working and what is not.' },
      { speaker: 'second', text: 'The memory is working — my team stopped taking notes. The gap is search across meetings with citations I can click into.' },
      { speaker: 'third', text: 'One concern before I get excited: our strategy recordings need retention policies and an audit log of who listened or exported.' },
      { speaker: 'host', text: 'Cross-meeting search and stronger admin controls are exactly where we are headed. Retention controls and audit logs go on the first-half roadmap.' },
      { speaker: 'second', text: 'Export matters too. My CEO will never log into another dashboard — a PDF summary is what he will read.' },
      { speaker: 'third', text: 'I would also use a spreadsheet export of action items for my project managers.' },
      { speaker: 'host', text: 'Noted. Let us set a quarterly cadence so there is always something concrete to preview together.' },
    ],
    highlight: '“Our leaders will not trust a summary they cannot trace to the exact moment.”',
    sentiment: 'positive',
  },
  Marketing: {
    summary:
      'Marketing finalized the campaign plan for “{title}”. The team locked a single campaign theme, confirmed the launch moment, and agreed on the assets sales needs first. One speaker confirmation is still outstanding before the campaign page goes live.',
    keyPoints: [
      'One campaign theme will be used consistently across web, events, and sales assets.',
      'The launch moment is confirmed, with a customer speaker still to be finalized.',
      'Sales needs a one-page talk track before outbound begins.',
      'A conference sponsorship was approved with live product demos.',
      'All launch assets will go through one final creative pass.',
    ],
    topics: [
      { label: 'Campaign theme', detail: 'A single theme was chosen to keep website, events, and sales messaging aligned.', share: 33 },
      { label: 'Launch moment', detail: 'The launch moment and format were confirmed, with one speaker still to be finalized.', share: 29 },
      { label: 'Sales enablement', detail: 'A one-page talk track and demo script were requested before outbound starts.', share: 22 },
      { label: 'Event presence', detail: 'The sponsorship was approved with a live demo plan for the booth.', share: 16 },
    ],
    decisions: [
      'Use one campaign theme consistently across the website, events, and sales assets.',
      'Confirm the launch event with a customer speaker as the headline format.',
    ],
    actions: [
      { title: 'Finalize the messaging framework and sales talk track', dueInDays: 4, priority: 'medium' },
      { title: 'Confirm the customer speaker for the launch event', dueInDays: 2, priority: 'medium' },
      { title: 'Approve the final budget for the conference sponsorship', dueInDays: 3, priority: 'low' },
    ],
    risks: ['The customer speaker is not yet confirmed for the launch event.'],
    blockers: ['The launch registration page is waiting on the confirmed speaker announcement.'],
    openQuestions: ['Should the launch event be recorded and reused for a second campaign?'],
    dialogue: [
      { speaker: 'host', text: 'Today we need to lock the campaign theme and the launch moment. Everything else follows from those two decisions.' },
      { speaker: 'second', text: 'The tested theme won clearly — people understood it as a place to remember everything, not another recording tool.' },
      { speaker: 'third', text: 'Sales will use the theme if we get a one-page talk track. A theme alone does not carry a cold call.' },
      { speaker: 'host', text: 'Then the theme is locked across the website, the launch event, and sales assets. I will own the messaging framework and talk track.' },
      { speaker: 'second', text: 'For the launch event, the date works. The risk is the speaker — we need a customer voice, not a slide deck.' },
      { speaker: 'third', text: 'I will reach out to a customer advocate and propose an interview format with live Q&A.' },
      { speaker: 'host', text: 'An interview format is better for a first-time speaker. Let us also approve the conference sponsorship and run live demos at the booth.' },
    ],
    highlight: '“One theme, everywhere — if it is not on the website and the pitch, it is not the theme.”',
    sentiment: 'positive',
  },
  'One-on-One': {
    summary:
      'The check-in for “{title}” focused on ownership, growth, and workload. The team member is taking on a broader area of ownership, and a hiring bottleneck that was slowing product work got a concrete fix. Both agreed to a regular follow-up to keep growth conversations continuous.',
    keyPoints: [
      'A broader ownership area was agreed, with scope named clearly.',
      'A hiring bottleneck was addressed with a shared interview panel.',
      'A monthly skip-level was set up to keep direct customer exposure strong.',
      'A written plan will capture the expanded scope ahead of the review cycle.',
      'Both agreed to keep the follow-up cadence light and consistent.',
    ],
    topics: [
      { label: 'Ownership & growth', detail: 'The conversation clarified which area the team member now owns end to end.', share: 38 },
      { label: 'Workload & hiring', detail: 'Interview load was flagged as a drain on product work and a shared panel was agreed.', share: 30 },
      { label: 'Customer exposure', detail: 'A regular skip-level with a support engineer was set up to keep customer language close.', share: 18 },
      { label: 'Next steps', detail: 'Both parties left with one concrete document to produce before the next check-in.', share: 14 },
    ],
    decisions: [
      'Hand over ownership of the agreed area along with its launch checklist.',
      'Create a shared interview panel to remove the single-interviewer bottleneck.',
    ],
    actions: [
      { title: 'Draft the ownership and communication plan', dueInDays: 4, priority: 'medium' },
      { title: 'Write the expanded-scope case for the review cycle', dueInDays: 6, priority: 'low' },
      { title: 'Invite a support engineer to the monthly skip-level', dueInDays: 5, priority: 'low' },
    ],
    risks: ['Hiring loop load continues to slow delivery until the panel is in place.'],
    blockers: ['The open role cannot close while one person is the only interviewer.'],
    openQuestions: ['Which support engineer should join the first skip-level?'],
    dialogue: [
      { speaker: 'host', text: 'Thanks for making time. I want to start with growth and ownership before we get into workload.' },
      { speaker: 'second', text: 'The redesign work has been the most energizing part of the quarter. Being close to those decisions reminded me why I joined.' },
      { speaker: 'host', text: 'That shows. I would like you to own roadmap communications end to end, including the launch checklist.' },
      { speaker: 'second', text: 'I would like that. The one thing I want to raise is hiring — interview loops are taking about a third of my week.' },
      { speaker: 'host', text: 'That is too much for one person. Let us build a shared panel so you are not the only interviewer, and make the offer a priority.' },
      { speaker: 'second', text: 'That helps a lot. I would also love more direct time with customers again.' },
      { speaker: 'host', text: 'Let us put a monthly skip-level on the calendar with a support engineer. I will write the expanded-scope case before the review cycle.' },
    ],
    highlight: '“That is too much for one person — let us fix the process, not the person.”',
    sentiment: 'positive',
  },
  Board: {
    summary:
      'The leadership team aligned on the board materials for “{title}”. Retention and enterprise pipeline will lead the narrative, metrics will use consistent annualized reporting, and reliability will be presented with candor. Every section owner committed to a submission deadline ahead of the review cycle.',
    keyPoints: [
      'The narrative leads with net revenue retention and enterprise pipeline growth.',
      'Annualized revenue will be used consistently across every metric slide.',
      'Reliability is presented honestly, including what changed after the incident.',
      'The next-quarter preview stays focused on two priorities.',
      'All section owners committed to a clear submission deadline.',
    ],
    topics: [
      { label: 'Board narrative', detail: 'The storyline was set around retention and enterprise momentum, with spend as supporting context.', share: 34 },
      { label: 'Metrics consistency', detail: 'The group standardized reporting on annualized revenue to avoid mixed definitions.', share: 27 },
      { label: 'Reliability', detail: 'The team chose an honest account of the incident and the follow-up fixes.', share: 21 },
      { label: 'Next-quarter preview', detail: 'The preview will show two priorities and one timeline to emphasize focus.', share: 18 },
    ],
    decisions: [
      'Lead the board update with net revenue retention and enterprise pipeline growth.',
      'Standardize on annualized revenue across every board slide.',
      'All section drafts are due one week before the board meeting.',
    ],
    actions: [
      { title: 'Assemble the board deck draft and circulate it', dueInDays: 5, priority: 'high' },
      { title: 'Refresh retention charts with the latest data', dueInDays: 3, priority: 'medium' },
      { title: 'Add the reliability section and incident follow-ups', dueInDays: 4, priority: 'medium' },
    ],
    risks: ['Mixing ARR and MRR definitions could confuse the board.'],
    blockers: ['Pipeline appendix data is waiting on final partner contribution numbers.'],
    openQuestions: ['Should the appendix include cohort retention by customer segment?'],
    dialogue: [
      { speaker: 'host', text: 'The board meets soon. Today we agree the storyline, then each of you owns a section.' },
      { speaker: 'second', text: 'I agree with leading on retention and pipeline. The metrics support it for the third quarter in a row.' },
      { speaker: 'third', text: 'For reliability, I want to show the incident honestly — what changed, and that there have been no repeats since.' },
      { speaker: 'second', text: 'One caution: last deck mixed annualized and monthly revenue on two slides and confused everyone.' },
      { speaker: 'host', text: 'Good catch. We standardize on annualized revenue throughout the deck. That is a decision.' },
      { speaker: 'third', text: 'I will add the reliability section. The honest version is stronger than a polished one.' },
      { speaker: 'host', text: 'And the next-quarter preview stays to two priorities. Let us set one deadline for every section so I have time to assemble and review.' },
    ],
    highlight: '“Boards trust the honest version more than the polished one.”',
    sentiment: 'neutral',
  },
}

function fill(text: string, title: string) {
  return text.replace(/\{title\}/g, title)
}

function isoDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addDays(date: Date, days: number) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

function clock(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = Math.floor(totalSeconds % 60)
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

function distributeTalkTime(names: string[]) {
  if (names.length === 0) return []
  if (names.length === 1) return [{ name: names[0], percent: 100 }]
  const hostShare = names.length === 2 ? 48 : 36
  const remaining = 100 - hostShare
  const weights = names.slice(1).map((_, index) => Math.max(1, names.length - 1 - index))
  const weightTotal = weights.reduce((sum, value) => sum + value, 0)
  const percents = names.slice(1).map((_, index) => Math.round((weights[index] / weightTotal) * remaining))
  const result = [{ name: names[0], percent: hostShare }, ...names.slice(1).map((name, index) => ({ name, percent: percents[index] }))]
  const diff = 100 - result.reduce((sum, item) => sum + item.percent, 0)
  result[result.length - 1].percent += diff
  return result
}

export function buildLiveReportContent(meeting: Meeting): GeneratedMeetingContent {
  const blueprint = BLUEPRINTS[meeting.type] ?? BLUEPRINTS.Product
  const title = meeting.title
  const participantNames = Array.from(
    new Set([meeting.host, ...meeting.participants.map((person) => person.name)].filter(Boolean)),
  )
  const speakers = participantNames.length > 0 ? participantNames : ['Jordan Ellis']
  const pickSpeaker = (slot: SpeakerSlot) => {
    if (slot === 'host') return speakers[0]
    if (slot === 'second') return speakers[1] ?? speakers[0]
    return speakers[2] ?? speakers[1] ?? speakers[0]
  }

  const durationSec = Math.max(15, Math.round(meeting.durationSec || 60))
  const beatCount = blueprint.dialogue.length
  const transcript: TranscriptSegment[] = blueprint.dialogue.map((beat, index) => {
    const startSec = Math.max(1, Math.round((durationSec * 0.9 * index) / beatCount))
    const nextStart = Math.round((durationSec * 0.9 * (index + 1)) / beatCount)
    const endSec = Math.max(startSec + 2, Math.min(durationSec, nextStart - 1))
    return {
      id: `${meeting.id}-seg-${index + 1}`,
      startSec,
      endSec,
      speaker: pickSpeaker(beat.speaker),
      text: fill(beat.text, title),
    }
  })

  ;(meeting.liveChat ?? []).forEach((line, index) => {
    const startSec = Math.max(1, Math.round(durationSec * (0.06 + 0.1 * index)))
    transcript.push({
      id: `${meeting.id}-chat-${index + 1}`,
      startSec,
      endSec: Math.min(durationSec, startSec + 4),
      speaker: line.author,
      text: line.text,
    })
  })
  transcript.sort((a, b) => a.startSec - b.startSec || a.id.localeCompare(b.id))

  const decisions: Decision[] = blueprint.decisions.map((text, index) => ({
    id: `${meeting.id}-d${index + 1}`,
    text: fill(text, title),
    madeBy: speakers[Math.min(index, speakers.length - 1)],
    timestampSec: Math.round(durationSec * (index === 0 ? 0.42 : 0.68)),
  }))

  const today = new Date()
  const tasks: GeneratedTaskSeed[] = blueprint.actions.map((action, index) => ({
    title: fill(action.title, title),
    assignee: speakers[(index + (speakers.length > 1 ? 1 : 0)) % speakers.length],
    dueDate: isoDate(addDays(today, action.dueInDays + 1)),
    priority: action.priority,
    timestampSec: Math.round(durationSec * (0.58 + index * 0.09)),
  }))

  const summary = fill(blueprint.summary, title)
  const keyPoints = blueprint.keyPoints.map((point) => fill(point, title))
  const highlightSec = Math.round(durationSec * 0.5)
  const insights: MeetingInsights = {
    sentiment: blueprint.sentiment,
    engagement: Math.min(94, 82 + speakers.length * 2),
    talkTime: distributeTalkTime(speakers),
    topics: blueprint.topics.map((topic) => ({ label: topic.label, percent: topic.share })),
    risks: blueprint.risks,
    openQuestions: blueprint.openQuestions,
    highlight: `${blueprint.highlight} — ${speakers[0]}, ${clock(highlightSec)}`,
  }

  const aiReport: AiMeetingReport = {
    status: 'ready',
    model: 'MeetMind AI · v2 (mock)',
    generatedAt: new Date().toISOString(),
    confidence: 90 + (title.length % 7),
    executiveSummary: summary,
    discussionTopics: blueprint.topics.map((topic) => ({
      label: topic.label,
      summary: topic.detail,
      share: topic.share,
    })),
    risks: blueprint.risks,
    blockers: blueprint.blockers,
    openQuestions: blueprint.openQuestions,
  }

  return { summary, keyPoints, decisions, transcript, insights, aiReport, tasks }
}

export function buildAiReportFromMeeting(meeting: Meeting): AiMeetingReport {
  if (meeting.status === 'failed') {
    return {
      status: 'failed',
      executiveSummary: '',
      discussionTopics: [],
      risks: [],
      blockers: [],
      openQuestions: [],
    }
  }
  if (meeting.status === 'processing') {
    return {
      status: 'processing',
      executiveSummary: '',
      discussionTopics: [],
      risks: [],
      blockers: [],
      openQuestions: [],
    }
  }
  if (meeting.status === 'scheduled' || meeting.status === 'live') {
    return {
      status: 'not_started',
      executiveSummary: '',
      discussionTopics: [],
      risks: [],
      blockers: [],
      openQuestions: [],
    }
  }

  const insights = meeting.insights
  const keyPoints = meeting.keyPoints
  return {
    status: 'ready',
    model: 'MeetMind AI · v2 (mock)',
    generatedAt: new Date(new Date(meeting.date).getTime() + (meeting.durationSec + 45) * 1000).toISOString(),
    confidence: 92,
    executiveSummary: meeting.summary,
    discussionTopics: (insights?.topics ?? []).map((topic) => {
      const keywords = topic.label
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((word) => word.length > 3)
      const matched = keyPoints.find((point) =>
        keywords.some((word) => point.toLowerCase().includes(word)),
      )
      return {
        label: topic.label,
        summary:
          matched ?? `${topic.label} was a key thread, captured in the highlights and transcript.`,
        share: topic.percent,
      }
    }),
    risks: insights?.risks ?? [],
    blockers: keyPoints.filter((point) => /block|depend|gate|waiting|risk/i.test(point)),
    openQuestions: insights?.openQuestions ?? [],
  }
}

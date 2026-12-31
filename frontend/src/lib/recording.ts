export interface CapturedRecording {
  blob: Blob
  mimeType: string
  sizeBytes: number
  durationSec: number
}

export interface RecordingCapture {
  stop: () => Promise<CapturedRecording | null>
}

const RECORDING_FONT = "'Inter', ui-sans-serif, system-ui, sans-serif"
const DISPLAY_FONT = "'Sora', 'Inter', ui-sans-serif, system-ui, sans-serif"

function pickMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return ''
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
    'video/mp4',
  ]
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? ''
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + width, y, x + width, y + height, r)
  ctx.arcTo(x + width, y + height, x, y + height, r)
  ctx.arcTo(x, y + height, x, y, r)
  ctx.arcTo(x, y, x + width, y, r)
  ctx.closePath()
}

function clock(totalSeconds: number) {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

function paintBackdrop(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const gradient = ctx.createLinearGradient(0, 0, width, height)
  gradient.addColorStop(0, '#0c0a15')
  gradient.addColorStop(0.55, '#141024')
  gradient.addColorStop(1, '#1b1333')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)

  ctx.strokeStyle = 'rgba(255,255,255,0.045)'
  ctx.lineWidth = 1
  const step = 48
  for (let x = step; x < width; x += step) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, height)
    ctx.stroke()
  }
  for (let y = step; y < height; y += step) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
    ctx.stroke()
  }

  const glow = ctx.createRadialGradient(width * 0.82, height * 0.12, 10, width * 0.82, height * 0.12, width * 0.55)
  glow.addColorStop(0, 'rgba(139, 92, 246, 0.30)')
  glow.addColorStop(1, 'rgba(139, 92, 246, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, width, height)
}

function paintRecordingChrome(
  ctx: CanvasRenderingContext2D,
  width: number,
  elapsedSec: number,
) {
  ctx.save()
  // Brand mark
  roundedRect(ctx, 40, 34, 34, 34, 10)
  const brand = ctx.createLinearGradient(40, 34, 74, 68)
  brand.addColorStop(0, '#a78bfa')
  brand.addColorStop(1, '#6366f1')
  ctx.fillStyle = brand
  ctx.fill()
  ctx.fillStyle = '#0d0b16'
  ctx.font = `700 16px ${DISPLAY_FONT}`
  ctx.textBaseline = 'middle'
  ctx.fillText('M', 53, 52)
  ctx.fillStyle = 'rgba(244,242,255,0.94)'
  ctx.font = `600 17px ${DISPLAY_FONT}`
  ctx.fillText('MeetMind', 86, 52)
  ctx.fillStyle = 'rgba(226,222,255,0.55)'
  ctx.font = `500 12px ${RECORDING_FONT}`
  ctx.fillText('AUTOMATIC RECORDING', 180, 52)

  // REC pill
  const pillW = 122
  roundedRect(ctx, width - 40 - pillW, 32, pillW, 36, 18)
  ctx.fillStyle = 'rgba(244, 63, 94, 0.16)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(251, 113, 133, 0.5)'
  ctx.lineWidth = 1
  ctx.stroke()
  const pulse = 0.55 + 0.45 * Math.abs(Math.sin(elapsedSec * Math.PI * 1.2))
  ctx.globalAlpha = pulse
  ctx.beginPath()
  ctx.arc(width - 40 - pillW + 20, 50, 5.5, 0, Math.PI * 2)
  ctx.fillStyle = '#fb7185'
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.fillStyle = '#ffe4e8'
  ctx.font = `700 13px ${RECORDING_FONT}`
  ctx.fillText(`REC  ${clock(elapsedSec)}`, width - 40 - pillW + 34, 51)
  ctx.restore()
}

function wrapTitle(ctx: CanvasRenderingContext2D, title: string, maxWidth: number, maxLines: number) {
  const words = title.split(/\s+/)
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const next = current ? `${current} ${word}` : word
    if (ctx.measureText(next).width > maxWidth && current) {
      lines.push(current)
      current = word
      if (lines.length === maxLines) break
    } else {
      current = next
    }
  }
  if (lines.length < maxLines && current) lines.push(current)
  return lines.slice(0, maxLines)
}

function drawParticipantStrip(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  participants: { name: string; isLocal?: boolean }[],
) {
  const visible = participants.slice(0, 4)
  const remaining = participants.length - visible.length
  ctx.save()
  let x = 44
  const y = height - 108
  visible.forEach((person, index) => {
    const label = person.isLocal ? `${person.name} (you)` : person.name
    ctx.font = `500 13px ${RECORDING_FONT}`
    const labelW = ctx.measureText(label).width
    const chipW = Math.min(230, labelW + 62)
    roundedRect(ctx, x, y, chipW, 48, 14)
    ctx.fillStyle = 'rgba(15, 12, 26, 0.72)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.10)'
    ctx.lineWidth = 1
    ctx.stroke()

    const tones = ['#a78bfa', '#818cf8', '#c4b5fd', '#34d399']
    ctx.beginPath()
    ctx.arc(x + 26, y + 24, 16, 0, Math.PI * 2)
    ctx.fillStyle = `${tones[index % tones.length]}33`
    ctx.fill()
    ctx.strokeStyle = `${tones[index % tones.length]}88`
    ctx.stroke()
    ctx.fillStyle = tones[index % tones.length]
    ctx.font = `600 11px ${RECORDING_FONT}`
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.fillText(initials(person.name), x + 26, y + 25)
    ctx.textAlign = 'left'
    ctx.fillStyle = 'rgba(244,242,255,0.92)'
    ctx.font = `500 12px ${RECORDING_FONT}`
    ctx.fillText(label.length > 18 ? `${label.slice(0, 17)}…` : label, x + 50, y + 25)
    x += chipW + 12
  })
  if (remaining > 0 && x < width - 120) {
    roundedRect(ctx, x, y, 78, 48, 14)
    ctx.fillStyle = 'rgba(15, 12, 26, 0.6)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'
    ctx.stroke()
    ctx.fillStyle = 'rgba(226,222,255,0.72)'
    ctx.font = `500 12px ${RECORDING_FONT}`
    ctx.fillText(`+${remaining} more`, x + 12, y + 25)
  }
  ctx.restore()
}

function drawWaveform(ctx: CanvasRenderingContext2D, x: number, y: number, elapsedSec: number, maxWidth: number, height: number) {
  const barCount = 36
  const gap = 5
  const barWidth = 4
  for (let i = 0; i < barCount; i += 1) {
    const wobble = 0.28 + 0.72 * Math.abs(Math.sin(elapsedSec * (1.6 + i * 0.09) + i * 0.7))
    const h = Math.max(4, wobble * height)
    const barX = x + i * (barWidth + gap)
    if (barX + barWidth > x + maxWidth) break
    roundedRect(ctx, barX, y + (height - h) / 2, barWidth, h, 2)
    ctx.fillStyle = i % 5 === 0 ? 'rgba(196,181,253,0.9)' : 'rgba(139,92,246,0.65)'
    ctx.fill()
  }
}

function drawLocalVideo(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  ctx.save()
  roundedRect(ctx, x, y, width, height, 20)
  ctx.clip()
  ctx.fillStyle = '#100d1c'
  ctx.fillRect(x, y, width, height)
  if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
    const scale = Math.max(width / video.videoWidth, height / video.videoHeight)
    const drawW = video.videoWidth * scale
    const drawH = video.videoHeight * scale
    ctx.drawImage(video, x + (width - drawW) / 2, y + (height - drawH) / 2, drawW, drawH)
  }
  ctx.restore()
  roundedRect(ctx, x, y, width, height, 20)
  ctx.strokeStyle = 'rgba(167,139,250,0.55)'
  ctx.lineWidth = 1.5
  ctx.stroke()
  roundedRect(ctx, x + 12, y + height - 34, 74, 22, 11)
  ctx.fillStyle = 'rgba(10,8,18,0.72)'
  ctx.fill()
  ctx.fillStyle = 'rgba(244,242,255,0.9)'
  ctx.font = `600 10px ${RECORDING_FONT}`
  ctx.textBaseline = 'middle'
  ctx.fillText('YOU · LIVE', x + 23, y + height - 22)
}

export function canCaptureCanvasRecording(): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined') return false
  if (typeof MediaRecorder === 'undefined') return false
  const canvas = document.createElement('canvas')
  return typeof canvas.captureStream === 'function'
}

/**
 * Captures a branded composite of the live meeting (title, participants,
 * waveform, optional local camera PiP) into a real WebM clip. This stands in for
 * a LiveKit Egress recording until the media backend is connected.
 */
export function startMeetingRecording(options: {
  title: string
  participants: { name: string; isLocal?: boolean }[]
  localVideo?: HTMLVideoElement | null
}): RecordingCapture | null {
  if (!canCaptureCanvasRecording()) return null

  const width = 960
  const height = 540
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const mimeType = pickMimeType()
  let captureStream: MediaStream | null = null
  let recorder: MediaRecorder
  try {
    captureStream = canvas.captureStream(12)
    recorder = new MediaRecorder(
      captureStream,
      mimeType ? { mimeType, videoBitsPerSecond: 600_000 } : { videoBitsPerSecond: 600_000 },
    )
    recorder.start(1000)
  } catch {
    captureStream?.getTracks().forEach((track) => track.stop())
    return null
  }

  const chunks: Blob[] = []
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) chunks.push(event.data)
  }

  const startedAt = performance.now()
  const draw = () => {
    const elapsedSec = (performance.now() - startedAt) / 1000
    paintBackdrop(ctx, width, height)
    paintRecordingChrome(ctx, width, elapsedSec)

    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = 'rgba(244, 242, 255, 0.96)'
    ctx.font = `600 30px ${DISPLAY_FONT}`
    const lines = wrapTitle(ctx, options.title, 600, 2)
    lines.forEach((line, index) => {
      ctx.fillText(line, 44, 146 + index * 38)
    })
    ctx.fillStyle = 'rgba(203, 198, 235, 0.68)'
    ctx.font = `500 14px ${RECORDING_FONT}`
    ctx.fillText('Captured automatically after all participants consented', 44, 146 + lines.length * 38 + 10)

    const localVideo = options.localVideo
    if (localVideo && localVideo.readyState >= 2) {
      drawLocalVideo(ctx, localVideo, width - 44 - 268, 116, 268, 196)
    } else {
      const x = width - 44 - 268
      const y = 116
      roundedRect(ctx, x, y, 268, 196, 20)
      ctx.fillStyle = 'rgba(26, 20, 46, 0.78)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,0.08)'
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(x + 134, y + 86, 36, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(167, 139, 250, 0.2)'
      ctx.fill()
      ctx.fillStyle = '#c4b5fd'
      ctx.font = `600 24px ${DISPLAY_FONT}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(initials(options.participants[0]?.name ?? 'MeetMind'), x + 134, y + 88)
      ctx.textAlign = 'left'
      ctx.fillStyle = 'rgba(226,222,255,0.72)'
      ctx.font = `500 12px ${RECORDING_FONT}`
      ctx.fillText('Camera off · avatar view', x + 72, y + 152)
    }

    roundedRect(ctx, 40, height - 190, width - 80, 62, 16)
    ctx.fillStyle = 'rgba(15, 12, 26, 0.6)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.07)'
    ctx.lineWidth = 1
    ctx.stroke()
    drawWaveform(ctx, 62, height - 180, elapsedSec, 360, 42)
    ctx.fillStyle = 'rgba(226, 222, 255, 0.62)'
    ctx.font = `600 11px ${RECORDING_FONT}`
    ctx.textBaseline = 'middle'
    ctx.fillText('TRANSCRIPT & SUMMARY WILL BE GENERATED', 470, height - 159)

    drawParticipantStrip(ctx, width, height, options.participants)
  }

  draw()
  const timer = window.setInterval(draw, 110)

  return {
    stop: () =>
      new Promise<CapturedRecording | null>((resolve) => {
        window.clearInterval(timer)
        const durationSec = Math.max(1, Math.round((performance.now() - startedAt) / 1000))
        let settled = false
        const finish = () => {
          if (settled) return
          settled = true
          captureStream?.getTracks().forEach((track) => track.stop())
          if (chunks.length === 0) {
            resolve(null)
            return
          }
          const type = mimeType || 'video/webm'
          const blob = new Blob(chunks, { type })
          resolve({ blob, mimeType: type, sizeBytes: blob.size, durationSec })
        }
        recorder.onstop = finish
        if (recorder.state === 'inactive') {
          finish()
          return
        }
        try {
          recorder.requestData()
          recorder.stop()
        } catch {
          finish()
        }
      }),
  }
}

/**
 * Produces a short branded clip for seeded demo recordings so “Download
 * recording” always yields a real, playable WebM file.
 */
export function recordDemoClip(options: { title: string; subtitle: string }): Promise<CapturedRecording | null> {
  if (!canCaptureCanvasRecording()) return Promise.resolve(null)
  const width = 640
  const height = 360
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return Promise.resolve(null)

  const mimeType = pickMimeType()
  let recorder: MediaRecorder
  try {
    recorder = new MediaRecorder(
      canvas.captureStream(12),
      mimeType ? { mimeType, videoBitsPerSecond: 450_000 } : { videoBitsPerSecond: 450_000 },
    )
  } catch {
    return Promise.resolve(null)
  }

  const chunks: Blob[] = []
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) chunks.push(event.data)
  }

  const totalMs = 2200
  const startedAt = performance.now()
  const draw = () => {
    const progress = Math.min(1, (performance.now() - startedAt) / totalMs)
    paintBackdrop(ctx, width, height)
    ctx.save()
    roundedRect(ctx, 24, 24, 26, 26, 8)
    const brand = ctx.createLinearGradient(24, 24, 50, 50)
    brand.addColorStop(0, '#a78bfa')
    brand.addColorStop(1, '#6366f1')
    ctx.fillStyle = brand
    ctx.fill()
    ctx.fillStyle = '#0d0b16'
    ctx.font = `700 12px ${DISPLAY_FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('M', 37, 38)
    ctx.textAlign = 'left'
    ctx.fillStyle = 'rgba(244,242,255,0.94)'
    ctx.font = `600 14px ${DISPLAY_FONT}`
    ctx.fillText('MeetMind', 60, 38)
    ctx.fillStyle = 'rgba(226,222,255,0.55)'
    ctx.font = `500 11px ${RECORDING_FONT}`
    ctx.fillText('RECORDING CLIP', width - 148, 38)

    ctx.fillStyle = 'rgba(244, 242, 255, 0.96)'
    ctx.font = `600 24px ${DISPLAY_FONT}`
    ctx.textBaseline = 'alphabetic'
    const lines = wrapTitle(ctx, options.title, width - 96, 2)
    lines.forEach((line, index) => ctx.fillText(line, 48, 150 + index * 32))
    ctx.fillStyle = 'rgba(203,198,235,0.7)'
    ctx.font = `500 14px ${RECORDING_FONT}`
    ctx.fillText(options.subtitle, 48, 150 + lines.length * 32 + 12)

    roundedRect(ctx, 48, height - 58, width - 96, 6, 3)
    ctx.fillStyle = 'rgba(255,255,255,0.1)'
    ctx.fill()
    roundedRect(ctx, 48, height - 58, Math.max(6, (width - 96) * progress), 6, 3)
    ctx.fillStyle = '#8b5cf6'
    ctx.fill()
    ctx.fillStyle = 'rgba(226,222,255,0.6)'
    ctx.font = `500 11px ${RECORDING_FONT}`
    ctx.fillText('MeetMind demo recording preview', 48, height - 26)
    ctx.restore()
  }
  draw()
  const timer = window.setInterval(draw, 80)

  return new Promise((resolve) => {
    const finish = () => {
      window.clearInterval(timer)
      if (chunks.length === 0) {
        resolve(null)
        return
      }
      const type = mimeType || 'video/webm'
      const blob = new Blob(chunks, { type })
      resolve({ blob, mimeType: type, sizeBytes: blob.size, durationSec: 3 })
    }
    recorder.onstop = finish
    recorder.start(500)
    window.setTimeout(() => {
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop()
        } catch {
          finish()
        }
      }
    }, totalMs + 120)
  })
}

export function downloadRecordingBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export function downloadRecordingUrl(url: string, filename: string) {
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
}

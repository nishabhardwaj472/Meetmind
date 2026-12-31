import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

export type LocalMediaStatus = 'idle' | 'requesting' | 'ready' | 'denied'

export interface LocalMediaController {
  stream: MediaStream | null
  screenStream: MediaStream | null
  cameraOn: boolean
  micOn: boolean
  sharing: boolean
  mockShare: boolean
  status: LocalMediaStatus
  notice: string | null
  dismissNotice: () => void
  requestPreview: () => Promise<void>
  toggleCamera: () => Promise<void>
  toggleMic: () => Promise<void>
  startScreenShare: () => Promise<void>
  stopScreenShare: () => void
  stopAll: () => void
}

async function acquireTracks(video: boolean, audio: boolean): Promise<MediaStream | null> {
  const md = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined
  if (!md?.getUserMedia) return null
  try {
    return await md.getUserMedia({ video, audio })
  } catch {
    return null
  }
}

export function useLocalMedia(): LocalMediaController {
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null)
  const [cameraOn, setCameraOn] = useState(true)
  const [micOn, setMicOn] = useState(true)
  const [mockShare, setMockShare] = useState(false)
  const [status, setStatus] = useState<LocalMediaStatus>('idle')
  const [notice, setNotice] = useState<string | null>(null)

  const streamRef = useRef<MediaStream | null>(null)
  const screenStreamRef = useRef<MediaStream | null>(null)
  const cameraOnRef = useRef(true)
  const micOnRef = useRef(true)
  const requestingRef = useRef(false)

  const applyStream = useCallback((next: MediaStream | null) => {
    streamRef.current = next
    setStream(next)
    if (!next) return
    const videoTracks = next.getVideoTracks().filter((track) => track.readyState === 'live')
    const audioTracks = next.getAudioTracks().filter((track) => track.readyState === 'live')
    if (videoTracks.length > 0) {
      videoTracks.forEach((track) => {
        track.enabled = cameraOnRef.current
      })
    } else {
      cameraOnRef.current = false
      setCameraOn(false)
    }
    if (audioTracks.length > 0) {
      audioTracks.forEach((track) => {
        track.enabled = micOnRef.current
      })
    } else {
      micOnRef.current = false
      setMicOn(false)
    }
  }, [])

  const requestPreview = useCallback(async () => {
    if (requestingRef.current || streamRef.current) return
    requestingRef.current = true
    setStatus('requesting')
    try {
      let next = await acquireTracks(true, true)
      if (!next) {
        next = await acquireTracks(false, true)
        if (next) {
          cameraOnRef.current = false
          setCameraOn(false)
          setNotice(
            'Camera preview is unavailable — you will join with your avatar until a camera is connected.',
          )
        } else {
          next = await acquireTracks(true, false)
          if (next) {
            micOnRef.current = false
            setMicOn(false)
            setNotice(
              'Microphone is unavailable — others will not hear you, but you can still join and use chat.',
            )
          }
        }
      }
      if (next) {
        applyStream(next)
        setStatus('ready')
      } else {
        cameraOnRef.current = false
        micOnRef.current = false
        setCameraOn(false)
        setMicOn(false)
        setStatus('denied')
        setNotice(
          'Camera and microphone are unavailable here. You can still join with your avatar and use chat.',
        )
      }
    } finally {
      requestingRef.current = false
    }
  }, [applyStream])

  const toggleCamera = useCallback(async () => {
    const current = streamRef.current
    const track = current?.getVideoTracks().find((item) => item.readyState === 'live')
    if (track) {
      const next = !cameraOnRef.current
      track.enabled = next
      cameraOnRef.current = next
      setCameraOn(next)
      return
    }
    if (cameraOnRef.current) {
      cameraOnRef.current = false
      setCameraOn(false)
      return
    }
    const nextStream = await acquireTracks(true, false)
    if (!nextStream) {
      setNotice('Camera is unavailable. Check your browser permissions and try again.')
      return
    }
    if (current) {
      nextStream.getVideoTracks().forEach((item) => current.addTrack(item))
      cameraOnRef.current = true
      setCameraOn(true)
      applyStream(current)
    } else {
      cameraOnRef.current = true
      setCameraOn(true)
      applyStream(nextStream)
    }
    setStatus('ready')
    setNotice(null)
  }, [applyStream])

  const toggleMic = useCallback(async () => {
    const current = streamRef.current
    const track = current?.getAudioTracks().find((item) => item.readyState === 'live')
    if (track) {
      const next = !micOnRef.current
      track.enabled = next
      micOnRef.current = next
      setMicOn(next)
      return
    }
    if (micOnRef.current) {
      micOnRef.current = false
      setMicOn(false)
      return
    }
    const nextStream = await acquireTracks(false, true)
    if (!nextStream) {
      setNotice('Microphone is unavailable. Check your browser permissions and try again.')
      return
    }
    if (current) {
      nextStream.getAudioTracks().forEach((item) => current.addTrack(item))
      micOnRef.current = true
      setMicOn(true)
      applyStream(current)
    } else {
      micOnRef.current = true
      setMicOn(true)
      applyStream(nextStream)
    }
    setStatus('ready')
    setNotice(null)
  }, [applyStream])

  const stopScreenShare = useCallback(() => {
    screenStreamRef.current?.getTracks().forEach((track) => track.stop())
    screenStreamRef.current = null
    setScreenStream(null)
    setMockShare(false)
  }, [])

  const startScreenShare = useCallback(async () => {
    if (screenStreamRef.current) return
    const md = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined
    let embedded = false
    try {
      embedded = window.self !== window.top
    } catch {
      embedded = true
    }
    const automated = typeof navigator !== 'undefined' && navigator.webdriver === true

    // Cross-origin previews can't grant display capture, and automated sessions
    // have no picker UI — use the built-in presentation preview in those cases.
    if (!md?.getDisplayMedia || embedded || automated) {
      setMockShare(true)
      setNotice(
        'Screen capture is not available in this view — sharing a mock screen preview instead.',
      )
      return
    }

    try {
      const next = await md.getDisplayMedia({ video: true, audio: false })
      screenStreamRef.current = next
      setScreenStream(next)
      setMockShare(false)
      next.getVideoTracks()[0]?.addEventListener('ended', () => {
        screenStreamRef.current?.getTracks().forEach((track) => track.stop())
        screenStreamRef.current = null
        setScreenStream(null)
        setMockShare(false)
      })
    } catch {
      setMockShare(true)
      setNotice(
        'Screen capture is not available in this view — sharing a mock screen preview instead.',
      )
    }
  }, [])

  const stopAll = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    screenStreamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    screenStreamRef.current = null
    setStream(null)
    setScreenStream(null)
    setMockShare(false)
    setStatus('idle')
  }, [])

  useEffect(
    () => () => {
      streamRef.current?.getTracks().forEach((track) => track.stop())
      screenStreamRef.current?.getTracks().forEach((track) => track.stop())
    },
    [],
  )

  return useMemo(
    () => ({
      stream,
      screenStream,
      cameraOn,
      micOn,
      sharing: Boolean(screenStream) || mockShare,
      mockShare,
      status,
      notice,
      dismissNotice: () => setNotice(null),
      requestPreview,
      toggleCamera,
      toggleMic,
      startScreenShare,
      stopScreenShare,
      stopAll,
    }),
    [
      stream,
      screenStream,
      cameraOn,
      micOn,
      mockShare,
      status,
      notice,
      requestPreview,
      toggleCamera,
      toggleMic,
      startScreenShare,
      stopScreenShare,
      stopAll,
    ],
  )
}

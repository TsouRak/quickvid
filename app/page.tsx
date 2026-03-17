'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

type RecordingState = 'idle' | 'recording' | 'uploading'

const MAX_DURATION = 2 * 60 // 2 minutes in seconds

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0')
  const s = (seconds % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

export default function RecorderPage() {
  const router = useRouter()
  const videoRef = useRef<HTMLVideoElement>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const streamRef = useRef<MediaStream | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const [recordingState, setRecordingState] = useState<RecordingState>('idle')
  const [elapsed, setElapsed] = useState(0)
  const [camError, setCamError] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)

  // Request webcam + mic on mount
  useEffect(() => {
    let active = true
    navigator.mediaDevices
      .getUserMedia({ video: true, audio: true })
      .then((stream) => {
        if (!active) return
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }
      })
      .catch(() => {
        if (!active) return
        setCamError('Camera or microphone access was denied. Please allow access and reload.')
      })

    return () => {
      active = false
    }
  }, [])

  // Cleanup stream on unmount
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop())
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  const stopRecordingAndUpload = useCallback(async (chunks: Blob[]) => {
    setRecordingState('uploading')
    setUploadError(null)

    const blob = new Blob(chunks, { type: 'video/webm' })
    const id = crypto.randomUUID()
    const fileName = `${id}.webm`

    const { error } = await supabase.storage
      .from('videos')
      .upload(fileName, blob, {
        contentType: 'video/webm',
        upsert: false,
      })

    if (error) {
      setUploadError(`Upload failed: ${error.message}`)
      setRecordingState('idle')
      return
    }

    router.push(`/v/${id}`)
  }, [router])

  const stopRecording = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    mediaRecorderRef.current?.stop()
  }, [])

  const startRecording = useCallback(() => {
    const stream = streamRef.current
    if (!stream) return

    chunksRef.current = []
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
      ? 'video/webm;codecs=vp9,opus'
      : 'video/webm'

    const recorder = new MediaRecorder(stream, { mimeType })
    mediaRecorderRef.current = recorder

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data)
    }

    recorder.onstop = () => {
      stopRecordingAndUpload(chunksRef.current)
    }

    recorder.start(250) // collect data every 250ms
    setElapsed(0)
    setRecordingState('recording')

    timerRef.current = setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 1
        if (next >= MAX_DURATION) {
          stopRecording()
        }
        return next
      })
    }, 1000)
  }, [stopRecordingAndUpload, stopRecording])

  const progress = Math.min((elapsed / MAX_DURATION) * 100, 100)

  return (
    <main className="min-h-screen bg-zinc-950 text-white flex flex-col items-center px-4 py-12">
      {/* Header */}
      <div className="w-full max-w-2xl mb-10 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-white">
          Quickvid <span className="text-zinc-400 font-normal text-2xl">by Vohitra</span>
        </h1>
        <p className="mt-2 text-zinc-400 text-sm">
          Enregistre une vidéo, obtiens un lien en 1 clic — sans compte, sans friction.
        </p>
      </div>

      {/* Camera error */}
      {camError && (
        <div className="w-full max-w-2xl mb-6 rounded-xl bg-red-950/60 border border-red-800 px-4 py-3 text-red-300 text-sm">
          {camError}
        </div>
      )}

      {/* Upload error */}
      {uploadError && (
        <div className="w-full max-w-2xl mb-6 rounded-xl bg-red-950/60 border border-red-800 px-4 py-3 text-red-300 text-sm">
          {uploadError}
        </div>
      )}

      {/* Webcam preview */}
      <div className="w-full max-w-2xl relative rounded-2xl overflow-hidden bg-zinc-900 border border-zinc-800 shadow-2xl aspect-video">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="w-full h-full object-cover scale-x-[-1]"
        />

        {/* Recording indicator */}
        {recordingState === 'recording' && (
          <div className="absolute top-4 left-4 flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
            <span className="text-xs font-medium text-white/80 bg-black/40 px-2 py-0.5 rounded-full">
              REC
            </span>
          </div>
        )}

        {/* Timer */}
        {recordingState === 'recording' && (
          <div className="absolute top-4 right-4 text-sm font-mono font-semibold text-white bg-black/50 px-3 py-1 rounded-full">
            {formatTime(elapsed)} / {formatTime(MAX_DURATION)}
          </div>
        )}

        {/* Uploading overlay */}
        {recordingState === 'uploading' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 gap-4">
            <svg
              className="animate-spin w-10 h-10 text-indigo-400"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            <span className="text-white font-medium text-lg">Uploading…</span>
          </div>
        )}
      </div>

      {/* Progress bar (only while recording) */}
      {recordingState === 'recording' && (
        <div className="w-full max-w-2xl mt-3 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-500 rounded-full transition-all duration-1000"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {/* Controls */}
      <div className="mt-6 flex gap-4">
        {recordingState === 'idle' && (
          <button
            onClick={startRecording}
            disabled={!!camError}
            className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-colors shadow-lg shadow-indigo-900/40"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
            Start recording
          </button>
        )}

        {recordingState === 'recording' && (
          <button
            onClick={stopRecording}
            className="flex items-center gap-2 px-6 py-3 bg-zinc-700 hover:bg-zinc-600 text-white font-semibold rounded-xl transition-colors shadow-lg"
          >
            <span className="w-3 h-3 rounded-sm bg-white" />
            Stop &amp; get link
          </button>
        )}
      </div>

      {/* Max duration hint */}
      {recordingState === 'idle' && (
        <p className="mt-4 text-zinc-500 text-xs">Max 2 minutes · No account needed</p>
      )}
    </main>
  )
}

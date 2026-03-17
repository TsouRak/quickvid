'use client'

import { useState } from 'react'
import Link from 'next/link'

interface Props {
  videoUrl: string
}

export default function ViewerClient({ videoUrl }: Props) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      // fallback: select the url manually
    }
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-white flex flex-col items-center px-4 py-12">
      {/* Header */}
      <div className="w-full max-w-2xl mb-8 flex items-center justify-between">
        <Link
          href="/"
          className="text-lg font-semibold tracking-tight text-white hover:text-zinc-300 transition-colors"
        >
          Quickvid <span className="text-zinc-500 font-normal text-base">by Vohitra</span>
        </Link>
        <Link
          href="/"
          className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors border border-zinc-800 hover:border-zinc-600 px-3 py-1.5 rounded-lg"
        >
          + New recording
        </Link>
      </div>

      {/* Video player */}
      <div className="w-full max-w-2xl rounded-2xl overflow-hidden bg-black border border-zinc-800 shadow-2xl aspect-video">
        <video
          src={videoUrl}
          autoPlay
          controls
          playsInline
          className="w-full h-full"
        />
      </div>

      {/* Share section */}
      <div className="mt-6 w-full max-w-2xl flex flex-col items-center gap-3">
        <button
          onClick={handleCopy}
          className={`flex items-center gap-2 px-6 py-3 font-semibold rounded-xl transition-all shadow-lg ${
            copied
              ? 'bg-emerald-600 shadow-emerald-900/40 text-white'
              : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-900/40 text-white'
          }`}
        >
          {copied ? (
            <>
              <CheckIcon />
              Copied!
            </>
          ) : (
            <>
              <LinkIcon />
              Copy link
            </>
          )}
        </button>

        <p className="text-zinc-500 text-xs text-center">
          Partage ce lien — la vidéo est accessible sans compte.
        </p>
      </div>
    </main>
  )
}

function LinkIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

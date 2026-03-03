import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { GraduationCap, Search, Briefcase } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Welcome | Edupreneur',
  description: 'You are now part of the Edupreneur network.',
}

export default async function WelcomePage({
  searchParams,
}: {
  searchParams: Promise<{ college?: string }>
}) {
  const { college } = await searchParams

  const collegeName = college
    ? decodeURIComponent(college).trim()
    : 'Your University'

  return (
    <div className="relative w-full max-w-3xl text-center px-6 py-16 overflow-hidden">

      {/* Radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0
          bg-[radial-gradient(ellipse_at_center,rgba(49,46,129,0.45)_0%,transparent_70%)]"
      />

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center gap-6">

        {/* Brand Logo */}
        <div className="animate-pulse drop-shadow-[0_0_30px_rgba(99,102,241,0.5)]">
          <Image
            src="/LOGO1.png"
            alt="Edupreneur"
            width={220}
            height={55}
            className="h-14 w-auto"
            priority
          />
        </div>

        {/* Graduation cap */}
        <div className="drop-shadow-[0_0_28px_rgba(99,102,241,0.65)]">
          <GraduationCap
            className="w-16 h-16 text-indigo-400 animate-bounce"
            strokeWidth={1.5}
          />
        </div>

        {/* Headline */}
        <h1 className="text-4xl font-extrabold tracking-tight text-white leading-tight">
          Welcome to the Network.
        </h1>

        {/* Campus verification badge */}
        <p className="text-xl font-bold text-emerald-400 animate-pulse">
          You are officially verified for{' '}
          <span className="text-white">{collegeName}</span>
        </p>

        {/* Sub-copy */}
        <p className="text-sm text-slate-400 max-w-md">
          Check your <strong className="text-slate-300">.edu inbox</strong> to confirm
          your email. Then choose how you want to get started:
        </p>

        {/* ── Choice Cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8 w-full max-w-xl">

          {/* Card A — The Student */}
          <Link
            href="/feed"
            className="group flex flex-col items-center gap-4 p-6 rounded-2xl
              bg-slate-800/50 border border-white/10
              hover:border-emerald-500/50 hover:shadow-[0_0_20px_rgba(16,185,129,0.2)]
              transition-all duration-200"
          >
            <div className="w-14 h-14 rounded-full bg-slate-900 flex items-center justify-center
              group-hover:bg-emerald-500/10 transition-colors duration-200">
              <Search className="w-7 h-7 text-emerald-400" strokeWidth={1.5} />
            </div>
            <div className="space-y-1">
              <p className="text-lg font-bold text-white">Student</p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Browse services, watch videos, and support my peers.
              </p>
            </div>
          </Link>

          {/* Card B — The Edupreneur */}
          <Link
            href="/dashboard"
            className="group flex flex-col items-center gap-4 p-6 rounded-2xl
              bg-slate-800/50 border border-white/10
              hover:border-indigo-500/50 hover:shadow-[0_0_20px_rgba(99,102,241,0.2)]
              transition-all duration-200"
          >
            <div className="w-14 h-14 rounded-full bg-slate-900 flex items-center justify-center
              group-hover:bg-indigo-500/10 transition-colors duration-200">
              <Briefcase className="w-7 h-7 text-indigo-400" strokeWidth={1.5} />
            </div>
            <div className="space-y-1">
              <p className="text-lg font-bold text-white">Edupreneur</p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Set up my business, track expenses, and post my work.
              </p>
            </div>
          </Link>

        </div>

        {/* Reassurance text */}
        <p className="text-slate-500 text-xs mt-8 max-w-md">
          Note: You can easily switch between Student and Edupreneur modes at any time
          from your profile settings.
        </p>

      </div>
    </div>
  )
}

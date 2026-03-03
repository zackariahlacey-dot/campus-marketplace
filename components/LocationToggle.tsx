'use client'

import { useLocation } from '@/contexts/LocationContext'

export default function LocationToggle() {
  const { mode, toggleMode, userUniversity } = useLocation()
  const isNational = mode === 'national'

  return (
    <button
      type="button"
      onClick={toggleMode}
      className="relative flex items-center gap-1.5 bg-slate-800/80 border border-white/10
        rounded-full px-3 py-1.5 text-xs font-medium
        hover:border-white/20 transition-all duration-200
        focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
    >
      {/* Background slider */}
      <div
        className={`absolute inset-y-1 rounded-full transition-all duration-300 ease-out ${
          isNational 
            ? 'left-[50%] right-1 bg-indigo-500/30' 
            : 'left-1 right-[50%] bg-emerald-500/30'
        }`}
      />

      {/* Local option */}
      <span
        className={`relative z-10 flex items-center gap-1 px-1 transition-colors duration-200 ${
          !isNational ? 'text-emerald-400' : 'text-slate-500'
        }`}
      >
        <span>📍</span>
        <span className="hidden sm:inline">{userUniversity}</span>
      </span>

      {/* Divider */}
      <span className="text-slate-600">|</span>

      {/* National option */}
      <span
        className={`relative z-10 flex items-center gap-1 px-1 transition-colors duration-200 ${
          isNational ? 'text-indigo-400' : 'text-slate-500'
        }`}
      >
        <span>🌎</span>
        <span className="hidden sm:inline">National</span>
      </span>
    </button>
  )
}

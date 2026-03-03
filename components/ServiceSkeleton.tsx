'use client'

import { motion } from 'framer-motion'

function ShimmerBar({ className }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-slate-700/50 rounded ${className}`}>
      <motion.div
        className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-slate-600/30 to-transparent"
        animate={{ x: ['0%', '200%'] }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          ease: 'linear',
        }}
      />
    </div>
  )
}

export default function ServiceSkeleton() {
  return (
    <div className="bg-slate-800 border border-white/5 rounded-xl overflow-hidden">
      {/* Thumbnail skeleton with shimmer */}
      <div className="relative aspect-[4/3] bg-slate-700/30 overflow-hidden">
        <motion.div
          className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-slate-600/20 to-transparent"
          animate={{ x: ['0%', '200%'] }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            ease: 'linear',
            delay: 0.2,
          }}
        />
      </div>

      {/* Content skeleton */}
      <div className="p-3 space-y-3">
        {/* Title */}
        <ShimmerBar className="h-4 w-3/4" />
        
        {/* Seller row */}
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-full bg-slate-700/50 overflow-hidden relative">
            <motion.div
              className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-slate-600/30 to-transparent"
              animate={{ x: ['0%', '200%'] }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                ease: 'linear',
                delay: 0.3,
              }}
            />
          </div>
          <ShimmerBar className="h-3 w-20" />
          <ShimmerBar className="h-3 w-12" />
        </div>

        {/* Bottom row */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-1">
            <ShimmerBar className="w-4 h-4" />
            <ShimmerBar className="h-3 w-8" />
          </div>
          <div className="h-5 w-12 rounded bg-emerald-500/10 relative overflow-hidden">
            <motion.div
              className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-emerald-400/20 to-transparent"
              animate={{ x: ['0%', '200%'] }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                ease: 'linear',
                delay: 0.4,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export function ServiceSkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
        >
          <ServiceSkeleton />
        </motion.div>
      ))}
    </div>
  )
}

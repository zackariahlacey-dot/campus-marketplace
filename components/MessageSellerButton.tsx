'use client'

import { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageCircle, Loader2, CheckCircle2, X } from 'lucide-react'
import { useStartConversation } from '@/hooks/useStartConversation'

type MessageSellerButtonProps = {
  sellerId: string
  context?: {
    type: 'item' | 'service'
    id: string
    title: string
  }
  className?: string
  variant?: 'default' | 'compact'
}

function MessageToast({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000)
    return () => clearTimeout(timer)
  }, [onClose])

  return (
    <motion.div
      initial={{ opacity: 0, y: 50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.9 }}
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100]"
    >
      <div className="flex items-center gap-3 bg-emerald-500 text-white px-5 py-3.5 rounded-xl 
        shadow-2xl shadow-emerald-500/30 backdrop-blur-sm">
        <CheckCircle2 className="w-5 h-5 shrink-0" />
        <span className="font-medium">Message sent! Opening chat...</span>
        <button
          type="button"
          onClick={onClose}
          className="ml-1 hover:bg-white/20 rounded-full p-1 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  )
}

export default function MessageSellerButton({
  sellerId,
  context,
  className = '',
  variant = 'default',
}: MessageSellerButtonProps) {
  const { startConversation, loading, showToast, dismissToast } = useStartConversation()

  const baseStyles = variant === 'compact'
    ? 'flex items-center justify-center gap-2 bg-slate-700/50 hover:bg-indigo-500 border border-white/10 hover:border-indigo-500 text-slate-300 hover:text-white text-sm font-medium py-2 rounded-lg transition-all duration-200 hover:shadow-[0_0_12px_rgba(99,102,241,0.4)]'
    : 'flex items-center justify-center gap-2 bg-slate-700/50 hover:bg-slate-700 border border-white/10 text-white font-medium py-3 rounded-xl transition-colors'

  return (
    <>
      <button
        type="button"
        onClick={() => startConversation(sellerId, context)}
        disabled={loading}
        className={`${baseStyles} disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <MessageCircle className="w-4 h-4" />
        )}
        {loading ? 'Opening...' : 'Message Seller'}
      </button>

      <AnimatePresence>
        {showToast && <MessageToast onClose={dismissToast} />}
      </AnimatePresence>
    </>
  )
}

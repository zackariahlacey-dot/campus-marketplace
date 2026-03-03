'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Star,
  X,
  Sparkles,
  Loader2,
  CheckCircle2,
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'

type ReviewModalProps = {
  isOpen: boolean
  onClose: () => void
  bookingId: string
  serviceId: string
  sellerId: string
  serviceTitle: string
  onSuccess?: () => void
}

function InteractiveStars({
  rating,
  onRate,
  size = 'large',
}: {
  rating: number
  onRate: (value: number) => void
  size?: 'small' | 'large'
}) {
  const [hover, setHover] = useState(0)

  const starSize = size === 'large' ? 'w-10 h-10' : 'w-6 h-6'
  const gap = size === 'large' ? 'gap-2' : 'gap-1'

  return (
    <div className={`flex items-center ${gap}`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const isActive = star <= (hover || rating)
        return (
          <motion.button
            key={star}
            type="button"
            onMouseEnter={() => setHover(star)}
            onMouseLeave={() => setHover(0)}
            onClick={() => onRate(star)}
            className={`${starSize} transition-all duration-150 ${
              isActive ? 'text-amber-400' : 'text-slate-600 hover:text-slate-500'
            }`}
            whileHover={{ scale: 1.15 }}
            whileTap={{ scale: 0.95 }}
          >
            <Star
              className="w-full h-full"
              fill={isActive ? 'currentColor' : 'none'}
              strokeWidth={1.5}
            />
          </motion.button>
        )
      })}
    </div>
  )
}

const ratingLabels: Record<number, string> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Great',
  5: 'Excellent',
}

export default function ReviewModal({
  isOpen,
  onClose,
  bookingId,
  serviceId,
  sellerId,
  serviceTitle,
  onSuccess,
}: ReviewModalProps) {
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen) {
      setRating(0)
      setComment('')
      setSubmitting(false)
      setSubmitted(false)
      setError(null)
    }
  }, [isOpen])

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  const handleSubmit = async () => {
    if (rating === 0 || submitting) return

    setSubmitting(true)
    setError(null)

    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        setError('Please log in to submit a review')
        setSubmitting(false)
        return
      }

      const { error: insertError } = await supabase.from('reviews').insert({
        service_id: serviceId,
        booking_id: bookingId,
        reviewer_id: user.id,
        seller_id: sellerId,
        rating,
        comment: comment.trim() || null,
      })

      if (insertError) {
        if (insertError.code === '23505') {
          setError('You have already reviewed this booking')
        } else {
          setError('Failed to submit review. Please try again.')
        }
        setSubmitting(false)
        return
      }

      setSubmitted(true)
      onSuccess?.()

      setTimeout(() => {
        onClose()
      }, 2000)
    } catch (err) {
      setError('Something went wrong. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/70 backdrop-blur-md"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative w-full max-w-md bg-slate-800 border border-white/10 
              rounded-3xl overflow-hidden shadow-2xl"
          >
            {/* Close button */}
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full 
                bg-slate-700/50 hover:bg-slate-700 flex items-center justify-center
                transition-colors"
            >
              <X className="w-4 h-4 text-slate-400" />
            </button>

            <AnimatePresence mode="wait">
              {!submitted ? (
                <motion.div
                  key="form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="p-8 space-y-6"
                >
                  {/* Header */}
                  <div className="text-center space-y-2">
                    <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/20
                      border border-amber-500/30 flex items-center justify-center mb-4">
                      <Star className="w-8 h-8 text-amber-400" />
                    </div>
                    <h2 className="text-2xl font-bold text-white">Rate Your Experience</h2>
                    <p className="text-sm text-slate-400 max-w-xs mx-auto">
                      How was your experience with <span className="text-white font-medium">{serviceTitle}</span>?
                    </p>
                  </div>

                  {/* Star Rating */}
                  <div className="flex flex-col items-center space-y-3">
                    <InteractiveStars rating={rating} onRate={setRating} />
                    <AnimatePresence mode="wait">
                      {rating > 0 && (
                        <motion.span
                          key={rating}
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          className="text-sm font-medium text-amber-400"
                        >
                          {ratingLabels[rating]}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Comment */}
                  <AnimatePresence>
                    {rating > 0 && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="space-y-2"
                      >
                        <label className="block text-sm font-medium text-slate-300">
                          Share more details (optional)
                        </label>
                        <textarea
                          value={comment}
                          onChange={(e) => setComment(e.target.value)}
                          placeholder="What made this experience great? Any tips for other students?"
                          rows={4}
                          maxLength={500}
                          className="w-full bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-3
                            text-sm text-white placeholder:text-slate-500 resize-none
                            focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-transparent
                            transition-all"
                        />
                        <div className="flex justify-end">
                          <span className="text-xs text-slate-500">{comment.length}/500</span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Error */}
                  {error && (
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-sm text-red-400 text-center"
                    >
                      {error}
                    </motion.p>
                  )}

                  {/* Submit Button */}
                  <motion.button
                    type="button"
                    onClick={handleSubmit}
                    disabled={rating === 0 || submitting}
                    className="w-full bg-indigo-500 hover:bg-indigo-600 text-white font-bold
                      py-4 rounded-xl transition-all
                      shadow-[0_0_25px_rgba(99,102,241,0.4)]
                      hover:shadow-[0_0_35px_rgba(99,102,241,0.5)]
                      disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none
                      flex items-center justify-center gap-2"
                    whileHover={rating > 0 && !submitting ? { scale: 1.02 } : {}}
                    whileTap={rating > 0 && !submitting ? { scale: 0.98 } : {}}
                  >
                    {submitting ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5" />
                        Submit Review
                      </>
                    )}
                  </motion.button>
                </motion.div>
              ) : (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="p-12 flex flex-col items-center space-y-6"
                >
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', damping: 15, delay: 0.1 }}
                    className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center"
                  >
                    <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                  </motion.div>
                  <div className="text-center space-y-2">
                    <h3 className="text-2xl font-bold text-white">Thank You!</h3>
                    <p className="text-sm text-slate-400 max-w-xs">
                      Your review helps other students find great services on campus.
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-6 h-6 ${
                          star <= rating ? 'text-amber-400 fill-amber-400' : 'text-slate-600'
                        }`}
                      />
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

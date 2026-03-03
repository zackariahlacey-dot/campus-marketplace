'use client'

import { useState, useRef, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft,
  Play,
  Pause,
  Volume2,
  VolumeX,
  ShieldCheck,
  Star,
  Clock,
  MapPin,
  Check,
  Sparkles,
  Loader2,
  CheckCircle2,
  X,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Lock,
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import MessageSellerButton from '@/components/MessageSellerButton'
import type { AddOn, IntakeQuestion } from '@/types'

type ServiceData = {
  id: string
  title: string
  description: string | null
  category: string | null
  price_cents: number
  hero_image_url: string | null
  hero_video_url: string | null
  add_ons: AddOn[] | null
  intake_questions: IntakeQuestion[] | null
  seller: {
    id: string
    full_name: string | null
    university: string | null
    avatar_url: string | null
    bio: string | null
  } | null
}

type Props = {
  service: ServiceData
}

type BookingState = 'idle' | 'submitting' | 'success'

const timeSlots = [
  '9:00 AM', '9:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
  '12:00 PM', '12:30 PM', '1:00 PM', '1:30 PM', '2:00 PM', '2:30 PM',
  '3:00 PM', '3:30 PM', '4:00 PM', '4:30 PM', '5:00 PM', '5:30 PM',
  '6:00 PM', '6:30 PM', '7:00 PM', '7:30 PM', '8:00 PM',
]

function getDaysInMonth(year: number, month: number): Date[] {
  const days: Date[] = []
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  
  // Add padding for days before the 1st
  const startPadding = firstDay.getDay()
  for (let i = startPadding - 1; i >= 0; i--) {
    const date = new Date(year, month, -i)
    days.push(date)
  }
  
  // Add all days in the month
  for (let i = 1; i <= lastDay.getDate(); i++) {
    days.push(new Date(year, month, i))
  }
  
  // Add padding to complete the grid
  const endPadding = 42 - days.length
  for (let i = 1; i <= endPadding; i++) {
    days.push(new Date(year, month + 1, i))
  }
  
  return days
}

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
}

function isBeforeToday(date: Date): boolean {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return date < today
}

export default function ServiceStorefront({ service }: Props) {
  const router = useRouter()
  const videoRef = useRef<HTMLVideoElement>(null)
  
  const [isPlaying, setIsPlaying] = useState(true)
  const [isMuted, setIsMuted] = useState(true)
  const [selectedAddOns, setSelectedAddOns] = useState<Set<number>>(new Set())
  const [intakeResponses, setIntakeResponses] = useState<Record<number, string>>({})
  const [bookingState, setBookingState] = useState<BookingState>('idle')
  const [showSuccess, setShowSuccess] = useState(false)
  
  // Scheduling modal state
  const [showScheduleModal, setShowScheduleModal] = useState(false)
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [selectedTime, setSelectedTime] = useState<string | null>(null)
  const [currentMonth, setCurrentMonth] = useState(new Date())

  const seller = service.seller
  const sellerName = seller?.full_name || 'Campus Seller'
  const initials = sellerName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const basePrice = service.price_cents / 100
  const addOns = service.add_ons || []
  const intakeQuestions = service.intake_questions || []

  const addOnsTotal = Array.from(selectedAddOns).reduce((sum, idx) => {
    return sum + (addOns[idx]?.price_cents || 0) / 100
  }, 0)
  const totalPrice = basePrice + addOnsTotal

  const toggleAddOn = (index: number) => {
    setSelectedAddOns((prev) => {
      const next = new Set(prev)
      if (next.has(index)) {
        next.delete(index)
      } else {
        next.add(index)
      }
      return next
    })
  }

  const updateIntakeResponse = (index: number, value: string) => {
    setIntakeResponses((prev) => ({ ...prev, [index]: value }))
  }

  const allRequiredAnswered = intakeQuestions.every((q, idx) => {
    if (!q.required) return true
    return intakeResponses[idx]?.trim()
  })

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause()
      } else {
        videoRef.current.play()
      }
      setIsPlaying(!isPlaying)
    }
  }

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted
      setIsMuted(!isMuted)
    }
  }

  const calendarDays = useMemo(() => {
    return getDaysInMonth(currentMonth.getFullYear(), currentMonth.getMonth())
  }, [currentMonth])

  const monthName = currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  const prevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))
  }

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))
  }

  const openScheduleModal = () => {
    if (!allRequiredAnswered) return
    setShowScheduleModal(true)
  }

  const parseTimeSlot = (date: Date, timeStr: string): Date => {
    const [time, period] = timeStr.split(' ')
    const [hours, minutes] = time.split(':').map(Number)
    let hour24 = hours
    if (period === 'PM' && hours !== 12) hour24 += 12
    if (period === 'AM' && hours === 12) hour24 = 0
    
    const result = new Date(date)
    result.setHours(hour24, minutes, 0, 0)
    return result
  }

  const handleConfirmBooking = async () => {
    if (!selectedDate || !selectedTime || bookingState !== 'idle') return
    
    setBookingState('submitting')
    const supabase = createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/login')
      return
    }

    const scheduledAt = parseTimeSlot(selectedDate, selectedTime)
    const selectedAddOnsList = Array.from(selectedAddOns).map((idx) => addOns[idx])
    const intakeResponsesList = intakeQuestions.map((q, idx) => ({
      question: q.question,
      answer: intakeResponses[idx] || '',
    }))

    const { data: booking, error } = await supabase
      .from('bookings')
      .insert({
        service_id: service.id,
        buyer_id: user.id,
        seller_id: seller?.id,
        base_price_cents: service.price_cents,
        add_ons_selected: selectedAddOnsList.length > 0 ? selectedAddOnsList : null,
        total_cents: Math.round(totalPrice * 100),
        intake_responses: intakeResponsesList.length > 0 ? intakeResponsesList : null,
        status: 'pending',
        scheduled_at: scheduledAt.toISOString(),
      })
      .select('id')
      .single()

    if (error) {
      console.error('Booking error:', error)
      setBookingState('idle')
      return
    }

    if (seller?.id) {
      await supabase.from('notifications').insert({
        user_id: seller.id,
        type: 'booking',
        title: 'New Booking Request',
        message: `You have a new booking for "${service.title}" on ${selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })} at ${selectedTime}`,
        data: {
          booking_id: booking.id,
          service_id: service.id,
          total_cents: Math.round(totalPrice * 100),
          scheduled_at: scheduledAt.toISOString(),
        },
      })
    }

    setBookingState('success')
    setShowSuccess(true)
    setShowScheduleModal(false)

    setTimeout(() => {
      router.push(`/bookings/${booking.id}`)
    }, 2000)
  }

  const canBook = selectedDate && selectedTime && bookingState === 'idle'

  return (
    <div className="min-h-screen pb-24 lg:pb-8">
      {/* Success Toast */}
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-24 lg:bottom-8 left-1/2 -translate-x-1/2 z-50"
          >
            <div className="flex items-center gap-3 bg-emerald-500 text-white px-6 py-4 rounded-xl shadow-2xl shadow-emerald-500/30">
              <CheckCircle2 className="w-6 h-6" />
              <div>
                <p className="font-semibold">Booking Confirmed!</p>
                <p className="text-sm text-emerald-100">Redirecting to your receipt...</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Scheduling Modal */}
      <AnimatePresence>
        {showScheduleModal && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-md"
              onClick={() => setShowScheduleModal(false)}
            />

            {/* Modal */}
            <motion.div
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 100 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="relative w-full max-w-lg bg-slate-800 border border-white/10 
                rounded-t-3xl sm:rounded-3xl max-h-[90vh] overflow-hidden"
            >
              {/* Header */}
              <div className="sticky top-0 z-10 bg-slate-800/95 backdrop-blur-xl border-b border-white/5 px-6 py-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-white">Schedule Your Booking</h2>
                    <p className="text-sm text-slate-400 mt-0.5">{service.title}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowScheduleModal(false)}
                    className="w-8 h-8 rounded-full bg-slate-700/50 hover:bg-slate-700
                      flex items-center justify-center transition-colors"
                  >
                    <X className="w-4 h-4 text-slate-400" />
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="overflow-y-auto max-h-[calc(90vh-200px)] p-6 space-y-6">
                {/* Calendar */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-indigo-400" />
                      Select a Date
                    </h3>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={prevMonth}
                        className="w-8 h-8 rounded-full bg-slate-700/50 hover:bg-slate-700
                          flex items-center justify-center transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4 text-slate-400" />
                      </button>
                      <span className="text-sm font-medium text-white min-w-[140px] text-center">
                        {monthName}
                      </span>
                      <button
                        type="button"
                        onClick={nextMonth}
                        className="w-8 h-8 rounded-full bg-slate-700/50 hover:bg-slate-700
                          flex items-center justify-center transition-colors"
                      >
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      </button>
                    </div>
                  </div>

                  {/* Weekday headers */}
                  <div className="grid grid-cols-7 gap-1">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                      <div key={day} className="text-center text-xs font-medium text-slate-500 py-2">
                        {day}
                      </div>
                    ))}
                  </div>

                  {/* Calendar grid */}
                  <div className="grid grid-cols-7 gap-1">
                    {calendarDays.map((date, idx) => {
                      const isCurrentMonth = date.getMonth() === currentMonth.getMonth()
                      const isDisabled = isBeforeToday(date)
                      const isSelected = selectedDate && isSameDay(date, selectedDate)
                      const isToday = isSameDay(date, new Date())

                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={isDisabled || !isCurrentMonth}
                          onClick={() => setSelectedDate(date)}
                          className={`aspect-square rounded-xl text-sm font-medium
                            transition-all duration-150 ${
                            isSelected
                              ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30'
                              : isToday && !isSelected
                              ? 'bg-slate-700 text-white ring-2 ring-indigo-500/50'
                              : isDisabled || !isCurrentMonth
                              ? 'text-slate-600 cursor-not-allowed'
                              : 'text-slate-300 hover:bg-slate-700/50'
                          }`}
                        >
                          {date.getDate()}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Time Slots */}
                {selectedDate && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-4"
                  >
                    <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                      <Clock className="w-4 h-4 text-indigo-400" />
                      Select a Time
                    </h3>

                    <div className="grid grid-cols-4 gap-2">
                      {timeSlots.map((time) => {
                        const isSelected = selectedTime === time

                        return (
                          <button
                            key={time}
                            type="button"
                            onClick={() => setSelectedTime(time)}
                            className={`py-2.5 px-2 rounded-lg text-xs font-medium
                              transition-all duration-150 ${
                              isSelected
                                ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30'
                                : 'bg-slate-700/50 text-slate-300 hover:bg-slate-700 border border-white/5'
                            }`}
                          >
                            {time}
                          </button>
                        )
                      })}
                    </div>
                  </motion.div>
                )}

                {/* Selected summary */}
                {selectedDate && selectedTime && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-indigo-500/20 flex items-center justify-center">
                        <Calendar className="w-6 h-6 text-indigo-400" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {selectedDate.toLocaleDateString('en-US', {
                            weekday: 'long',
                            month: 'long',
                            day: 'numeric',
                          })}
                        </p>
                        <p className="text-sm text-indigo-300">{selectedTime}</p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Footer */}
              <div className="sticky bottom-0 bg-slate-800/95 backdrop-blur-xl border-t border-white/5 p-6 space-y-4">
                {/* Escrow Trust Banner */}
                <div className="flex items-center gap-3 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                  <Lock className="w-5 h-5 text-emerald-400 shrink-0" />
                  <p className="text-xs text-emerald-300 leading-relaxed">
                    Your payment is held securely in escrow until the service is marked complete.
                  </p>
                </div>

                {/* Price & Book */}
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <span className="text-sm text-slate-400">Total</span>
                    <p className="text-2xl font-bold text-white">${totalPrice.toFixed(0)}</p>
                  </div>
                  <motion.button
                    type="button"
                    onClick={handleConfirmBooking}
                    disabled={!canBook}
                    className="flex-1 flex items-center justify-center gap-2 bg-indigo-500 hover:bg-indigo-600 
                      text-white font-bold py-4 rounded-xl transition-all
                      shadow-[0_0_20px_rgba(99,102,241,0.4)]
                      disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
                    whileHover={canBook ? { scale: 1.02 } : {}}
                    whileTap={canBook ? { scale: 0.98 } : {}}
                  >
                    {bookingState === 'idle' && (
                      <>
                        <Lock className="w-4 h-4" />
                        Pay & Book
                      </>
                    )}
                    {bookingState === 'submitting' && (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Booking...
                      </>
                    )}
                    {bookingState === 'success' && (
                      <>
                        <CheckCircle2 className="w-5 h-5" />
                        Booked!
                      </>
                    )}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Cinematic Hero */}
      <div className="relative h-[50vh] lg:h-[60vh] bg-slate-900 overflow-hidden">
        {service.hero_video_url ? (
          <>
            <video
              ref={videoRef}
              src={service.hero_video_url}
              autoPlay
              loop
              muted
              playsInline
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/60 to-transparent" />
            
            <div className="absolute bottom-6 right-6 flex items-center gap-2 z-10">
              <button
                type="button"
                onClick={togglePlay}
                className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md border border-white/10
                  flex items-center justify-center hover:bg-black/60 transition-colors"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 text-white" />
                ) : (
                  <Play className="w-4 h-4 text-white" fill="currentColor" />
                )}
              </button>
              <button
                type="button"
                onClick={toggleMute}
                className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md border border-white/10
                  flex items-center justify-center hover:bg-black/60 transition-colors"
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4 text-white" />
                ) : (
                  <Volume2 className="w-4 h-4 text-white" />
                )}
              </button>
            </div>
          </>
        ) : service.hero_image_url ? (
          <>
            <img
              src={service.hero_image_url}
              alt={service.title}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent" />
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-indigo-900/50 to-purple-900/50">
            <span className="text-8xl font-bold text-white/20">{initials}</span>
          </div>
        )}

        <Link
          href="/search"
          className="absolute top-6 left-6 z-10 flex items-center gap-2 px-4 py-2
            bg-black/40 backdrop-blur-md border border-white/10 rounded-full
            text-sm text-white hover:bg-black/60 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </Link>

        <div className="absolute bottom-0 left-0 right-0 p-6 lg:p-8">
          <div className="max-w-4xl mx-auto">
            {service.category && (
              <span className="inline-block bg-indigo-500/30 backdrop-blur-sm text-indigo-300 
                text-xs font-medium px-3 py-1 rounded-full mb-3">
                {service.category}
              </span>
            )}
            <h1 className="text-3xl lg:text-4xl font-bold text-white mb-2">
              {service.title}
            </h1>
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star key={star} className="w-4 h-4 text-amber-400" fill="currentColor" />
                ))}
                <span className="text-slate-300 ml-1">New</span>
              </div>
              <span className="text-slate-400">•</span>
              <span className="text-slate-300">On Campus</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 lg:px-8 -mt-4 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Left Column - Details */}
          <div className="lg:col-span-3 space-y-6">
            {/* Seller Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-slate-800/80 backdrop-blur-md border border-white/10 rounded-2xl p-5"
            >
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600
                  flex items-center justify-center text-lg font-bold text-white shrink-0
                  ring-2 ring-white/10">
                  {seller?.avatar_url ? (
                    <img src={seller.avatar_url} alt={sellerName} className="w-full h-full rounded-full object-cover" />
                  ) : (
                    initials
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white truncate">{sellerName}</span>
                    <div className="flex items-center gap-1 px-2 py-0.5 bg-indigo-500/20 rounded-full shrink-0">
                      <ShieldCheck className="w-3 h-3 text-indigo-400" />
                      <span className="text-xs font-medium text-indigo-400">Verified</span>
                    </div>
                  </div>
                  {seller?.university && (
                    <p className="text-sm text-slate-400 mt-0.5">🎓 {seller.university}</p>
                  )}
                </div>
                {seller?.id && (
                  <MessageSellerButton
                    sellerId={seller.id}
                    context={{ type: 'service', id: service.id, title: service.title }}
                    className="!py-2 !px-4 !text-sm"
                  />
                )}
              </div>
              {seller?.bio && (
                <p className="text-sm text-slate-400 mt-4 leading-relaxed">{seller.bio}</p>
              )}
            </motion.div>

            {/* About */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-slate-800/50 border border-white/5 rounded-2xl p-5 space-y-3"
            >
              <h2 className="text-lg font-semibold text-white">About This Service</h2>
              <p className="text-slate-400 leading-relaxed">
                {service.description || 'No description provided.'}
              </p>
            </motion.div>

            {/* Quick Info */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="grid grid-cols-2 gap-4"
            >
              <div className="bg-slate-800/50 border border-white/5 rounded-xl p-4 space-y-1">
                <div className="flex items-center gap-2 text-slate-400">
                  <Clock className="w-4 h-4" />
                  <span className="text-xs font-medium">Response Time</span>
                </div>
                <p className="text-sm font-semibold text-white">Usually within 2 hours</p>
              </div>
              <div className="bg-slate-800/50 border border-white/5 rounded-xl p-4 space-y-1">
                <div className="flex items-center gap-2 text-slate-400">
                  <MapPin className="w-4 h-4" />
                  <span className="text-xs font-medium">Location</span>
                </div>
                <p className="text-sm font-semibold text-white">On Campus</p>
              </div>
            </motion.div>

            {/* Intake Form */}
            {intakeQuestions.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-slate-800/50 border border-white/5 rounded-2xl p-5 space-y-5"
              >
                <div>
                  <h2 className="text-lg font-semibold text-white">Before You Book</h2>
                  <p className="text-sm text-slate-400 mt-1">
                    Help the seller prepare by answering these questions
                  </p>
                </div>

                <div className="space-y-4">
                  {intakeQuestions.map((q, idx) => (
                    <div key={idx} className="space-y-2">
                      <label className="block text-sm font-medium text-slate-300">
                        {q.question}
                        {q.required && <span className="text-red-400 ml-1">*</span>}
                      </label>
                      <input
                        type="text"
                        value={intakeResponses[idx] || ''}
                        onChange={(e) => updateIntakeResponse(idx, e.target.value)}
                        placeholder="Type your answer..."
                        className="w-full bg-slate-900/50 border border-slate-700 text-white rounded-xl px-4 py-3
                          text-sm placeholder:text-slate-500
                          focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-transparent
                          transition-all"
                      />
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>

          {/* Right Column - Pricing Engine */}
          <div className="lg:col-span-2">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="sticky top-6 bg-slate-800/80 backdrop-blur-md border border-white/10 rounded-2xl p-6 space-y-6"
            >
              {/* Base Price */}
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">Base Price</span>
                  <span className="text-2xl font-bold text-emerald-400">${basePrice.toFixed(0)}</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">Starting rate for this service</p>
              </div>

              {/* Add-ons */}
              {addOns.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white">Customize Your Service</h3>
                    <span className="text-xs text-slate-500">{selectedAddOns.size} selected</span>
                  </div>

                  <div className="space-y-2">
                    {addOns.map((addon, idx) => {
                      const isSelected = selectedAddOns.has(idx)
                      return (
                        <motion.button
                          key={idx}
                          type="button"
                          onClick={() => toggleAddOn(idx)}
                          className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all ${
                            isSelected
                              ? 'bg-indigo-500/20 border-indigo-500/50'
                              : 'bg-slate-900/50 border-slate-700 hover:border-slate-600'
                          }`}
                          whileTap={{ scale: 0.98 }}
                        >
                          <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center
                            transition-colors ${
                              isSelected
                                ? 'bg-indigo-500 border-indigo-500'
                                : 'border-slate-600'
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3 text-white" />}
                          </div>
                          <span className={`flex-1 text-left text-sm ${
                            isSelected ? 'text-white font-medium' : 'text-slate-300'
                          }`}>
                            {addon.name}
                          </span>
                          <span className={`text-sm font-semibold ${
                            isSelected ? 'text-indigo-400' : 'text-emerald-400'
                          }`}>
                            +${(addon.price_cents / 100).toFixed(0)}
                          </span>
                        </motion.button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Total */}
              <div className="border-t border-white/10 pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm text-slate-400">Total</span>
                    {selectedAddOns.size > 0 && (
                      <div className="flex items-center gap-1 text-xs text-emerald-400 mt-0.5">
                        <Sparkles className="w-3 h-3" />
                        <span>Includes {selectedAddOns.size} add-on{selectedAddOns.size > 1 ? 's' : ''}</span>
                      </div>
                    )}
                  </div>
                  <motion.span
                    key={totalPrice}
                    initial={{ scale: 1.1 }}
                    animate={{ scale: 1 }}
                    className="text-3xl font-bold text-white"
                  >
                    ${totalPrice.toFixed(0)}
                  </motion.span>
                </div>
              </div>

              {/* Desktop Book Button */}
              <motion.button
                type="button"
                onClick={openScheduleModal}
                disabled={!allRequiredAnswered}
                className="hidden lg:flex w-full items-center justify-center gap-2 bg-indigo-500 hover:bg-indigo-600 
                  text-white font-bold py-4 rounded-xl transition-all duration-150
                  shadow-[0_0_20px_rgba(99,102,241,0.4)]
                  hover:shadow-[0_0_30px_rgba(99,102,241,0.5)]
                  disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
                whileHover={allRequiredAnswered ? { scale: 1.02 } : {}}
                whileTap={allRequiredAnswered ? { scale: 0.98 } : {}}
              >
                <Calendar className="w-5 h-5" />
                <span>Schedule & Book</span>
              </motion.button>

              {!allRequiredAnswered && intakeQuestions.length > 0 && (
                <p className="text-xs text-amber-400 text-center hidden lg:block">
                  Please answer all required questions above
                </p>
              )}

              <p className="text-xs text-slate-500 text-center hidden lg:block">
                You won't be charged until the service is confirmed.
              </p>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Booking Bar */}
      <div className="fixed bottom-0 left-0 right-0 lg:hidden z-40">
        <div className="bg-slate-900/95 backdrop-blur-xl border-t border-white/5 px-4 py-4">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold text-white">${totalPrice.toFixed(0)}</span>
                {selectedAddOns.size > 0 && (
                  <span className="text-xs text-slate-400">
                    (${basePrice.toFixed(0)} + ${addOnsTotal.toFixed(0)})
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">Total price</p>
            </div>

            <motion.button
              type="button"
              onClick={openScheduleModal}
              disabled={!allRequiredAnswered}
              className="flex-1 flex items-center justify-center gap-2 bg-indigo-500 hover:bg-indigo-600 
                text-white font-bold py-4 rounded-xl transition-all
                shadow-[0_0_20px_rgba(99,102,241,0.4)]
                disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
              whileTap={allRequiredAnswered ? { scale: 0.98 } : {}}
            >
              <Calendar className="w-5 h-5" />
              Schedule & Book
            </motion.button>
          </div>

          {!allRequiredAnswered && intakeQuestions.length > 0 && (
            <p className="text-xs text-amber-400 text-center mt-2">
              Please answer all required questions above
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

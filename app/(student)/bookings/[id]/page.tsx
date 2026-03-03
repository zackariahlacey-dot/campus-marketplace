'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { QRCodeSVG } from 'qrcode.react'
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  MessageCircle,
  Star,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Copy,
  Check,
  Sparkles,
  Shield,
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { useStartConversation } from '@/hooks/useStartConversation'
import ReviewModal from '@/components/ReviewModal'

type BookingDetail = {
  id: string
  service_id: string
  buyer_id: string
  seller_id: string
  base_price_cents: number
  add_ons_selected: { name: string; price_cents: number }[] | null
  total_cents: number
  intake_responses: { question: string; answer: string }[] | null
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled'
  scheduled_at: string | null
  created_at: string
  services: {
    id: string
    title: string
    category: string | null
  } | null
  profiles: {
    id: string
    full_name: string | null
    university: string | null
    avatar_url: string | null
  } | null
}

const statusConfig = {
  pending: {
    label: 'Pending Confirmation',
    color: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    glow: 'shadow-[0_0_20px_rgba(245,158,11,0.2)]',
    icon: Clock,
    description: 'Waiting for the Edupreneur to confirm your booking',
  },
  confirmed: {
    label: 'Confirmed',
    color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    glow: 'shadow-[0_0_20px_rgba(16,185,129,0.2)]',
    icon: CheckCircle2,
    description: 'Your booking is confirmed and ready',
  },
  completed: {
    label: 'Completed',
    color: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30',
    glow: 'shadow-[0_0_20px_rgba(99,102,241,0.2)]',
    icon: CheckCircle2,
    description: 'Service completed successfully',
  },
  cancelled: {
    label: 'Cancelled',
    color: 'bg-red-500/20 text-red-400 border-red-500/30',
    glow: '',
    icon: AlertCircle,
    description: 'This booking was cancelled',
  },
}

function formatDate(dateString: string | null): string {
  if (!dateString) return 'Date TBD'
  return new Date(dateString).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

function formatTime(dateString: string | null): string {
  if (!dateString) return 'Time TBD'
  return new Date(dateString).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

export default function BookingDetailPage() {
  const params = useParams()
  const router = useRouter()
  const bookingId = params.id as string

  const [booking, setBooking] = useState<BookingDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [existingReview, setExistingReview] = useState(false)
  const [existingRating, setExistingRating] = useState(0)
  const [showReviewModal, setShowReviewModal] = useState(false)

  const { startConversation, loading: messageLoading } = useStartConversation()

  useEffect(() => {
    async function fetchBooking() {
      const supabase = createClient()

      const { data, error } = await supabase
        .from('bookings')
        .select(`
          id,
          service_id,
          buyer_id,
          seller_id,
          base_price_cents,
          add_ons_selected,
          total_cents,
          intake_responses,
          status,
          scheduled_at,
          created_at,
          services:service_id (
            id,
            title,
            category
          ),
          profiles:seller_id (
            id,
            full_name,
            university,
            avatar_url
          )
        `)
        .eq('id', bookingId)
        .single()

      if (error || !data) {
        router.push('/bookings')
        return
      }

      setBooking(data as BookingDetail)

      // Check for existing review
      if (data.status === 'completed') {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          const { data: review } = await supabase
            .from('reviews')
            .select('rating')
            .eq('booking_id', bookingId)
            .eq('reviewer_id', user.id)
            .single()

          if (review) {
            setExistingReview(true)
            setExistingRating(review.rating)
          }
        }
      }

      setLoading(false)
    }

    fetchBooking()
  }, [bookingId, router])

  const copyBookingId = async () => {
    await navigator.clipboard.writeText(bookingId)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleReviewSuccess = () => {
    setExistingReview(true)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
      </div>
    )
  }

  if (!booking) return null

  const status = statusConfig[booking.status]
  const StatusIcon = status.icon
  const seller = booking.profiles
  const service = booking.services
  const addOns = booking.add_ons_selected || []

  const sellerInitials = (seller?.full_name || 'S')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const qrValue = JSON.stringify({
    bookingId: booking.id,
    total: booking.total_cents,
    sellerId: seller?.id,
    timestamp: Date.now(),
  })

  return (
    <div className="max-w-lg mx-auto space-y-6 pb-8">
      {/* Back Link */}
      <Link
        href="/bookings"
        className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Bookings
      </Link>

      {/* Digital Ticket Card */}
      <div className="relative">
        {/* Main ticket body */}
        <div className={`bg-slate-800 border border-white/10 rounded-t-3xl overflow-hidden ${status.glow}`}>
          {/* Status header */}
          <div className="bg-slate-900/50 px-6 py-4 border-b border-white/5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Booking Receipt
              </span>
              <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border ${status.color}`}>
                <StatusIcon className="w-3.5 h-3.5" />
                <span className="text-xs font-semibold">{status.label}</span>
              </div>
            </div>
          </div>

          {/* Service info */}
          <div className="p-6 space-y-6">
            <div className="space-y-2">
              {service?.category && (
                <span className="inline-block bg-indigo-500/20 text-indigo-400 text-xs font-medium px-2.5 py-1 rounded-md">
                  {service.category}
                </span>
              )}
              <h1 className="text-2xl font-bold text-white">
                {service?.title || 'Service'}
              </h1>
              <p className="text-sm text-slate-400">{status.description}</p>
            </div>

            {/* Provider card */}
            <div className="flex items-center gap-4 p-4 bg-slate-900/50 rounded-xl border border-white/5">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600
                flex items-center justify-center text-white font-semibold shrink-0">
                {seller?.avatar_url ? (
                  <img src={seller.avatar_url} alt="" className="w-full h-full rounded-full object-cover" />
                ) : (
                  sellerInitials
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-white truncate">{seller?.full_name || 'Provider'}</p>
                {seller?.university && (
                  <p className="text-xs text-slate-400">🎓 {seller.university}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (seller?.id && service) {
                    startConversation(seller.id, {
                      type: 'service',
                      id: service.id,
                      title: service.title,
                    })
                  }
                }}
                disabled={messageLoading}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 border border-white/10
                  rounded-lg text-sm text-slate-300 hover:text-white hover:border-white/20 transition-all"
              >
                {messageLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <MessageCircle className="w-4 h-4" />
                )}
                <span className="hidden sm:inline">Message</span>
              </button>
            </div>

            {/* Date & Time */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-900/30 rounded-xl p-4 space-y-1">
                <div className="flex items-center gap-2 text-slate-500">
                  <Calendar className="w-4 h-4" />
                  <span className="text-xs font-medium">Date</span>
                </div>
                <p className="text-sm font-semibold text-white">
                  {formatDate(booking.scheduled_at)}
                </p>
              </div>
              <div className="bg-slate-900/30 rounded-xl p-4 space-y-1">
                <div className="flex items-center gap-2 text-slate-500">
                  <Clock className="w-4 h-4" />
                  <span className="text-xs font-medium">Time</span>
                </div>
                <p className="text-sm font-semibold text-white">
                  {formatTime(booking.scheduled_at)}
                </p>
              </div>
            </div>

            {/* Price breakdown */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-300">Price Breakdown</h3>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Base Price</span>
                  <span className="text-white">${(booking.base_price_cents / 100).toFixed(2)}</span>
                </div>
                {addOns.map((addon, idx) => (
                  <div key={idx} className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">{addon.name}</span>
                    <span className="text-white">+${(addon.price_cents / 100).toFixed(2)}</span>
                  </div>
                ))}
                <div className="border-t border-white/10 pt-2 flex items-center justify-between">
                  <span className="font-semibold text-white">Total</span>
                  <span className="text-xl font-bold text-emerald-400">
                    ${(booking.total_cents / 100).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tear-off effect */}
        <div className="relative">
          <div className="absolute inset-x-0 top-0 border-t-2 border-dashed border-slate-600" />
          <div className="absolute -top-3 -left-3 w-6 h-6 rounded-full bg-slate-900" />
          <div className="absolute -top-3 -right-3 w-6 h-6 rounded-full bg-slate-900" />

          {/* QR Section or Review Section */}
          <div className="bg-slate-800 border border-t-0 border-white/10 rounded-b-3xl px-6 py-6 pt-8">
            {booking.status === 'confirmed' && (
              <div className="flex flex-col items-center space-y-4">
                {/* Security badge */}
                <div className="flex items-center gap-2 text-emerald-400 text-sm">
                  <Shield className="w-4 h-4" />
                  <span className="font-medium">Funds Held in Escrow</span>
                </div>

                {/* QR Code */}
                <div className="bg-white p-4 rounded-2xl">
                  <QRCodeSVG
                    value={qrValue}
                    size={180}
                    level="H"
                    includeMargin={false}
                    bgColor="#ffffff"
                    fgColor="#1e293b"
                  />
                </div>

                {/* Instructions */}
                <div className="text-center space-y-2 max-w-xs">
                  <p className="text-sm font-medium text-white">
                    Show this QR code to the Edupreneur
                  </p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Once they scan it after completing the service, the funds will be released from escrow to them.
                  </p>
                </div>
              </div>
            )}

            {booking.status === 'pending' && (
              <div className="flex flex-col items-center space-y-4 text-center">
                <div className="w-16 h-16 rounded-full bg-amber-500/10 flex items-center justify-center">
                  <Clock className="w-8 h-8 text-amber-400" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-white">Awaiting Confirmation</p>
                  <p className="text-xs text-slate-400 max-w-xs">
                    The Edupreneur will review and confirm your booking soon. You'll be notified when it's ready.
                  </p>
                </div>
              </div>
            )}

            {booking.status === 'completed' && (
              <div className="flex flex-col items-center space-y-6 py-4">
                {!existingReview ? (
                  <>
                    <div className="w-16 h-16 rounded-full bg-indigo-500/20 flex items-center justify-center">
                      <CheckCircle2 className="w-8 h-8 text-indigo-400" />
                    </div>
                    <div className="text-center space-y-2">
                      <h3 className="text-lg font-bold text-white">Service Completed!</h3>
                      <p className="text-sm text-slate-400 max-w-xs">
                        How was your experience? Your feedback helps other students find great services.
                      </p>
                    </div>
                    <motion.button
                      type="button"
                      onClick={() => setShowReviewModal(true)}
                      className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white font-bold
                        px-8 py-4 rounded-xl transition-all
                        shadow-[0_0_25px_rgba(245,158,11,0.4)]
                        hover:shadow-[0_0_35px_rgba(245,158,11,0.5)]"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <Star className="w-5 h-5" />
                      Leave a Review
                    </motion.button>
                  </>
                ) : (
                  <>
                    <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center">
                      <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                    </div>
                    <div className="text-center space-y-3">
                      <h3 className="text-lg font-bold text-white">Thanks for your review!</h3>
                      <div className="flex items-center justify-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-7 h-7 ${
                              star <= existingRating
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-slate-600'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-sm text-slate-400">
                        Your feedback helps other students find great services
                      </p>
                    </div>
                  </>
                )}
              </div>
            )}

            {booking.status === 'cancelled' && (
              <div className="flex flex-col items-center space-y-4 text-center py-4">
                <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center">
                  <AlertCircle className="w-8 h-8 text-red-400" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-white">Booking Cancelled</p>
                  <p className="text-xs text-slate-400 max-w-xs">
                    This booking was cancelled. If you were charged, a refund has been initiated.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Booking ID footer */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-800/50 rounded-xl border border-white/5">
        <div>
          <span className="text-xs text-slate-500">Booking ID</span>
          <p className="text-sm font-mono text-slate-300">#{bookingId.slice(-8).toUpperCase()}</p>
        </div>
        <button
          type="button"
          onClick={copyBookingId}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-700/50 hover:bg-slate-700
            rounded-lg text-xs text-slate-400 hover:text-white transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Help text */}
      <p className="text-center text-xs text-slate-500">
        Need help? <Link href="/support" className="text-indigo-400 hover:text-indigo-300">Contact Support</Link>
      </p>

      {/* Review Modal */}
      {booking && service && (
        <ReviewModal
          isOpen={showReviewModal}
          onClose={() => setShowReviewModal(false)}
          bookingId={booking.id}
          serviceId={booking.service_id}
          sellerId={booking.seller_id}
          serviceTitle={service.title}
          onSuccess={handleReviewSuccess}
        />
      )}
    </div>
  )
}

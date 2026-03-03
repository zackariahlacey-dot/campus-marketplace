'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Calendar, 
  Clock, 
  ChevronRight, 
  Loader2,
  CalendarX,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'

type BookingWithDetails = {
  id: string
  service_id: string
  total_cents: number
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled'
  scheduled_at: string | null
  created_at: string
  services: {
    title: string
    category: string | null
  } | null
  profiles: {
    full_name: string | null
    university: string | null
  } | null
}

type TabId = 'upcoming' | 'completed' | 'cancelled'

const tabs: { id: TabId; label: string; icon: typeof Calendar }[] = [
  { id: 'upcoming', label: 'Upcoming', icon: Calendar },
  { id: 'completed', label: 'Completed', icon: CheckCircle2 },
  { id: 'cancelled', label: 'Cancelled', icon: CalendarX },
]

const statusConfig = {
  pending: {
    label: 'Pending',
    color: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    glow: 'shadow-[0_0_12px_rgba(245,158,11,0.3)]',
    icon: Clock,
  },
  confirmed: {
    label: 'Confirmed',
    color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    glow: 'shadow-[0_0_12px_rgba(16,185,129,0.3)]',
    icon: CheckCircle2,
  },
  completed: {
    label: 'Completed',
    color: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
    glow: '',
    icon: CheckCircle2,
  },
  cancelled: {
    label: 'Cancelled',
    color: 'bg-red-500/20 text-red-400 border-red-500/30',
    glow: '',
    icon: AlertCircle,
  },
}

function formatDate(dateString: string | null): string {
  if (!dateString) return 'Date TBD'
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  })
}

function formatTime(dateString: string | null): string {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

function BookingSkeleton() {
  return (
    <div className="bg-slate-800/50 border border-white/5 rounded-2xl p-5 animate-pulse">
      <div className="flex items-start gap-4">
        <div className="w-14 h-14 rounded-xl bg-slate-700/50" />
        <div className="flex-1 space-y-3">
          <div className="h-5 bg-slate-700/50 rounded w-3/4" />
          <div className="h-4 bg-slate-700/50 rounded w-1/2" />
          <div className="flex gap-2">
            <div className="h-6 bg-slate-700/50 rounded-full w-20" />
            <div className="h-6 bg-slate-700/50 rounded w-24" />
          </div>
        </div>
        <div className="h-8 bg-emerald-500/20 rounded w-16" />
      </div>
    </div>
  )
}

function EmptyState({ tab }: { tab: TabId }) {
  const messages = {
    upcoming: {
      title: 'No upcoming bookings',
      subtitle: 'Browse services to book your first appointment',
      cta: 'Explore Services',
      href: '/search',
    },
    completed: {
      title: 'No completed bookings yet',
      subtitle: 'Your completed services will appear here',
      cta: null,
      href: null,
    },
    cancelled: {
      title: 'No cancelled bookings',
      subtitle: "Great! You haven't had to cancel anything",
      cta: null,
      href: null,
    },
  }

  const content = messages[tab]

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-16 text-center"
    >
      <div className="relative mb-6">
        <div className="w-20 h-20 rounded-full bg-slate-800 flex items-center justify-center">
          <Calendar className="w-8 h-8 text-slate-600" />
        </div>
        <motion.div
          className="absolute -top-1 -right-1"
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <Sparkles className="w-5 h-5 text-indigo-400" />
        </motion.div>
      </div>
      
      <h3 className="text-lg font-semibold text-white mb-1">{content.title}</h3>
      <p className="text-sm text-slate-400 mb-6">{content.subtitle}</p>
      
      {content.cta && content.href && (
        <Link
          href={content.href}
          className="inline-flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600
            text-white font-medium px-6 py-3 rounded-xl transition-all
            shadow-[0_0_15px_rgba(99,102,241,0.3)]
            hover:shadow-[0_0_20px_rgba(99,102,241,0.4)]"
        >
          {content.cta}
          <ChevronRight className="w-4 h-4" />
        </Link>
      )}
    </motion.div>
  )
}

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingWithDetails[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TabId>('upcoming')

  useEffect(() => {
    async function fetchBookings() {
      const supabase = createClient()
      
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data, error } = await supabase
        .from('bookings')
        .select(`
          id,
          service_id,
          total_cents,
          status,
          scheduled_at,
          created_at,
          services:service_id (
            title,
            category
          ),
          profiles:seller_id (
            full_name,
            university
          )
        `)
        .eq('buyer_id', user.id)
        .order('created_at', { ascending: false })

      if (!error && data) {
        setBookings(data as BookingWithDetails[])
      }
      setLoading(false)
    }

    fetchBookings()
  }, [])

  const filteredBookings = bookings.filter((booking) => {
    switch (activeTab) {
      case 'upcoming':
        return booking.status === 'pending' || booking.status === 'confirmed'
      case 'completed':
        return booking.status === 'completed'
      case 'cancelled':
        return booking.status === 'cancelled'
      default:
        return true
    }
  })

  const tabCounts = {
    upcoming: bookings.filter((b) => b.status === 'pending' || b.status === 'confirmed').length,
    completed: bookings.filter((b) => b.status === 'completed').length,
    cancelled: bookings.filter((b) => b.status === 'cancelled').length,
  }

  return (
    <div className="space-y-6">
      {/* Sticky Header */}
      <div className="sticky top-0 z-10 bg-slate-900/95 backdrop-blur-xl -mx-4 px-4 py-4 -mt-6 border-b border-white/5">
        <h1 className="text-2xl font-bold text-white tracking-tight">My Bookings</h1>
        <p className="text-sm text-slate-400 mt-1">
          Manage your service appointments
        </p>
      </div>

      {/* Animated Tab Bar */}
      <div className="bg-slate-800/50 border border-white/5 rounded-2xl p-1.5 flex gap-1">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id
          const TabIcon = tab.icon
          
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex-1 flex items-center justify-center gap-2 py-3 px-4
                rounded-xl text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'text-white'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute inset-0 bg-slate-700/80 border border-white/10 rounded-xl"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-2">
                <TabIcon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tabCounts[tab.id] > 0 && (
                  <span className={`min-w-[20px] h-5 px-1.5 rounded-full text-xs font-bold
                    flex items-center justify-center ${
                    isActive
                      ? 'bg-indigo-500 text-white'
                      : 'bg-slate-700 text-slate-400'
                  }`}>
                    {tabCounts[tab.id]}
                  </span>
                )}
              </span>
            </button>
          )
        })}
      </div>

      {/* Bookings List */}
      <div className="space-y-4">
        {loading ? (
          <>
            <BookingSkeleton />
            <BookingSkeleton />
            <BookingSkeleton />
          </>
        ) : filteredBookings.length === 0 ? (
          <EmptyState tab={activeTab} />
        ) : (
          <AnimatePresence mode="popLayout">
            {filteredBookings.map((booking, index) => {
              const status = statusConfig[booking.status]
              const StatusIcon = status.icon
              const service = booking.services
              const seller = booking.profiles

              return (
                <motion.div
                  key={booking.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Link
                    href={`/bookings/${booking.id}`}
                    className="block bg-slate-800/50 border border-white/5 rounded-2xl p-5
                      hover:bg-slate-800/80 hover:border-white/10 
                      hover:scale-[1.01] active:scale-[0.99]
                      transition-all duration-200 group"
                  >
                    <div className="flex items-start gap-4">
                      {/* Date block */}
                      <div className="w-14 h-14 rounded-xl bg-indigo-500/10 border border-indigo-500/20
                        flex flex-col items-center justify-center shrink-0">
                        <span className="text-xs font-medium text-indigo-400 uppercase">
                          {booking.scheduled_at 
                            ? new Date(booking.scheduled_at).toLocaleDateString('en-US', { month: 'short' })
                            : 'TBD'}
                        </span>
                        <span className="text-xl font-bold text-white">
                          {booking.scheduled_at 
                            ? new Date(booking.scheduled_at).getDate()
                            : '—'}
                        </span>
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="font-semibold text-white group-hover:text-indigo-300 transition-colors line-clamp-1">
                              {service?.title || 'Service'}
                            </h3>
                            <p className="text-sm text-slate-400 line-clamp-1">
                              with {seller?.full_name || 'Provider'}
                              {seller?.university && (
                                <span className="text-slate-500"> • 🎓 {seller.university}</span>
                              )}
                            </p>
                          </div>
                          
                          {/* Price */}
                          <span className="text-lg font-bold text-emerald-400 shrink-0">
                            ${(booking.total_cents / 100).toFixed(0)}
                          </span>
                        </div>

                        {/* Meta row */}
                        <div className="flex items-center gap-3 flex-wrap">
                          {/* Status badge */}
                          <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full
                            border text-xs font-medium ${status.color} ${status.glow}`}>
                            <StatusIcon className="w-3 h-3" />
                            {status.label}
                          </div>

                          {/* Date & Time */}
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <Clock className="w-3.5 h-3.5" />
                            <span>
                              {formatDate(booking.scheduled_at)}
                              {booking.scheduled_at && ` • ${formatTime(booking.scheduled_at)}`}
                            </span>
                          </div>
                        </div>

                        {/* Category tag */}
                        {service?.category && (
                          <span className="inline-block bg-slate-700/50 text-slate-400 text-[10px] font-medium
                            px-2 py-0.5 rounded">
                            {service.category}
                          </span>
                        )}
                      </div>

                      {/* Chevron */}
                      <ChevronRight className="w-5 h-5 text-slate-600 group-hover:text-slate-400
                        group-hover:translate-x-1 transition-all shrink-0 self-center" />
                    </div>
                  </Link>
                </motion.div>
              )
            })}
          </AnimatePresence>
        )}
      </div>

      {/* Quick stats */}
      {!loading && bookings.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="text-center text-xs text-slate-500 pt-4"
        >
          {bookings.length} total booking{bookings.length !== 1 ? 's' : ''}
        </motion.div>
      )}
    </div>
  )
}

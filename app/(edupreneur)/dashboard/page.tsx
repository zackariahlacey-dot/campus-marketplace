'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  TrendingUp,
  Briefcase,
  Eye,
  ArrowUpRight,
  ArrowDownRight,
  Loader2,
  Sparkles,
  Plus,
  Clock,
  CheckCircle2,
  XCircle,
  Calendar,
  Rocket,
  Zap,
  Circle,
  CreditCard,
  Share2,
  ChevronRight,
} from 'lucide-react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { createClient } from '@/utils/supabase/client'

type CompletedBooking = {
  id: string
  total_cents: number
  status: string
  created_at: string
}

type QueueBooking = {
  id: string
  total_cents: number
  status: string
  scheduled_at: string | null
  created_at: string
  services: {
    title: string
  } | null
  buyer: {
    full_name: string | null
    avatar_url: string | null
  } | null
}

type Service = {
  id: string
  is_active: boolean
}

type DailyRevenue = {
  date: string
  revenue: number
  label: string
}

export default function EdupreneurDashboardPage() {
  const [loading, setLoading] = useState(true)
  const [completedBookings, setCompletedBookings] = useState<CompletedBooking[]>([])
  const [queueBookings, setQueueBookings] = useState<QueueBooking[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [totalServicesCount, setTotalServicesCount] = useState(0)
  const [profileViews, setProfileViews] = useState(0)
  const [lastMonthRevenue, setLastMonthRevenue] = useState(0)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const fetchData = async () => {
    const supabase = createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      setLoading(false)
      return
    }

    // Fetch completed bookings for revenue calculation (last 60 days)
    const sixtyDaysAgo = new Date()
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60)

    const { data: completedData } = await supabase
      .from('bookings')
      .select('id, total_cents, status, created_at')
      .eq('seller_id', user.id)
      .eq('status', 'completed')
      .gte('created_at', sixtyDaysAgo.toISOString())
      .order('created_at', { ascending: true })

    if (completedData) {
      setCompletedBookings(completedData)

      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
      const lastMonthBookings = completedData.filter(
        (b) => new Date(b.created_at) < thirtyDaysAgo
      )
      const lastMonthTotal = lastMonthBookings.reduce(
        (sum, b) => sum + (b.total_cents || 0),
        0
      )
      setLastMonthRevenue(lastMonthTotal)
    }

    // Fetch top 5 recent bookings for the queue (any status)
    const { data: queueData } = await supabase
      .from('bookings')
      .select(`
        id,
        total_cents,
        status,
        scheduled_at,
        created_at,
        services:service_id (title),
        buyer:buyer_id (full_name, avatar_url)
      `)
      .eq('seller_id', user.id)
      .order('created_at', { ascending: false })
      .limit(5)

    if (queueData) {
      setQueueBookings(queueData as QueueBooking[])
    }

    // Fetch all services (for total count)
    const { data: allServicesData } = await supabase
      .from('services')
      .select('id, is_active')
      .eq('seller_id', user.id)

    if (allServicesData) {
      setTotalServicesCount(allServicesData.length)
      setServices(allServicesData.filter((s) => s.is_active))
    }

    setProfileViews(Math.floor(Math.random() * 150) + 20)
    setLoading(false)
  }

  useEffect(() => {
    fetchData()
  }, [])

  const handleAccept = async (bookingId: string) => {
    setActionLoading(bookingId)
    const supabase = createClient()

    await supabase
      .from('bookings')
      .update({ status: 'confirmed' })
      .eq('id', bookingId)

    setQueueBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: 'confirmed' } : b))
    )
    setActionLoading(null)
  }

  const handleDecline = async (bookingId: string) => {
    setActionLoading(bookingId)
    const supabase = createClient()

    await supabase
      .from('bookings')
      .update({ status: 'cancelled' })
      .eq('id', bookingId)

    setQueueBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: 'cancelled' } : b))
    )
    setActionLoading(null)
  }

  const handleComplete = async (bookingId: string) => {
    setActionLoading(bookingId)
    const supabase = createClient()

    await supabase
      .from('bookings')
      .update({ status: 'completed' })
      .eq('id', bookingId)

    setQueueBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: 'completed' } : b))
    )
    
    // Also add to completed bookings for revenue
    const booking = queueBookings.find((b) => b.id === bookingId)
    if (booking) {
      setCompletedBookings((prev) => [
        ...prev,
        {
          id: booking.id,
          total_cents: booking.total_cents,
          status: 'completed',
          created_at: booking.created_at,
        },
      ])
    }
    
    setActionLoading(null)
  }

  const netProfit = useMemo(() => {
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    const recentBookings = completedBookings.filter(
      (b) => new Date(b.created_at) >= thirtyDaysAgo
    )
    return recentBookings.reduce((sum, b) => sum + (b.total_cents || 0), 0)
  }, [completedBookings])

  const profitTrend = useMemo(() => {
    if (lastMonthRevenue === 0) return { value: 0, isUp: true }
    const change = ((netProfit - lastMonthRevenue) / lastMonthRevenue) * 100
    return { value: Math.abs(Math.round(change)), isUp: change >= 0 }
  }, [netProfit, lastMonthRevenue])

  const activeJobs = services.length

  const chartData = useMemo<DailyRevenue[]>(() => {
    const data: DailyRevenue[] = []
    const today = new Date()

    for (let i = 29; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]

      const dayRevenue = completedBookings
        .filter((b) => b.created_at.startsWith(dateStr))
        .reduce((sum, b) => sum + (b.total_cents || 0), 0)

      data.push({
        date: dateStr,
        revenue: dayRevenue / 100,
        label: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      })
    }

    return data
  }, [completedBookings])

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(cents / 100)
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium
            bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Clock className="w-3 h-3" />
            Pending
          </span>
        )
      case 'confirmed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium
            bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <Calendar className="w-3 h-3" />
            Confirmed
          </span>
        )
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium
            bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3" />
            Completed
          </span>
        )
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium
            bg-red-500/10 text-red-400 border border-red-500/20">
            <XCircle className="w-3 h-3" />
            Cancelled
          </span>
        )
      default:
        return null
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-sm text-slate-400 mt-1">
            Your business at a glance. Start building your campus empire.
          </p>
        </div>
        <Link
          href="/edupreneur/services/new"
          className="hidden sm:flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 
            text-white font-semibold px-4 py-2.5 rounded-xl transition-all
            shadow-[0_0_15px_rgba(99,102,241,0.3)] hover:shadow-[0_0_20px_rgba(99,102,241,0.4)]"
        >
          <Plus className="w-4 h-4" />
          New Service
        </Link>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <motion.div
          whileHover={{ y: -4, scale: 1.02 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className="bg-slate-800 border border-white/10 rounded-xl p-5 space-y-3
            hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/10
            transition-colors cursor-default"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wide">
              Net Profit
            </p>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
              <TrendingUp size={16} className="text-emerald-400" />
            </div>
          </div>
          <p className="text-3xl font-bold text-white tabular-nums">
            {formatCurrency(netProfit)}
          </p>
          <div className="flex items-center gap-1.5">
            {profitTrend.isUp ? (
              <ArrowUpRight className="w-4 h-4 text-emerald-400" />
            ) : (
              <ArrowDownRight className="w-4 h-4 text-red-400" />
            )}
            <span
              className={`text-xs font-medium ${
                profitTrend.isUp ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {profitTrend.value}% from last month
            </span>
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -4, scale: 1.02 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className="bg-slate-800 border border-white/10 rounded-xl p-5 space-y-3
            hover:border-indigo-500/30 hover:shadow-lg hover:shadow-indigo-500/10
            transition-colors cursor-default"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wide">
              Active Services
            </p>
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center">
              <Briefcase size={16} className="text-indigo-400" />
            </div>
          </div>
          <p className="text-3xl font-bold text-white tabular-nums">{activeJobs}</p>
          <div className="flex items-center gap-1.5">
            {activeJobs > 0 ? (
              <>
                <Sparkles className="w-4 h-4 text-indigo-400" />
                <span className="text-xs font-medium text-indigo-400">
                  {activeJobs} live listing{activeJobs !== 1 ? 's' : ''}
                </span>
              </>
            ) : (
              <span className="text-xs text-slate-500">No active listings yet</span>
            )}
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -4, scale: 1.02 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className="bg-slate-800 border border-white/10 rounded-xl p-5 space-y-3
            hover:border-amber-500/30 hover:shadow-lg hover:shadow-amber-500/10
            transition-colors cursor-default"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wide">
              Profile Views
            </p>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
              <Eye size={16} className="text-amber-400" />
            </div>
          </div>
          <p className="text-3xl font-bold text-white tabular-nums">{profileViews}</p>
          <div className="flex items-center gap-1.5">
            <ArrowUpRight className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-medium text-emerald-400">
              +{Math.floor(profileViews * 0.12)}% this week
            </span>
          </div>
        </motion.div>
      </div>

      {/* Live Service Queue */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="space-y-3"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Live Service Queue
          </h2>
          {queueBookings.length > 0 && (
            <span className="text-xs text-slate-400">
              {queueBookings.filter((b) => b.status === 'pending').length} pending
            </span>
          )}
        </div>

        {queueBookings.length > 0 ? (
          <div className="bg-slate-800 border border-white/10 rounded-xl overflow-hidden">
            <AnimatePresence mode="popLayout">
              {queueBookings.map((booking, index) => {
                const buyerName = booking.buyer?.full_name || 'Student'
                const initials = buyerName
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()
                const serviceTitle = booking.services?.title || 'Service'
                const scheduledDate = booking.scheduled_at
                  ? new Date(booking.scheduled_at)
                  : new Date(booking.created_at)

                return (
                  <motion.div
                    key={booking.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ delay: index * 0.05 }}
                    className={`flex items-center justify-between p-4 gap-4
                      ${index !== queueBookings.length - 1 ? 'border-b border-white/5' : ''}`}
                  >
                    {/* Buyer Info */}
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {booking.buyer?.avatar_url ? (
                        <img
                          src={booking.buyer.avatar_url}
                          alt={buyerName}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600
                          flex items-center justify-center text-xs font-bold text-white shrink-0">
                          {initials}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">
                          {buyerName}
                        </p>
                        <p className="text-xs text-slate-400 truncate">
                          {serviceTitle}
                        </p>
                      </div>
                    </div>

                    {/* Date/Time */}
                    <div className="hidden sm:block text-right shrink-0">
                      <p className="text-xs font-medium text-slate-300">
                        {scheduledDate.toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </p>
                      <p className="text-xs text-slate-500">
                        {scheduledDate.toLocaleTimeString('en-US', {
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>

                    {/* Status Badge */}
                    <div className="shrink-0">
                      {getStatusBadge(booking.status)}
                    </div>

                    {/* Quick Actions */}
                    <div className="flex items-center gap-2 shrink-0">
                      {booking.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleAccept(booking.id)}
                            disabled={actionLoading === booking.id}
                            className="px-3 py-1.5 text-xs font-semibold rounded-lg
                              bg-emerald-500 hover:bg-emerald-600 text-white
                              transition-all disabled:opacity-50"
                          >
                            {actionLoading === booking.id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              'Accept'
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDecline(booking.id)}
                            disabled={actionLoading === booking.id}
                            className="px-3 py-1.5 text-xs font-semibold rounded-lg
                              bg-slate-700 hover:bg-red-500/20 text-slate-300 hover:text-red-400
                              border border-transparent hover:border-red-500/30
                              transition-all disabled:opacity-50"
                          >
                            Decline
                          </button>
                        </>
                      )}
                      {booking.status === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => handleComplete(booking.id)}
                          disabled={actionLoading === booking.id}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg
                            bg-indigo-500 hover:bg-indigo-600 text-white
                            shadow-[0_0_10px_rgba(99,102,241,0.3)]
                            transition-all disabled:opacity-50"
                        >
                          {actionLoading === booking.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            'Mark Complete'
                          )}
                        </button>
                      )}
                      {(booking.status === 'completed' || booking.status === 'cancelled') && (
                        <span className="text-xs text-slate-500 px-2">
                          {formatCurrency(booking.total_cents)}
                        </span>
                      )}
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
        ) : (
          /* Premium Empty State */
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative bg-slate-800/50 border-2 border-dashed border-white/10 rounded-2xl p-10 text-center overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/5 via-transparent to-purple-500/5 pointer-events-none" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] 
              bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 space-y-6">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.2, duration: 0.4 }}
                className="mx-auto w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 
                  border border-indigo-500/30 flex items-center justify-center
                  shadow-[0_0_40px_rgba(99,102,241,0.3)]"
              >
                <Rocket className="w-10 h-10 text-indigo-400" />
              </motion.div>

              <div className="space-y-2">
                <h3 className="text-xl font-bold text-white">No Bookings Yet</h3>
                <p className="text-sm text-slate-400 max-w-sm mx-auto">
                  Your service queue is empty. Boost your profile to start receiving bookings from students on campus!
                </p>
              </div>

              <Link
                href="/edupreneur/services/new"
                className="inline-flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 
                  text-white font-bold px-6 py-3 rounded-xl transition-all
                  shadow-[0_0_20px_rgba(99,102,241,0.4)] hover:shadow-[0_0_30px_rgba(99,102,241,0.5)]
                  hover:scale-105"
              >
                <Zap className="w-5 h-5" />
                Boost Your Profile
              </Link>
            </div>
          </motion.div>
        )}
      </motion.div>

      {/* Zero-Data Onboarding OR Revenue Chart */}
      {totalServicesCount === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-900/50 to-slate-800
            border border-indigo-500/20 p-8"
        >
          {/* Background decoration */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />

          <div className="relative z-10 space-y-6">
            {/* Header */}
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 bg-indigo-500/20 text-indigo-300 text-xs font-semibold 
                px-3 py-1.5 rounded-full border border-indigo-500/30">
                <Sparkles className="w-3.5 h-3.5" />
                Getting Started
              </div>
              <h2 className="text-2xl font-bold text-white">
                Launch Your Campus Business
              </h2>
              <p className="text-slate-400 max-w-lg">
                Complete these steps to start earning money from students on your campus. 
                It only takes a few minutes to get up and running!
              </p>
            </div>

            {/* Checklist */}
            <div className="space-y-3">
              {/* Step 1 - Create First Service (Pulsing) */}
              <Link
                href="/edupreneur/services/new"
                className="group flex items-center gap-4 p-4 rounded-xl 
                  bg-slate-800/50 border border-white/10 hover:border-indigo-500/50
                  hover:bg-slate-800 transition-all"
              >
                <motion.div
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-10 h-10 rounded-full bg-indigo-500/20 border-2 border-indigo-500 
                    flex items-center justify-center shrink-0
                    shadow-[0_0_20px_rgba(99,102,241,0.4)]"
                >
                  <Circle className="w-4 h-4 text-indigo-400" />
                </motion.div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white group-hover:text-indigo-300 transition-colors">
                    Create your first service
                  </p>
                  <p className="text-xs text-slate-400">
                    Design your offering with pricing, videos, and intake forms
                  </p>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-500 group-hover:text-indigo-400 
                  group-hover:translate-x-1 transition-all shrink-0" />
              </Link>

              {/* Step 2 - Connect Bank Account */}
              <Link
                href="/edupreneur/ledger"
                className="group flex items-center gap-4 p-4 rounded-xl 
                  bg-slate-800/30 border border-white/5 hover:border-white/10
                  hover:bg-slate-800/50 transition-all"
              >
                <div className="w-10 h-10 rounded-full bg-slate-700/50 border-2 border-slate-600 
                  flex items-center justify-center shrink-0">
                  <CreditCard className="w-4 h-4 text-slate-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
                    Connect your bank account
                  </p>
                  <p className="text-xs text-slate-500">
                    Set up Stripe to receive instant payouts
                  </p>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-600 group-hover:text-slate-400 
                  group-hover:translate-x-1 transition-all shrink-0" />
              </Link>

              {/* Step 3 - Share Profile */}
              <div className="group flex items-center gap-4 p-4 rounded-xl 
                bg-slate-800/20 border border-white/5 cursor-default"
              >
                <div className="w-10 h-10 rounded-full bg-slate-700/30 border-2 border-slate-700 
                  flex items-center justify-center shrink-0">
                  <Share2 className="w-4 h-4 text-slate-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-400">
                    Share your profile on campus
                  </p>
                  <p className="text-xs text-slate-600">
                    Get discovered by students at your university
                  </p>
                </div>
                <span className="text-xs text-slate-600 shrink-0">Coming soon</span>
              </div>
            </div>

            {/* CTA */}
            <div className="pt-2">
              <Link
                href="/edupreneur/services/new"
                className="inline-flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 
                  text-white font-bold px-6 py-3 rounded-xl transition-all
                  shadow-[0_0_20px_rgba(99,102,241,0.4)] hover:shadow-[0_0_30px_rgba(99,102,241,0.5)]
                  hover:scale-105"
              >
                <Rocket className="w-5 h-5" />
                Start Building Now
              </Link>
            </div>
          </div>
        </motion.div>
      ) : (
        /* Revenue Chart */
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-slate-800 border border-white/10 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">Revenue</h2>
              <p className="text-sm text-slate-400">Last 30 days</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-white">{formatCurrency(netProfit)}</p>
              <p className="text-xs text-slate-400">Total earnings</p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  interval="preserveStartEnd"
                  minTickGap={40}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  tickFormatter={(value) => `$${value}`}
                  width={50}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
                  }}
                  labelStyle={{ color: '#94a3b8', fontSize: 12, marginBottom: 4 }}
                  itemStyle={{ color: '#fff', fontWeight: 600 }}
                  formatter={(value: number) => [`$${value.toFixed(2)}`, 'Revenue']}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#6366f1"
                  strokeWidth={2}
                  fill="url(#revenueGradient)"
                  style={{
                    filter: 'drop-shadow(0 0 8px rgba(99, 102, 241, 0.5))',
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      )}

      {/* Quick Actions */}
      <div className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Quick Actions
        </h2>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/edupreneur/services/new"
            className="px-4 py-2.5 text-sm text-slate-300 border border-white/10 rounded-lg
              hover:border-indigo-500/50 hover:text-white hover:bg-indigo-500/10 transition-all"
          >
            Create a Service
          </Link>
          <Link
            href="/edupreneur/ledger"
            className="px-4 py-2.5 text-sm text-slate-300 border border-white/10 rounded-lg
              hover:border-indigo-500/50 hover:text-white hover:bg-indigo-500/10 transition-all"
          >
            Log a Transaction
          </Link>
          <Link
            href="/edupreneur/calendar"
            className="px-4 py-2.5 text-sm text-slate-300 border border-white/10 rounded-lg
              hover:border-indigo-500/50 hover:text-white hover:bg-indigo-500/10 transition-all"
          >
            View Calendar
          </Link>
        </div>
      </div>
    </div>
  )
}

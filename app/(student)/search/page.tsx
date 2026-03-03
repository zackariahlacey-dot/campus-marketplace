'use client'

import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Star, Sparkles, ShieldCheck, Play, Bell, TrendingUp, X, Briefcase, GraduationCap, Rocket } from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import CategoryBar, { categories } from '@/components/CategoryBar'
import { ServiceSkeletonGrid } from '@/components/ServiceSkeleton'
import { useLocationFilter } from '@/contexts/LocationContext'

type ServiceWithProfile = {
  id: string
  title: string
  description: string | null
  price_cents: number
  category: string | null
  created_at: string
  hero_image_url?: string | null
  hero_video_url?: string | null
  avg_rating?: number | null
  review_count?: number
  profiles: {
    full_name: string | null
    university: string | null
    is_business: boolean
  } | null
}

type FeaturedService = {
  id: string
  title: string
  seller: string
  university: string
  price: number
  hasVideo: boolean
  thumbnail: string
  category: string
}

const featuredServices: FeaturedService[] = [
  {
    id: 'featured-1',
    title: 'Pro Car Detailing',
    seller: 'Marcus Johnson',
    university: 'UVM',
    price: 75,
    hasVideo: true,
    thumbnail: '🚗',
    category: 'Auto Care',
  },
  {
    id: 'featured-2',
    title: 'Organic Hair Braiding',
    seller: 'Amara Williams',
    university: 'MIT',
    price: 85,
    hasVideo: true,
    thumbnail: '✨',
    category: 'Hair & Beauty',
  },
  {
    id: 'featured-3',
    title: 'CS50 Tutoring',
    seller: 'David Chen',
    university: 'Harvard',
    price: 40,
    hasVideo: false,
    thumbnail: '💻',
    category: 'Tutoring',
  },
]

const trendingSearches = [
  { term: 'Barber', emoji: '💈', count: '120+ searches' },
  { term: 'iPhone Repair', emoji: '📱', count: '85+ searches' },
  { term: 'Math Tutor', emoji: '📐', count: '200+ searches' },
  { term: 'Car Detailing', emoji: '🚗', count: '95+ searches' },
  { term: 'Photography', emoji: '📸', count: '75+ searches' },
  { term: 'Resume Help', emoji: '📄', count: '60+ searches' },
]

const categoryMap: Record<string, string[]> = {
  tech: ['Tech Support', 'tech', 'technology', 'computer', 'iphone', 'repair'],
  beauty: ['Hair & Beauty', 'beauty', 'hair', 'barber', 'braiding'],
  auto: ['Auto Care', 'auto', 'car', 'detailing', 'vehicle'],
  tutoring: ['Tutoring', 'tutoring', 'tutor', 'lessons', 'teaching', 'math'],
  cleaning: ['Dorm Cleaning', 'cleaning', 'clean', 'dorm'],
  photo: ['Photography', 'photo', 'photography', 'camera'],
  design: ['Design', 'design', 'graphic', 'ui', 'ux', 'resume'],
  music: ['Music Lessons', 'music', 'guitar', 'piano', 'lessons'],
}

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      clearTimeout(timer)
    }
  }, [value, delay])

  return debouncedValue
}

export default function SearchPage() {
  const [services, setServices] = useState<ServiceWithProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [activeCategory, setActiveCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [notifyEmail, setNotifyEmail] = useState('')
  const [notifySubmitted, setNotifySubmitted] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const suggestionsRef = useRef<HTMLDivElement>(null)

  const { isLocal, isNational, userUniversity, filterByProfileUniversity } = useLocationFilter()
  const debouncedSearch = useDebounce(searchQuery, 300)

  useEffect(() => {
    async function fetchServices() {
      setLoading(true)
      const supabase = createClient()
      
      // Build base query
      let query = supabase
        .from('services')
        .select(`
          id,
          title,
          description,
          price_cents,
          category,
          created_at,
          hero_image_url,
          hero_video_url,
          profiles:seller_id (
            full_name,
            university,
            is_business
          )
        `)
        .eq('is_active', true)

      // In Local mode, we'll filter client-side after fetch since Supabase 
      // doesn't support filtering on joined table columns directly
      const { data: servicesData, error } = await query
        .order('created_at', { ascending: false })
        .limit(50)

      if (error || !servicesData) {
        setLoading(false)
        return
      }

      // Filter by university in Local mode
      let filteredData = servicesData
      if (isLocal) {
        filteredData = servicesData.filter((service) => {
          const profile = service.profiles as { university?: string | null } | null
          return profile?.university?.toLowerCase() === userUniversity.toLowerCase()
        })
      }

      // Fetch review stats for all services
      const serviceIds = filteredData.map((s) => s.id)
      const { data: reviewsData } = await supabase
        .from('reviews')
        .select('service_id, rating')
        .in('service_id', serviceIds.length > 0 ? serviceIds : ['none'])

      // Calculate average ratings per service
      const reviewStats: Record<string, { avg: number; count: number }> = {}
      if (reviewsData) {
        for (const review of reviewsData) {
          if (!reviewStats[review.service_id]) {
            reviewStats[review.service_id] = { avg: 0, count: 0 }
          }
          reviewStats[review.service_id].count++
          reviewStats[review.service_id].avg += review.rating
        }
        for (const serviceId of Object.keys(reviewStats)) {
          reviewStats[serviceId].avg = reviewStats[serviceId].avg / reviewStats[serviceId].count
        }
      }

      // Merge services with review stats
      let servicesWithRatings = filteredData.map((service) => ({
        ...service,
        avg_rating: reviewStats[service.id]?.avg || null,
        review_count: reviewStats[service.id]?.count || 0,
      }))

      // In National mode, prioritize by top-rated
      if (isNational) {
        servicesWithRatings = servicesWithRatings.sort((a, b) => {
          // First sort by rating (descending), then by review count
          const ratingA = a.avg_rating || 0
          const ratingB = b.avg_rating || 0
          if (ratingB !== ratingA) return ratingB - ratingA
          return (b.review_count || 0) - (a.review_count || 0)
        })
      }

      setServices(servicesWithRatings as ServiceWithProfile[])
      setLoading(false)
    }

    fetchServices()

    // Set up realtime subscription for review updates
    const supabase = createClient()
    const channel = supabase
      .channel('review-updates')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'reviews',
        },
        (payload) => {
          const newReview = payload.new as { service_id: string; rating: number }
          
          setServices((prev) =>
            prev.map((service) => {
              if (service.id === newReview.service_id) {
                const currentCount = service.review_count || 0
                const currentAvg = service.avg_rating || 0
                const newCount = currentCount + 1
                const newAvg = ((currentAvg * currentCount) + newReview.rating) / newCount
                
                return {
                  ...service,
                  avg_rating: newAvg,
                  review_count: newCount,
                }
              }
              return service
            })
          )
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [isLocal, isNational, userUniversity])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target as Node) &&
        searchInputRef.current &&
        !searchInputRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const filteredServices = useMemo(() => {
    let result = services

    // Category filtering
    if (activeCategory !== 'all') {
      const keywords = categoryMap[activeCategory] || []
      result = result.filter((service) => {
        const serviceCategory = service.category?.toLowerCase() || ''
        const serviceTitle = service.title.toLowerCase()
        const serviceDescription = service.description?.toLowerCase() || ''
        
        return keywords.some(
          (keyword) =>
            serviceCategory.includes(keyword.toLowerCase()) ||
            serviceTitle.includes(keyword.toLowerCase()) ||
            serviceDescription.includes(keyword.toLowerCase())
        )
      })
    }

    if (debouncedSearch.trim()) {
      const query = debouncedSearch.toLowerCase()
      result = result.filter(
        (service) =>
          service.title.toLowerCase().includes(query) ||
          service.description?.toLowerCase().includes(query) ||
          service.category?.toLowerCase().includes(query)
      )
    }

    return result
  }, [services, activeCategory, debouncedSearch])

  const filteredSuggestions = useMemo(() => {
    if (!searchQuery.trim()) return trendingSearches
    const query = searchQuery.toLowerCase()
    return trendingSearches.filter((s) =>
      s.term.toLowerCase().includes(query)
    )
  }, [searchQuery])

  const handleSuggestionClick = useCallback((term: string) => {
    setSearchQuery(term)
    setShowSuggestions(false)
    searchInputRef.current?.blur()
  }, [])

  const handleNotifySubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (notifyEmail) {
      setNotifySubmitted(true)
      setTimeout(() => setNotifySubmitted(false), 3000)
    }
  }

  const hasServices = filteredServices.length > 0
  const isSearching = debouncedSearch.trim().length > 0 || activeCategory !== 'all'

  return (
    <div className="space-y-10">
      {/* Hero Search Bar */}
      <section className="space-y-3">
        <h1 className="text-2xl sm:text-3xl font-bold text-white text-center tracking-tight">
          Explore Campus Services
        </h1>
        <p className="text-sm text-slate-400 text-center">
          Find trusted help from verified students at your university.
        </p>

        <div className="relative mt-4">
          <Search
            className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none z-10"
          />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setShowSuggestions(true)}
            placeholder="What do you need help with on campus?"
            className="w-full pl-12 pr-10 py-4 rounded-xl
              bg-white/5 border border-white/10 text-white placeholder:text-slate-400
              focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent
              backdrop-blur-sm transition-all text-base"
          />
          
          {/* Clear button */}
          <AnimatePresence>
            {searchQuery && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full
                  bg-slate-700 hover:bg-slate-600 flex items-center justify-center transition-colors"
              >
                <X className="w-3.5 h-3.5 text-slate-300" />
              </motion.button>
            )}
          </AnimatePresence>

          {/* Trending Suggestions Dropdown */}
          <AnimatePresence>
            {showSuggestions && (
              <motion.div
                ref={suggestionsRef}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.15 }}
                className="absolute top-full left-0 right-0 mt-2 bg-slate-800 border border-white/10
                  rounded-xl shadow-2xl overflow-hidden z-50"
              >
                <div className="p-3 border-b border-white/5">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>Trending on Campus</span>
                  </div>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {filteredSuggestions.length > 0 ? (
                    filteredSuggestions.map((suggestion, index) => (
                      <motion.button
                        key={suggestion.term}
                        type="button"
                        onClick={() => handleSuggestionClick(suggestion.term)}
                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 transition-colors text-left"
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.03 }}
                      >
                        <span className="text-lg">{suggestion.emoji}</span>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-white">{suggestion.term}</p>
                          <p className="text-xs text-slate-500">{suggestion.count}</p>
                        </div>
                        <Search className="w-4 h-4 text-slate-600" />
                      </motion.button>
                    ))
                  ) : (
                    <div className="px-4 py-6 text-center">
                      <p className="text-sm text-slate-400">No matching suggestions</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* Quick Categories */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-white">Browse Categories</h2>
        <CategoryBar
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
        />
      </section>

      {/* Services Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">
            {activeCategory === 'all'
              ? 'Top Rated on Campus'
              : categories.find((c) => c.id === activeCategory)?.label || 'Services'}
          </h2>
          {!loading && hasServices && (
            <span className="text-sm text-slate-400">
              {filteredServices.length} service{filteredServices.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>

        {loading ? (
          <ServiceSkeletonGrid count={6} />
        ) : hasServices ? (
          <motion.div
            className="grid grid-cols-2 lg:grid-cols-3 gap-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            {filteredServices.map((service, index) => {
              const profile = service.profiles
              const sellerName = profile?.full_name || 'Campus Seller'
              const initials = sellerName
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()

              const hasVideo = !!service.hero_video_url

              return (
                <motion.div
                  key={service.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Link
                    href={`/services/${service.id}`}
                    className="block bg-slate-800 border border-white/5 rounded-xl overflow-hidden
                      hover:border-indigo-500/50 hover:ring-2 hover:ring-indigo-500/50
                      hover:shadow-lg hover:shadow-indigo-500/10
                      transition-all duration-200 group"
                  >
                    {/* Thumbnail */}
                    <div className="relative aspect-[4/3] bg-slate-900 flex items-center justify-center">
                      {service.hero_image_url ? (
                        <img
                          src={service.hero_image_url}
                          alt={service.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-2xl font-bold text-slate-600 group-hover:text-indigo-400 transition-colors">
                          {initials}
                        </span>
                      )}

                      {hasVideo && (
                        <div className="absolute top-2 right-2 flex items-center gap-1
                          bg-black/60 backdrop-blur-sm px-2 py-1 rounded-md">
                          <Play className="w-3 h-3 text-white" fill="currentColor" />
                          <span className="text-[10px] font-medium text-white">Video</span>
                        </div>
                      )}

                      {service.category && (
                        <span className="absolute top-2 left-2 bg-slate-800/80 text-slate-300 text-[10px] font-medium
                          px-2 py-1 rounded-md backdrop-blur-sm">
                          {service.category}
                        </span>
                      )}
                    </div>

                    {/* Card Content */}
                    <div className="p-3 space-y-2">
                      <h3 className="text-sm font-semibold text-white leading-snug line-clamp-2">
                        {service.title}
                      </h3>

                      {/* Seller info row */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-xs text-slate-400 truncate max-w-[80px]">
                          {sellerName}
                        </p>
                        
                        {/* Rating */}
                        <div className="flex items-center gap-0.5 shrink-0">
                          <Star className="w-3 h-3 text-amber-400" fill="currentColor" />
                          <span className="text-[10px] font-medium text-white">
                            {service.avg_rating 
                              ? service.avg_rating.toFixed(1) 
                              : 'New'}
                          </span>
                          {service.review_count && service.review_count > 0 && (
                            <span className="text-[10px] text-slate-500">
                              ({service.review_count})
                            </span>
                          )}
                        </div>
                      </div>

                      {/* University + Badges row */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {/* University - Prominent in National mode */}
                        {profile?.university && (
                          isNational ? (
                            <div className="flex items-center gap-1 px-2 py-0.5 
                              bg-amber-500/20 border border-amber-500/30 rounded-full shrink-0">
                              <GraduationCap className="w-3 h-3 text-amber-400" />
                              <span className="text-[10px] font-semibold text-amber-300">
                                {profile.university}
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 shrink-0">
                              <GraduationCap className="w-3 h-3 text-slate-500" />
                              <span className="text-[10px] text-slate-400">
                                {profile.university}
                              </span>
                            </div>
                          )
                        )}

                        {/* Verified Student badge */}
                        <div className="flex items-center gap-0.5 shrink-0">
                          <ShieldCheck className="w-3 h-3 text-indigo-400" />
                          <span className="text-[10px] font-medium text-indigo-400">Verified</span>
                        </div>

                        {/* Verified Business badge */}
                        {profile?.is_business && (
                          <div className="flex items-center gap-1 px-1.5 py-0.5 
                            bg-indigo-500/20 border border-indigo-500/30 rounded-full
                            shadow-[0_0_8px_rgba(99,102,241,0.3)]">
                            <Briefcase className="w-2.5 h-2.5 text-indigo-400" />
                            <span className="text-[9px] font-semibold text-indigo-300">PRO</span>
                          </div>
                        )}
                      </div>

                      {/* Price row */}
                      <div className="flex items-center justify-end pt-1">
                        <span className="text-lg font-bold text-emerald-400">
                          ${(service.price_cents / 100).toFixed(0)}
                        </span>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              )
            })}
          </motion.div>
        ) : services.length === 0 ? (
          /* Campus-specific CTA when no services exist */
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="py-12"
          >
            <div className="max-w-lg mx-auto text-center space-y-8">
              <motion.div 
                className="w-28 h-28 mx-auto rounded-3xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 
                  border border-indigo-500/30 flex items-center justify-center
                  shadow-[0_0_50px_rgba(99,102,241,0.3)]"
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', damping: 15 }}
              >
                <Rocket className="w-14 h-14 text-indigo-400" />
              </motion.div>

              <div className="space-y-3">
                <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
                  Be the First Edupreneur at {userUniversity}!
                </h2>
                <p className="text-slate-400 text-lg leading-relaxed">
                  Your campus is waiting for its first service. Start earning while helping 
                  your fellow students — be the trailblazer!
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link
                  href="/edupreneur/services/new"
                  className="inline-flex items-center justify-center gap-2 bg-indigo-500 hover:bg-indigo-600
                    text-white font-bold px-8 py-4 rounded-xl
                    shadow-[0_0_25px_rgba(99,102,241,0.5)]
                    hover:shadow-[0_0_35px_rgba(99,102,241,0.6)]
                    hover:scale-105 active:scale-100 transition-all duration-150"
                >
                  <Sparkles className="w-5 h-5" />
                  Create Your First Service
                </Link>
                {isLocal && (
                  <button
                    type="button"
                    onClick={() => {}}
                    className="px-6 py-4 rounded-xl border border-white/10 text-slate-400 
                      hover:text-white hover:border-white/20 transition-all"
                  >
                    Browse National →
                  </button>
                )}
              </div>

              <div className="pt-4 flex items-center justify-center gap-6 text-sm text-slate-500">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-indigo-400" />
                  <span>Verified students only</span>
                </div>
                <div className="w-1 h-1 rounded-full bg-slate-600" />
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-indigo-400" />
                  <span>Exclusive to {userUniversity}</span>
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          /* No results - Premium empty state */
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="py-16"
          >
            <div className="max-w-md mx-auto text-center space-y-6">
              {/* Illustration */}
              <div className="relative">
                <div className="w-32 h-32 mx-auto rounded-full bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center">
                  <div className="relative">
                    <Search className="w-12 h-12 text-slate-600" />
                    <motion.div
                      className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-indigo-500 flex items-center justify-center"
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      <span className="text-white text-xs">?</span>
                    </motion.div>
                  </div>
                </div>
                
                {/* Decorative rings */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-40 h-40 rounded-full border border-slate-800 animate-pulse" />
                </div>
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-48 h-48 rounded-full border border-slate-800/50" />
                </div>
              </div>

              {/* Text */}
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-white">
                  No results for &ldquo;{debouncedSearch || 'this filter'}&rdquo;
                </h3>
                <p className="text-sm text-slate-400">
                  We couldn&apos;t find any services matching your search. But don&apos;t worry — we can notify you when someone starts offering this!
                </p>
              </div>

              {/* Notify Form */}
              <AnimatePresence mode="wait">
                {!notifySubmitted ? (
                  <motion.form
                    key="form"
                    onSubmit={handleNotifySubmit}
                    className="space-y-3"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <div className="flex gap-2">
                      <input
                        type="email"
                        value={notifyEmail}
                        onChange={(e) => setNotifyEmail(e.target.value)}
                        placeholder="Enter your email"
                        className="flex-1 px-4 py-3 rounded-lg bg-slate-800 border border-white/10 text-white
                          placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500
                          focus:border-transparent text-sm"
                      />
                      <button
                        type="submit"
                        className="flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white
                          font-semibold px-5 py-3 rounded-lg transition-colors
                          shadow-[0_0_15px_rgba(99,102,241,0.3)]"
                      >
                        <Bell className="w-4 h-4" />
                        <span className="hidden sm:inline">Notify Me</span>
                      </button>
                    </div>
                    <p className="text-xs text-slate-500">
                      We&apos;ll email you when &ldquo;{debouncedSearch || 'this service'}&rdquo; becomes available
                    </p>
                  </motion.form>
                ) : (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4"
                  >
                    <div className="flex items-center justify-center gap-2 text-emerald-400">
                      <Bell className="w-5 h-5" />
                      <span className="font-medium">You&apos;re on the list!</span>
                    </div>
                    <p className="text-sm text-slate-400 mt-1">
                      We&apos;ll notify you at {notifyEmail}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Clear filters */}
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('all')
                  setSearchQuery('')
                }}
                className="text-sm text-indigo-400 hover:text-indigo-300 font-medium"
              >
                Clear all filters
              </button>
            </div>
          </motion.div>
        )}
      </section>

      {/* View All CTA */}
      {!loading && services.length > 0 && !isSearching && (
        <div className="flex justify-center pt-2 pb-8">
          <Link
            href="/services"
            className="px-6 py-2.5 text-sm font-medium text-slate-400 border border-white/10 rounded-lg
              hover:border-indigo-500/50 hover:text-white transition-colors"
          >
            View all services
          </Link>
        </div>
      )}
    </div>
  )
}

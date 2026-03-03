'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Heart,
  MessageCircle,
  Share2,
  Play,
  Pause,
  Volume2,
  VolumeX,
  ShieldCheck,
  GraduationCap,
  Loader2,
  Sparkles,
  Rocket,
} from 'lucide-react'
import { useLocationFilter } from '@/contexts/LocationContext'
import { createClient } from '@/utils/supabase/client'

type FeedPost = {
  id: string
  creator: {
    name: string
    university: string
    avatar: string
  }
  service: {
    title: string
    caption: string
    price: number
    id: string
  }
  media: {
    videoUrl: string | null
    posterUrl: string | null
  }
  stats: {
    likes: number
    comments: number
    rating: number | null
  }
}

function VideoPlayer({
  src,
  poster,
  isVisible,
}: {
  src: string
  poster?: string | null
  isVisible: boolean
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(true)
  const [isLoading, setIsLoading] = useState(true)
  const [showPlayButton, setShowPlayButton] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    if (isVisible) {
      video.play().then(() => {
        setIsPlaying(true)
      }).catch(() => {
        setShowPlayButton(true)
      })
    } else {
      video.pause()
      setIsPlaying(false)
    }
  }, [isVisible])

  const togglePlay = useCallback(() => {
    const video = videoRef.current
    if (!video) return

    if (video.paused) {
      video.play()
      setIsPlaying(true)
      setShowPlayButton(false)
    } else {
      video.pause()
      setIsPlaying(false)
    }
  }, [])

  const toggleMute = useCallback(() => {
    const video = videoRef.current
    if (!video) return

    video.muted = !video.muted
    setIsMuted(video.muted)
  }, [])

  const handleLoadedData = () => {
    setIsLoading(false)
  }

  return (
    <div className="absolute inset-0 bg-black">
      {/* Shimmer loading state */}
      <AnimatePresence>
        {isLoading && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 bg-slate-900 z-10"
          >
            <div className="absolute inset-0 overflow-hidden">
              <motion.div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent"
                animate={{
                  x: ['-100%', '100%'],
                }}
                transition={{
                  duration: 1.5,
                  repeat: Infinity,
                  ease: 'linear',
                }}
              />
            </div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-16 h-16 rounded-full border-2 border-indigo-500/30 border-t-indigo-500 animate-spin" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <video
        ref={videoRef}
        src={src}
        poster={poster || undefined}
        className="w-full h-full object-cover"
        loop
        muted={isMuted}
        playsInline
        preload="auto"
        onClick={togglePlay}
        onLoadedData={handleLoadedData}
        onCanPlay={handleLoadedData}
      />

      {/* Tap to play overlay */}
      <AnimatePresence>
        {showPlayButton && !isPlaying && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            type="button"
            onClick={togglePlay}
            className="absolute inset-0 flex items-center justify-center bg-black/30 z-10"
          >
            <motion.div
              className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
            >
              <Play className="w-10 h-10 text-white ml-1" fill="currentColor" />
            </motion.div>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Video Controls (top right) */}
      <div className="absolute top-4 right-4 flex items-center gap-2 z-20">
        <motion.button
          type="button"
          onClick={togglePlay}
          className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center
            hover:bg-black/60 transition-colors"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          {isPlaying ? (
            <Pause className="w-5 h-5 text-white" />
          ) : (
            <Play className="w-5 h-5 text-white" fill="currentColor" />
          )}
        </motion.button>
        <motion.button
          type="button"
          onClick={toggleMute}
          className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center
            hover:bg-black/60 transition-colors"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          {isMuted ? (
            <VolumeX className="w-5 h-5 text-white" />
          ) : (
            <Volume2 className="w-5 h-5 text-white" />
          )}
        </motion.button>
      </div>

      {/* Gradient overlays */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 pointer-events-none" />
    </div>
  )
}

function PlaceholderMedia({ initials }: { initials: string }) {
  return (
    <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950">
      <div className="w-full h-full flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="text-center space-y-4"
        >
          <div className="w-32 h-32 mx-auto rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-4xl font-bold text-white shadow-[0_0_60px_rgba(99,102,241,0.4)]">
            {initials}
          </div>
          <div className="space-y-1">
            <p className="text-white font-medium">Service Preview</p>
            <p className="text-slate-500 text-sm">Tap to view details</p>
          </div>
        </motion.div>
      </div>
      {/* Gradient overlays */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 pointer-events-none" />
    </div>
  )
}

function ShimmerButton({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="relative overflow-hidden group">
      <motion.div
        className="bg-indigo-500 hover:bg-indigo-600 text-white font-semibold
          px-6 py-2.5 rounded-xl relative overflow-hidden
          shadow-[0_0_15px_rgba(99,102,241,0.4)]
          group-hover:shadow-[0_0_25px_rgba(99,102,241,0.6)]
          transition-shadow duration-150"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 1 }}
      >
        {/* Shimmer effect */}
        <motion.div
          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent -skew-x-12"
          animate={{
            x: ['-150%', '150%'],
          }}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: 'easeInOut',
            repeatDelay: 1,
          }}
        />
        <span className="relative z-10">{children}</span>
      </motion.div>
    </Link>
  )
}

function HeartButton({
  liked,
  likeCount,
  onToggle,
}: {
  liked: boolean
  likeCount: number
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex flex-col items-center gap-1 group"
    >
      <motion.div
        className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
          liked
            ? 'bg-rose-500 text-white'
            : 'bg-white/10 backdrop-blur-sm text-white hover:bg-white/20'
        }`}
        whileTap={{ scale: 1.4 }}
        animate={liked ? { scale: [1, 1.4, 1] } : { scale: 1 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
      >
        <motion.div
          animate={liked ? { scale: [1, 1.2, 1] } : { scale: 1 }}
          transition={{ duration: 0.3 }}
        >
          <Heart
            className={`w-6 h-6 ${liked ? 'fill-current' : ''}`}
          />
        </motion.div>
      </motion.div>
      <motion.span
        className="text-xs text-white font-medium"
        key={likeCount}
        initial={{ scale: 1.2, color: liked ? '#f43f5e' : '#ffffff' }}
        animate={{ scale: 1, color: '#ffffff' }}
        transition={{ duration: 0.2 }}
      >
        {likeCount}
      </motion.span>
    </button>
  )
}

function FeedItem({ post, index, isNational = false }: { post: FeedPost; index: number; isNational?: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(false)
  const [liked, setLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(post.stats.likes)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setIsVisible(entry.isIntersecting && entry.intersectionRatio > 0.5)
        })
      },
      {
        threshold: [0, 0.5, 1],
        rootMargin: '-10% 0px -10% 0px',
      }
    )

    observer.observe(container)

    return () => {
      observer.disconnect()
    }
  }, [])

  const handleLike = () => {
    if (liked) {
      setLiked(false)
      setLikeCount((c) => c - 1)
    } else {
      setLiked(true)
      setLikeCount((c) => c + 1)
    }
  }

  const initials = post.creator.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <motion.div
      ref={containerRef}
      className="relative h-screen w-full snap-start snap-always flex-shrink-0"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
    >
      {/* Video/Image Background */}
      {post.media.videoUrl ? (
        <VideoPlayer
          src={post.media.videoUrl}
          poster={post.media.posterUrl}
          isVisible={isVisible}
        />
      ) : (
        <PlaceholderMedia initials={initials} />
      )}

      {/* Interaction Column (right side) */}
      <div className="absolute right-4 bottom-32 flex flex-col items-center gap-5 z-20">
        {/* Creator Avatar */}
        <motion.div
          className="relative"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
        >
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-sm font-bold text-white ring-2 ring-white">
            {initials}
          </div>
          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-indigo-500 flex items-center justify-center">
            <span className="text-white text-xs">+</span>
          </div>
        </motion.div>

        {/* Heart with pop animation */}
        <HeartButton
          liked={liked}
          likeCount={likeCount}
          onToggle={handleLike}
        />

        {/* Comment */}
        <motion.button
          type="button"
          className="flex flex-col items-center gap-1 group"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center hover:bg-white/20 transition-colors">
            <MessageCircle className="w-6 h-6 text-white" />
          </div>
          <span className="text-xs text-white font-medium">{post.stats.comments}</span>
        </motion.button>

        {/* Share */}
        <motion.button
          type="button"
          className="flex flex-col items-center gap-1 group"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center hover:bg-white/20 transition-colors">
            <Share2 className="w-6 h-6 text-white" />
          </div>
          <span className="text-xs text-white font-medium">Share</span>
        </motion.button>

        {/* Book Now */}
        <motion.div
          whileHover={{ scale: 1.15 }}
          whileTap={{ scale: 1 }}
        >
          <Link
            href={`/services/${post.service.id}`}
            className="w-12 h-12 rounded-full bg-indigo-500 flex items-center justify-center
              shadow-[0_0_20px_rgba(99,102,241,0.6)] hover:shadow-[0_0_30px_rgba(99,102,241,0.8)]
              transition-shadow duration-200"
          >
            <span className="text-white text-lg font-bold">$</span>
          </Link>
        </motion.div>
      </div>

      {/* Glassmorphism Info Card (bottom) */}
      <motion.div
        className="absolute bottom-0 left-0 right-16 p-4 z-10"
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <Link 
          href={`/services/${post.service.id}`}
          className="block bg-white/10 backdrop-blur-xl border border-white/10 rounded-2xl p-4 space-y-3
            hover:border-indigo-500/50 hover:ring-2 hover:ring-indigo-500/50
            hover:bg-white/15 transition-all duration-200 group"
        >
          {/* Creator Info */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-white">{post.creator.name}</span>
            <ShieldCheck className="w-4 h-4 text-indigo-400" />
            {isNational ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full
                bg-amber-500/20 border border-amber-500/30 text-amber-400 text-xs font-medium">
                <GraduationCap className="w-3 h-3" />
                {post.creator.university}
              </span>
            ) : (
              <span className="text-xs text-slate-400">🎓 {post.creator.university}</span>
            )}
          </div>

          {/* Service Title */}
          <h2 className="text-xl font-bold text-white leading-tight group-hover:text-indigo-300 transition-colors">
            {post.service.title}
          </h2>

          {/* Caption */}
          <p className="text-sm text-slate-300 line-clamp-2">
            {post.service.caption}
          </p>

          {/* Price + Book Button */}
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold text-emerald-400">
                ${post.service.price}
              </span>
              <span className="text-xs text-slate-400">/session</span>
            </div>

            <span className="bg-indigo-500 hover:bg-indigo-600 text-white font-semibold
              px-6 py-2.5 rounded-xl relative overflow-hidden
              shadow-[0_0_15px_rgba(99,102,241,0.4)]
              group-hover:shadow-[0_0_25px_rgba(99,102,241,0.6)]
              transition-shadow duration-150">
              Book Now
            </span>
          </div>
        </Link>
      </motion.div>
    </motion.div>
  )
}

export default function CampusFeedPage() {
  const { isLocal, userUniversity, isNational } = useLocationFilter()
  const [posts, setPosts] = useState<FeedPost[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchPosts() {
      setLoading(true)
      const supabase = createClient()

      // Build query based on location mode
      let query = supabase
        .from('services')
        .select(`
          id,
          title,
          description,
          price_cents,
          hero_video_url,
          hero_image_url,
          profiles:seller_id (
            full_name,
            university
          )
        `)
        .eq('is_active', true)

      // In Local mode, filter by university
      if (isLocal) {
        query = query.eq('profiles.university', userUniversity)
      }

      const { data: servicesData, error } = await query.limit(20)

      if (error || !servicesData) {
        setLoading(false)
        return
      }

      // Fetch review stats for ratings
      const serviceIds = servicesData.map((s) => s.id)
      const { data: reviewsData } = await supabase
        .from('reviews')
        .select('service_id, rating')
        .in('service_id', serviceIds)

      // Calculate average ratings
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

      // Transform to FeedPost format
      let transformedPosts: FeedPost[] = servicesData
        .filter((s) => s.profiles) // Only include services with valid profiles
        .map((service) => {
          const profile = service.profiles as { full_name: string | null; university: string | null }
          const name = profile?.full_name || 'Edupreneur'
          const initials = name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
          
          return {
            id: service.id,
            creator: {
              name,
              university: profile?.university || 'Campus',
              avatar: initials,
            },
            service: {
              title: service.title,
              caption: service.description || 'Book this service to learn more!',
              price: service.price_cents / 100,
              id: service.id,
            },
            media: {
              videoUrl: service.hero_video_url,
              posterUrl: service.hero_image_url,
            },
            stats: {
              likes: Math.floor(Math.random() * 200) + 20,
              comments: Math.floor(Math.random() * 50) + 5,
              rating: reviewStats[service.id]?.avg || null,
            },
          }
        })

      // In National mode, prioritize by rating
      if (isNational) {
        transformedPosts = transformedPosts.sort((a, b) => {
          const ratingA = a.stats.rating || 0
          const ratingB = b.stats.rating || 0
          return ratingB - ratingA
        })
      }

      setPosts(transformedPosts)
      setLoading(false)
    }

    fetchPosts()
  }, [isLocal, isNational, userUniversity])

  if (loading) {
    return (
      <div className="h-[80vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
      </div>
    )
  }

  if (posts.length === 0) {
    return (
      <motion.div
        className="h-[80vh] flex flex-col items-center justify-center text-center px-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <motion.div 
          className="w-24 h-24 rounded-3xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 
            border border-indigo-500/30 flex items-center justify-center mb-6
            shadow-[0_0_40px_rgba(99,102,241,0.3)]"
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', damping: 15 }}
        >
          <Rocket className="w-12 h-12 text-indigo-400" />
        </motion.div>
        <h2 className="text-3xl font-bold text-white mb-3">
          Be the First Edupreneur at {userUniversity}!
        </h2>
        <p className="text-slate-400 max-w-md mb-8 leading-relaxed">
          Your campus doesn't have any services yet. Be a trailblazer and create the first service — 
          start earning while helping your fellow students!
        </p>
        <div className="flex flex-col sm:flex-row gap-4">
          <Link
            href="/edupreneur/services/new"
            className="flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white font-bold 
              px-8 py-4 rounded-xl shadow-[0_0_25px_rgba(99,102,241,0.5)] transition-all hover:scale-105"
          >
            <Sparkles className="w-5 h-5" />
            Create Your First Service
          </Link>
          {isLocal && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-4 rounded-xl border border-white/10 text-slate-400 
                hover:text-white hover:border-white/20 transition-all"
            >
              Browse National →
            </button>
          )}
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      className="h-screen overflow-y-auto snap-y snap-mandatory scrollbar-hide"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      {posts.map((post, index) => (
        <FeedItem key={post.id} post={post} index={index} isNational={isNational} />
      ))}
    </motion.div>
  )
}

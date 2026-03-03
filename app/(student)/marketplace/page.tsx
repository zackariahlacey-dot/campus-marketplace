'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion'
import {
  Search,
  Plus,
  MessageCircle,
  Bookmark,
  Star,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X,
  GraduationCap,
  PackagePlus,
  Sparkles,
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { useLocationFilter } from '@/contexts/LocationContext'
import MessageSellerButton from '@/components/MessageSellerButton'

const categories = [
  { id: 'all', label: 'All Items', emoji: '✨' },
  { id: 'saved', label: 'Saved', emoji: '❤️' },
  { id: 'Textbooks', label: 'Textbooks', emoji: '📚' },
  { id: 'Electronics', label: 'Electronics', emoji: '📱' },
  { id: 'Dorm Decor', label: 'Dorm Decor', emoji: '🏠' },
  { id: 'Clothing', label: 'Clothing', emoji: '👕' },
  { id: 'Furniture', label: 'Furniture', emoji: '🪑' },
  { id: 'Sports', label: 'Sports', emoji: '⚽' },
]

type MarketplaceItem = {
  id: string
  title: string
  description: string | null
  price_cents: number
  condition: string | null
  category: string | null
  images: string[] | null
  pickup_location: string | null
  is_sold: boolean
  created_at: string
  profiles: {
    id: string
    full_name: string | null
    avatar_url: string | null
    university: string | null
  } | null
}

function ImageCarousel({ images, title }: { images: string[]; title: string }) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const hasMultiple = images.length > 1

  const nextImage = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setCurrentIndex((prev) => (prev + 1) % images.length)
  }

  const prevImage = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length)
  }

  return (
    <div className="relative w-full h-full group">
      <AnimatePresence mode="wait">
        <motion.img
          key={currentIndex}
          src={images[currentIndex]}
          alt={`${title} - Image ${currentIndex + 1}`}
          className="w-full h-full object-cover"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        />
      </AnimatePresence>

      {hasMultiple && (
        <>
          <button
            type="button"
            onClick={prevImage}
            className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full
              bg-black/50 backdrop-blur-sm flex items-center justify-center
              opacity-0 group-hover:opacity-100 transition-opacity
              hover:bg-black/70"
          >
            <ChevronLeft className="w-4 h-4 text-white" />
          </button>
          <button
            type="button"
            onClick={nextImage}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full
              bg-black/50 backdrop-blur-sm flex items-center justify-center
              opacity-0 group-hover:opacity-100 transition-opacity
              hover:bg-black/70"
          >
            <ChevronRight className="w-4 h-4 text-white" />
          </button>

          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
            {images.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  setCurrentIndex(idx)
                }}
                className={`w-1.5 h-1.5 rounded-full transition-all ${
                  idx === currentIndex
                    ? 'bg-white w-3'
                    : 'bg-white/50 hover:bg-white/75'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function ItemCard({
  item,
  isSaved,
  onToggleSave,
  isNational = false,
}: {
  item: MarketplaceItem
  isSaved: boolean
  onToggleSave: () => void
  isNational?: boolean
}) {
  const sellerName = item.profiles?.full_name || 'Seller'
  const sellerUniversity = item.profiles?.university
  const initials = sellerName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const images = item.images && item.images.length > 0 ? item.images : []
  const hasImages = images.length > 0
  const conditionColors: Record<string, string> = {
    New: 'bg-emerald-500/20 text-emerald-400',
    'Like New': 'bg-blue-500/20 text-blue-400',
    Good: 'bg-cyan-500/20 text-cyan-400',
    Fair: 'bg-amber-500/20 text-amber-400',
  }

  return (
    <motion.article
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.2 }}
      className="bg-slate-800/50 border border-white/5 rounded-2xl overflow-hidden
        hover:border-indigo-500/40 hover:shadow-lg hover:shadow-indigo-500/10
        transition-all duration-200 group"
    >
      <div className="relative aspect-square bg-slate-900">
        {hasImages ? (
          <ImageCarousel images={images} title={item.title} />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-4xl font-bold text-slate-700">{initials}</span>
          </div>
        )}

        {/* Price Overlay */}
        <span className="absolute top-3 left-3 bg-emerald-500 text-white text-sm font-bold
          px-2.5 py-1 rounded-lg shadow-lg z-10">
          ${(item.price_cents / 100).toFixed(0)}
        </span>

        {/* Bookmark Button */}
        <motion.button
          type="button"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            onToggleSave()
          }}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center
            transition-all duration-200 z-10 ${
              isSaved
                ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30'
                : 'bg-black/40 text-white/70 hover:bg-black/60 hover:text-white backdrop-blur-sm'
            }`}
          whileTap={{ scale: 0.9 }}
        >
          <Bookmark
            className={`w-4 h-4 transition-transform ${isSaved ? 'scale-110' : ''}`}
            fill={isSaved ? 'currentColor' : 'none'}
          />
        </motion.button>

        {/* Condition Badge */}
        {item.condition && (
          <span className={`absolute bottom-3 left-3 text-xs font-medium
            px-2 py-1 rounded-md backdrop-blur-sm z-10 ${
              conditionColors[item.condition] || 'bg-slate-800/90 text-slate-300'
            }`}>
            {item.condition}
          </span>
        )}

        {/* Sold Overlay */}
        {item.is_sold && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-20">
            <span className="text-lg font-bold text-white bg-red-500 px-4 py-1.5 rounded-lg">
              SOLD
            </span>
          </div>
        )}
      </div>

      <div className="p-4 space-y-3">
        <Link href={`/marketplace/${item.id}`} className="block">
          <h3 className="text-sm font-semibold text-white leading-snug line-clamp-2 min-h-[2.5rem]
            hover:text-indigo-400 transition-colors">
            {item.title}
          </h3>
        </Link>

        {/* Seller Info */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600
              flex items-center justify-center text-[10px] font-bold text-white shrink-0">
              {initials}
            </div>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-xs text-slate-400 truncate">{sellerName}</span>
              <div className="flex items-center gap-0.5 shrink-0">
                <Star className="w-3 h-3 text-amber-400" fill="currentColor" />
                <span className="text-xs font-medium text-amber-400">5.0</span>
              </div>
            </div>
          </div>

          {/* University Badge - Prominent in National mode */}
          {sellerUniversity && (
            isNational ? (
              <div className="flex items-center gap-1 px-2 py-1 
                bg-amber-500/20 border border-amber-500/30 rounded-lg w-fit">
                <GraduationCap className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-xs font-semibold text-amber-300">
                  {sellerUniversity}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-1">
                <GraduationCap className="w-3 h-3 text-slate-500" />
                <span className="text-[10px] text-slate-500">
                  {sellerUniversity}
                </span>
              </div>
            )
          )}
        </div>

        {/* Message Button */}
        {item.profiles?.id && (
          <MessageSellerButton
            sellerId={item.profiles.id}
            context={{
              type: 'item',
              id: item.id,
              title: item.title,
            }}
            variant="compact"
            className="w-full"
          />
        )}
      </div>
    </motion.article>
  )
}

export default function MarketplacePage() {
  const [items, setItems] = useState<MarketplaceItem[]>([])
  const [savedItemIds, setSavedItemIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [activeCategory, setActiveCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [userId, setUserId] = useState<string | null>(null)

  const { isLocal, isNational, userUniversity } = useLocationFilter()

  // Fetch items and saves
  useEffect(() => {
    async function fetchData() {
      const supabase = createClient()

      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setUserId(user.id)

        // Fetch saved items
        const { data: saves } = await supabase
          .from('marketplace_saves')
          .select('item_id')
          .eq('user_id', user.id)

        if (saves) {
          setSavedItemIds(new Set(saves.map((s) => s.item_id)))
        }
      }

      // Fetch marketplace items
      const { data, error } = await supabase
        .from('marketplace_items')
        .select(`
          id,
          title,
          description,
          price_cents,
          condition,
          category,
          images,
          pickup_location,
          is_sold,
          created_at,
          profiles:seller_id (
            id,
            full_name,
            avatar_url,
            university
          )
        `)
        .order('created_at', { ascending: false })

      if (!error && data) {
        setItems(data as MarketplaceItem[])
      }
      setLoading(false)
    }

    fetchData()
  }, [])

  const toggleSave = useCallback(async (itemId: string) => {
    if (!userId) return

    const supabase = createClient()
    const isSaved = savedItemIds.has(itemId)

    if (isSaved) {
      setSavedItemIds((prev) => {
        const next = new Set(prev)
        next.delete(itemId)
        return next
      })
      await supabase
        .from('marketplace_saves')
        .delete()
        .eq('user_id', userId)
        .eq('item_id', itemId)
    } else {
      setSavedItemIds((prev) => new Set(prev).add(itemId))
      await supabase
        .from('marketplace_saves')
        .insert({ user_id: userId, item_id: itemId })
    }
  }, [userId, savedItemIds])

  const filteredItems = useMemo(() => {
    let result = items

    // Location filtering
    if (isLocal) {
      result = result.filter(
        (item) =>
          item.profiles?.university?.toLowerCase() === userUniversity.toLowerCase()
      )
    }

    // Category filter
    if (activeCategory === 'saved') {
      result = result.filter((item) => savedItemIds.has(item.id))
    } else if (activeCategory !== 'all') {
      result = result.filter((item) => item.category === activeCategory)
    }

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      result = result.filter(
        (item) =>
          item.title.toLowerCase().includes(query) ||
          item.description?.toLowerCase().includes(query) ||
          item.category?.toLowerCase().includes(query)
      )
    }

    return result
  }, [items, activeCategory, savedItemIds, searchQuery, isLocal, userUniversity])

  const savedCount = savedItemIds.size

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Campus Marketplace
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Buy and sell gear with students at your university.
          </p>
        </div>

        <Link
          href="/marketplace/new"
          className="inline-flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600
            text-white font-semibold px-5 py-2.5 rounded-lg
            shadow-[0_0_15px_rgba(99,102,241,0.3)]
            hover:shadow-[0_0_20px_rgba(99,102,241,0.45)]
            hover:scale-105 active:scale-100 transition-all duration-150 shrink-0"
        >
          <Plus className="w-5 h-5" />
          List an Item
        </Link>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
        <input
          type="text"
          placeholder="Search for textbooks, electronics, furniture..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-12 pr-10 py-3.5 rounded-xl
            bg-white/5 border border-white/10 text-white placeholder-slate-500
            focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent
            backdrop-blur-sm transition-all text-base"
        />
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
      </div>

      {/* Category Filters */}
      <div className="relative">
        <div
          className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide"
          style={{
            maskImage: 'linear-gradient(to right, transparent 0%, black 2%, black 98%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 2%, black 98%, transparent 100%)',
          }}
        >
          {categories.map((cat) => {
            const isActive = activeCategory === cat.id
            const isSavedCat = cat.id === 'saved'

            return (
              <motion.button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium
                  transition-all duration-200 ${
                    isActive
                      ? isSavedCat
                        ? 'bg-rose-500 text-white shadow-[0_0_12px_rgba(244,63,94,0.4)]'
                        : 'bg-indigo-500 text-white shadow-[0_0_12px_rgba(99,102,241,0.4)]'
                      : 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700 hover:text-white'
                  }`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <span>{cat.emoji}</span>
                <span>{cat.label}</span>
                {isSavedCat && savedCount > 0 && (
                  <span className={`px-1.5 py-0.5 rounded-full text-xs ${
                    isActive ? 'bg-white/20' : 'bg-rose-500/20 text-rose-400'
                  }`}>
                    {savedCount}
                  </span>
                )}
              </motion.button>
            )
          })}
        </div>
      </div>

      {/* Item Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
        </div>
      ) : filteredItems.length > 0 ? (
        <LayoutGroup>
          <motion.div
            className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
            layout
          >
            <AnimatePresence mode="popLayout">
              {filteredItems.map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  isSaved={savedItemIds.has(item.id)}
                  onToggleSave={() => toggleSave(item.id)}
                  isNational={isNational}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        </LayoutGroup>
      ) : items.length === 0 ? (
        /* Empty marketplace - Hero state */
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative bg-slate-800/50 border-2 border-dashed border-white/10 
            rounded-3xl p-10 sm:p-16 text-center overflow-hidden"
        >
          {/* Background glow effect */}
          <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/5 via-transparent to-purple-500/5 pointer-events-none" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 
            w-[400px] h-[400px] bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Content */}
          <div className="relative z-10 space-y-8">
            {/* Glowing icon */}
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.4 }}
              className="mx-auto w-28 h-28 rounded-3xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 
                border border-indigo-500/30 flex items-center justify-center
                shadow-[0_0_60px_rgba(99,102,241,0.3)]"
            >
              <PackagePlus className="w-14 h-14 text-indigo-400" strokeWidth={1.5} />
            </motion.div>

            {/* Text content */}
            <div className="space-y-4">
              <motion.h2
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-3xl sm:text-4xl font-bold text-white tracking-tight"
              >
                Start Selling on Campus
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-base sm:text-lg text-slate-400 max-w-lg mx-auto leading-relaxed"
              >
                Earn cash today by selling textbooks, tech, or dorm decor to other students on campus.
              </motion.p>
            </div>

            {/* CTA Button */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <Link
                href="/marketplace/new"
                className="inline-flex items-center gap-3 bg-indigo-500 hover:bg-indigo-600
                  text-white font-bold text-lg px-10 py-5 rounded-2xl 
                  transition-all duration-200 hover:scale-105
                  shadow-[0_0_30px_rgba(99,102,241,0.5)]
                  hover:shadow-[0_0_50px_rgba(99,102,241,0.6)]"
              >
                <Plus className="w-6 h-6" />
                List Your First Item
              </Link>
            </motion.div>

            {/* Trust indicators */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="flex items-center justify-center gap-6 pt-4"
            >
              <div className="flex items-center gap-2 text-slate-500">
                <Sparkles className="w-4 h-4" />
                <span className="text-sm">Free to list</span>
              </div>
              <div className="w-1 h-1 rounded-full bg-slate-600" />
              <div className="flex items-center gap-2 text-slate-500">
                <span className="text-sm">Verified students only</span>
              </div>
              <div className="w-1 h-1 rounded-full bg-slate-600 hidden sm:block" />
              <div className="hidden sm:flex items-center gap-2 text-slate-500">
                <span className="text-sm">Safe campus meetups</span>
              </div>
            </motion.div>
          </div>
        </motion.div>
      ) : (
        /* No results for filter */
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-slate-800/50 border border-white/5 rounded-2xl p-12 text-center space-y-4"
        >
          <div className="w-16 h-16 mx-auto rounded-full bg-slate-700/50 flex items-center justify-center">
            {activeCategory === 'saved' ? (
              <Bookmark className="w-8 h-8 text-slate-500" />
            ) : (
              <Search className="w-8 h-8 text-slate-500" />
            )}
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-white">
              {activeCategory === 'saved' ? 'No saved items yet' : 'No items found'}
            </h3>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              {activeCategory === 'saved'
                ? 'Tap the bookmark icon on any item to save it to your watchlist.'
                : 'Try adjusting your search or browse a different category.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveCategory('all')
              setSearchQuery('')
            }}
            className="text-sm font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
          >
            {activeCategory === 'saved' ? 'Browse all items →' : 'Clear filters'}
          </button>
        </motion.div>
      )}
    </div>
  )
}

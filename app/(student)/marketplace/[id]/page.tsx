'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft,
  MapPin,
  Clock,
  ShieldCheck,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  X,
  Tag,
  ExternalLink,
  Lock,
  CheckCircle2,
  QrCode,
  GraduationCap,
  DollarSign,
  Send,
  Sparkles,
  Loader2,
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { useStartConversation } from '@/hooks/useStartConversation'

type ItemDetail = {
  id: string
  title: string
  description: string | null
  category: string | null
  price_cents: number
  condition: 'new' | 'like-new' | 'good' | 'fair' | 'used'
  images: string[] | null
  pickup_location: string | null
  is_sold: boolean
  created_at: string
  profiles: {
    id: string
    full_name: string | null
    university: string | null
    avatar_url: string | null
  } | null
}

const conditionLabels: Record<string, string> = {
  new: 'New',
  'like-new': 'Like New',
  good: 'Good',
  fair: 'Fair',
  used: 'Used',
}

type PurchaseState = 'idle' | 'processing' | 'escrow' | 'confirmed'
type OfferState = 'idle' | 'sending' | 'sent'

function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000)
    return () => clearTimeout(timer)
  }, [onClose])

  return (
    <motion.div
      initial={{ opacity: 0, y: 50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.9 }}
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100]"
    >
      <div className="flex items-center gap-3 bg-emerald-500 text-white px-5 py-3 rounded-xl shadow-2xl shadow-emerald-500/30">
        <CheckCircle2 className="w-5 h-5 shrink-0" />
        <span className="font-medium">{message}</span>
        <button
          type="button"
          onClick={onClose}
          className="ml-2 hover:bg-white/20 rounded-full p-1 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  )
}

export default function MarketplaceItemPage() {
  const params = useParams()
  const id = params.id as string

  const [item, setItem] = useState<ItemDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [showOfferModal, setShowOfferModal] = useState(false)
  const [offerAmount, setOfferAmount] = useState('')
  const [offerState, setOfferState] = useState<OfferState>('idle')
  const [purchaseState, setPurchaseState] = useState<PurchaseState>('idle')
  const [showToast, setShowToast] = useState(false)
  const [toastMessage, setToastMessage] = useState('')
  const [currentUserName, setCurrentUserName] = useState('A student')
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  
  const { startConversation, loading: messageLoading } = useStartConversation()

  useEffect(() => {
    async function fetchData() {
      const supabase = createClient()

      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setCurrentUserId(user.id)
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', user.id)
          .single()
        
        if (profile?.full_name) {
          setCurrentUserName(profile.full_name)
        }
      }

      // Fetch item
      const { data, error } = await supabase
        .from('marketplace_items')
        .select(`
          id,
          title,
          description,
          category,
          price_cents,
          condition,
          images,
          pickup_location,
          is_sold,
          created_at,
          profiles:seller_id (
            id,
            full_name,
            university,
            avatar_url
          )
        `)
        .eq('id', id)
        .single()

      if (!error && data) {
        setItem(data as ItemDetail)
      }
      setLoading(false)
    }

    fetchData()
  }, [id])

  const handleBuyNow = async () => {
    setPurchaseState('processing')
    await new Promise((resolve) => setTimeout(resolve, 1500))
    setPurchaseState('escrow')
    await new Promise((resolve) => setTimeout(resolve, 2000))
    setPurchaseState('confirmed')
  }

  const handleOfferAmountChange = (value: string) => {
    // Only allow valid currency input (numbers and at most one decimal with 2 places)
    const sanitized = value.replace(/[^0-9.]/g, '')
    const parts = sanitized.split('.')
    if (parts.length > 2) return // Multiple decimals not allowed
    if (parts[1] && parts[1].length > 2) return // Max 2 decimal places
    setOfferAmount(sanitized)
  }

  const getValidOfferAmount = (): number | null => {
    if (!offerAmount) return null
    const parsed = parseFloat(offerAmount)
    if (isNaN(parsed) || parsed <= 0) return null
    return Math.round(parsed * 100) // Convert to cents
  }

  const handleSubmitOffer = async () => {
    const offerCents = getValidOfferAmount()
    if (!item || !offerCents || !currentUserId || !item.profiles?.id) return

    setOfferState('sending')
    const supabase = createClient()

    // Insert into offers table
    const { data: offer, error: offerError } = await supabase
      .from('offers')
      .insert({
        item_id: item.id,
        buyer_id: currentUserId,
        seller_id: item.profiles.id,
        offer_amount_cents: offerCents,
        status: 'pending',
      })
      .select('id')
      .single()

    if (offerError) {
      console.error('Error creating offer:', offerError)
      setOfferState('idle')
      setToastMessage('Failed to send offer. Please try again.')
      setShowToast(true)
      return
    }

    // Also send notification to seller
    await supabase.from('notifications').insert({
      user_id: item.profiles.id,
      type: 'offer',
      title: 'New Offer Received',
      message: `${currentUserName} offered $${offerAmount} for your "${item.title}"`,
      data: {
        item_id: item.id,
        offer_id: offer.id,
        offer_amount_cents: offerCents,
        buyer_name: currentUserName,
      },
    })

    setOfferState('sent')
    setTimeout(() => {
      setShowOfferModal(false)
      setOfferAmount('')
      setOfferState('idle')
      setToastMessage('Offer sent! The seller has been notified.')
      setShowToast(true)
    }, 1000)
  }

  const setQuickOffer = (percentage: number) => {
    if (!item) return
    const discountedPrice = (item.price_cents / 100) * (1 - percentage / 100)
    setOfferAmount(Math.round(discountedPrice).toString())
  }

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!item) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 text-center space-y-4">
        <p className="text-xl font-bold text-white">Item not found</p>
        <Link
          href="/marketplace"
          className="inline-flex items-center gap-2 text-indigo-400 hover:text-indigo-300"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Marketplace
        </Link>
      </div>
    )
  }

  const profile = item.profiles
  const sellerName = profile?.full_name || 'Campus Seller'
  const initials = sellerName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const images = item.images && item.images.length > 0 ? item.images : []
  const hasMultipleImages = images.length > 1
  const originalPrice = item.price_cents / 100

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % images.length)
  }

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length)
  }

  const generateQRPattern = () => {
    const pattern: boolean[][] = []
    for (let i = 0; i < 9; i++) {
      const row: boolean[] = []
      for (let j = 0; j < 9; j++) {
        const isCorner = (i < 3 && j < 3) || (i < 3 && j > 5) || (i > 5 && j < 3)
        const isBorder =
          (i < 3 || i > 5 || j < 3 || j > 5) &&
          ((i === 0 || i === 2 || i === 6 || i === 8) || (j === 0 || j === 2 || j === 6 || j === 8))
        const isCenter = (i === 1 && j === 1) || (i === 1 && j === 7) || (i === 7 && j === 1)
        if (isCorner) {
          row.push(isBorder || isCenter)
        } else {
          row.push(Math.random() > 0.5)
        }
      }
      pattern.push(row)
    }
    return pattern
  }

  const qrPattern = generateQRPattern()

  const quickOffers = [
    { label: '10% off', percentage: 10, price: Math.round(originalPrice * 0.9) },
    { label: '15% off', percentage: 15, price: Math.round(originalPrice * 0.85) },
    { label: '20% off', percentage: 20, price: Math.round(originalPrice * 0.8) },
  ]

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Toast */}
      <AnimatePresence>
        {showToast && (
          <Toast message={toastMessage} onClose={() => setShowToast(false)} />
        )}
      </AnimatePresence>

      {/* Back Link */}
      <Link
        href="/marketplace"
        className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Marketplace
      </Link>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Image Gallery */}
        <div className="space-y-4">
          <div className="relative aspect-square bg-slate-900 rounded-2xl overflow-hidden">
            {images.length > 0 ? (
              <img
                src={images[currentImageIndex]}
                alt={`${item.title} - Image ${currentImageIndex + 1}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <span className="text-6xl font-bold text-slate-700">{initials}</span>
              </div>
            )}

            {hasMultipleImages && (
              <>
                <button
                  type="button"
                  onClick={prevImage}
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10
                    bg-black/50 hover:bg-black/70 backdrop-blur-sm rounded-full
                    flex items-center justify-center transition-colors"
                >
                  <ChevronLeft className="w-5 h-5 text-white" />
                </button>
                <button
                  type="button"
                  onClick={nextImage}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10
                    bg-black/50 hover:bg-black/70 backdrop-blur-sm rounded-full
                    flex items-center justify-center transition-colors"
                >
                  <ChevronRight className="w-5 h-5 text-white" />
                </button>
                <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-sm
                  px-3 py-1 rounded-full text-xs text-white font-medium">
                  {currentImageIndex + 1} / {images.length}
                </div>
              </>
            )}

            {item.is_sold && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                <span className="text-2xl font-bold text-white bg-red-500 px-6 py-2 rounded-lg">
                  SOLD
                </span>
              </div>
            )}
          </div>

          {hasMultipleImages && (
            <div className="flex gap-2 overflow-x-auto pb-2">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCurrentImageIndex(idx)}
                  className={`shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-colors ${
                    idx === currentImageIndex
                      ? 'border-indigo-500'
                      : 'border-transparent hover:border-slate-600'
                  }`}
                >
                  <img src={img} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Item Details */}
        <div className="space-y-6">
          {/* Trust Header */}
          <div className="bg-gradient-to-r from-indigo-500/10 to-emerald-500/10 border border-indigo-500/20 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-indigo-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-white">Verified Student Seller</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                </div>
                {profile?.university && (
                  <div className="flex items-center gap-1.5 text-sm text-slate-400 mt-0.5">
                    <GraduationCap className="w-4 h-4" />
                    <span>{profile.university}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Price & Badges */}
          <div className="space-y-3">
            <div className="flex items-center gap-3 flex-wrap">
              {item.category && (
                <span className="inline-flex items-center gap-1 bg-slate-800 text-slate-300 text-xs font-medium px-2.5 py-1 rounded-md">
                  <Tag className="w-3 h-3" />
                  {item.category}
                </span>
              )}
              <span className={`text-xs font-medium px-2.5 py-1 rounded-md ${
                item.condition === 'new' ? 'bg-emerald-500/20 text-emerald-400'
                  : item.condition === 'like-new' ? 'bg-blue-500/20 text-blue-400'
                  : item.condition === 'good' ? 'bg-cyan-500/20 text-cyan-400'
                  : item.condition === 'fair' ? 'bg-amber-500/20 text-amber-400'
                  : 'bg-orange-500/20 text-orange-400'
              }`}>
                {conditionLabels[item.condition]}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-white">{item.title}</h1>
            <p className="text-3xl font-bold text-emerald-400">${originalPrice.toFixed(0)}</p>
          </div>

          {/* Description */}
          {item.description && (
            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-slate-300">Description</h2>
              <p className="text-slate-400 leading-relaxed">{item.description}</p>
            </div>
          )}

          {/* Seller Card */}
          <div className="bg-slate-800 border border-white/5 rounded-xl p-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600
                flex items-center justify-center text-lg font-bold text-white shrink-0">
                {initials}
              </div>
              <div className="flex-1 min-w-0">
                <span className="font-semibold text-white truncate">{sellerName}</span>
                <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-2">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Usually responds in 1 hour</span>
                </div>
              </div>
            </div>
          </div>

          {/* Safe Meeting Location */}
          {item.pickup_location && (
            <div className="bg-slate-800/50 border border-white/5 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5 text-emerald-400" />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-medium text-slate-400">Preferred Meet-up Spot</p>
                  <p className="text-sm font-semibold text-white">{item.pickup_location}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const query = encodeURIComponent(item.pickup_location || '')
                  window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank')
                }}
                className="w-full flex items-center justify-center gap-2 bg-slate-700/50 hover:bg-slate-700
                  border border-white/10 text-white text-sm font-medium py-2.5 rounded-lg transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                View on Map
              </button>
            </div>
          )}

          {/* Action Buttons */}
          {!item.is_sold && purchaseState === 'idle' && (
            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={handleBuyNow}
                className="w-full bg-indigo-500 hover:bg-indigo-600 text-white font-bold
                  py-4 rounded-xl transition-all duration-150
                  shadow-[0_0_20px_rgba(99,102,241,0.4)]
                  hover:shadow-[0_0_30px_rgba(99,102,241,0.5)]
                  hover:scale-[1.02] active:scale-[0.98] text-lg"
              >
                Buy Now — ${originalPrice.toFixed(0)}
              </button>

              <div className="grid grid-cols-2 gap-3">
                <motion.button
                  type="button"
                  onClick={() => setShowOfferModal(true)}
                  className="flex items-center justify-center gap-2
                    bg-transparent hover:bg-indigo-500/10 border-2 border-indigo-500/50 hover:border-indigo-500
                    text-indigo-400 hover:text-indigo-300 font-semibold py-3 rounded-xl transition-all"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <DollarSign className="w-4 h-4" />
                  Make an Offer
                </motion.button>

                <button
                  type="button"
                  onClick={() => {
                    if (profile?.id) {
                      startConversation(profile.id, {
                        type: 'item',
                        id: item.id,
                        title: item.title,
                      })
                    }
                  }}
                  disabled={messageLoading || !profile?.id}
                  className="flex items-center justify-center gap-2
                    bg-slate-700/50 hover:bg-slate-700 border border-white/10
                    text-white font-medium py-3 rounded-xl transition-colors
                    disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {messageLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <MessageCircle className="w-4 h-4" />
                  )}
                  {messageLoading ? 'Opening...' : 'Message'}
                </button>
              </div>

              <p className="text-xs text-slate-500 text-center">
                Always meet in a public place. Never share personal payment details.
              </p>
            </div>
          )}

          {/* Processing/Escrow/Confirmed states remain the same */}
          {purchaseState === 'processing' && (
            <div className="bg-slate-800 border border-white/10 rounded-xl p-6 text-center space-y-4">
              <div className="w-12 h-12 mx-auto border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              <p className="font-medium text-white">Processing payment...</p>
              <p className="text-sm text-slate-400">Please wait while we secure your transaction</p>
            </div>
          )}

          {purchaseState === 'escrow' && (
            <div className="bg-gradient-to-br from-amber-500/10 to-orange-500/10 border border-amber-500/30 rounded-xl p-6 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-amber-500/20 flex items-center justify-center">
                <Lock className="w-7 h-7 text-amber-400" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Payment Held in Escrow</h3>
                <p className="text-sm text-slate-400 mt-1">
                  Your ${originalPrice.toFixed(0)} is securely held until you confirm receipt
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 text-xs text-amber-400">
                <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                Confirming transaction...
              </div>
            </div>
          )}

          {purchaseState === 'confirmed' && (
            <div className="bg-gradient-to-br from-emerald-500/10 to-green-500/10 border border-emerald-500/30 rounded-xl p-6 space-y-5">
              <div className="text-center space-y-2">
                <div className="w-14 h-14 mx-auto rounded-full bg-emerald-500/20 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                </div>
                <h3 className="text-xl font-bold text-white">Purchase Confirmed!</h3>
                <p className="text-sm text-slate-400">
                  Your payment is secured. Meet the seller to complete the exchange.
                </p>
              </div>

              <div className="bg-white rounded-xl p-4 mx-auto max-w-[200px]">
                <div className="grid grid-cols-9 gap-0.5">
                  {qrPattern.map((row, i) =>
                    row.map((cell, j) => (
                      <div
                        key={`${i}-${j}`}
                        className={`aspect-square rounded-sm ${cell ? 'bg-slate-900' : 'bg-white'}`}
                      />
                    ))
                  )}
                </div>
              </div>

              <div className="text-center space-y-2">
                <div className="flex items-center justify-center gap-2 text-sm font-medium text-white">
                  <QrCode className="w-4 h-4 text-indigo-400" />
                  Show this QR to release funds
                </div>
                <p className="text-xs text-slate-500">
                  The seller will scan this code after you receive the item.
                </p>
              </div>

              {item.pickup_location && (
                <div className="flex items-center gap-2 text-sm text-slate-400 justify-center">
                  <MapPin className="w-4 h-4 text-emerald-400" />
                  <span>Meet at: <span className="text-white font-medium">{item.pickup_location}</span></span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Offer Modal */}
      <AnimatePresence>
        {showOfferModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-md"
              onClick={() => setShowOfferModal(false)}
            />

            {/* Modal */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="relative bg-slate-800/90 backdrop-blur-xl border border-white/20 rounded-2xl p-6 w-full max-w-md space-y-6 shadow-2xl"
            >
              {/* Close Button */}
              <button
                type="button"
                onClick={() => setShowOfferModal(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-700/50 hover:bg-slate-700
                  flex items-center justify-center text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Header */}
              <div className="text-center space-y-2">
                <div className="w-14 h-14 mx-auto rounded-full bg-indigo-500/20 flex items-center justify-center">
                  <DollarSign className="w-7 h-7 text-indigo-400" />
                </div>
                <h3 className="text-xl font-bold text-white">Make an Offer</h3>
                <p className="text-sm text-slate-400">
                  Suggest a price for &ldquo;{item.title}&rdquo;
                </p>
              </div>

              {/* Original Price Display */}
              <div className="bg-slate-900/50 border border-white/5 rounded-xl p-4 flex items-center justify-between">
                <span className="text-sm text-slate-400">Asking Price</span>
                <span className="text-lg font-bold text-white">${originalPrice.toFixed(0)}</span>
              </div>

              {/* Offer Input */}
              <div className="space-y-3">
                <label htmlFor="offer" className="block text-sm font-medium text-slate-300">
                  Your Offer
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-400 text-xl font-bold">
                    $
                  </span>
                  <input
                    id="offer"
                    type="text"
                    inputMode="decimal"
                    value={offerAmount}
                    onChange={(e) => handleOfferAmountChange(e.target.value)}
                    placeholder={Math.round(originalPrice * 0.85).toString()}
                    className={`w-full bg-slate-900 border text-white text-2xl font-bold
                      rounded-xl pl-12 pr-4 py-4 placeholder:text-slate-600
                      focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent
                      transition-all text-center ${
                        offerAmount && !getValidOfferAmount()
                          ? 'border-red-500/50'
                          : 'border-slate-700'
                      }`}
                  />
                  {offerAmount && getValidOfferAmount() && (
                    <CheckCircle2 className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-emerald-400" />
                  )}
                </div>

                {/* Quick Offer Chips */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">Quick:</span>
                  {quickOffers.map((offer) => (
                    <button
                      key={offer.percentage}
                      type="button"
                      onClick={() => setQuickOffer(offer.percentage)}
                      className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium transition-all
                        ${offerAmount === offer.price.toString()
                          ? 'bg-indigo-500 text-white'
                          : 'bg-slate-700/50 text-slate-300 hover:bg-slate-700 border border-white/5'
                        }`}
                    >
                      <span className="block">{offer.label}</span>
                      <span className="block text-[10px] opacity-75">${offer.price}</span>
                    </button>
                  ))}
                </div>

                {/* Savings indicator */}
                {getValidOfferAmount() && parseFloat(offerAmount) < originalPrice && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center justify-center gap-2 text-sm text-emerald-400"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {Math.round(((originalPrice - parseFloat(offerAmount)) / originalPrice) * 100)}% off asking price
                    </span>
                  </motion.div>
                )}

                {/* Invalid amount warning */}
                {offerAmount && !getValidOfferAmount() && (
                  <p className="text-xs text-red-400 text-center">
                    Please enter a valid amount greater than $0
                  </p>
                )}
              </div>

              {/* Submit Button */}
              <motion.button
                type="button"
                onClick={handleSubmitOffer}
                disabled={!getValidOfferAmount() || offerState !== 'idle' || !currentUserId}
                className="w-full bg-indigo-500 hover:bg-indigo-600 disabled:bg-slate-700
                  text-white font-bold py-4 rounded-xl transition-all
                  disabled:opacity-50 disabled:cursor-not-allowed
                  shadow-[0_0_20px_rgba(99,102,241,0.3)]
                  flex items-center justify-center gap-2"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {offerState === 'idle' && (
                  <>
                    <Send className="w-5 h-5" />
                    Send Offer
                  </>
                )}
                {offerState === 'sending' && (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Sending...
                  </>
                )}
                {offerState === 'sent' && (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    Offer Sent!
                  </>
                )}
              </motion.button>

              <p className="text-xs text-slate-500 text-center">
                The seller will be notified and can accept, counter, or decline.
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}

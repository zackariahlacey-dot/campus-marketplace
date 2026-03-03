'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { UploadCloud, ImagePlus, X, Loader2, MapPin, Package, Truck, CheckCircle2 } from 'lucide-react'
import { createClient } from '@/utils/supabase/client'

const categories = [
  { value: '', label: 'Select a category' },
  { value: 'Textbooks', label: 'Textbooks' },
  { value: 'Electronics', label: 'Electronics' },
  { value: 'Dorm Decor', label: 'Dorm Decor' },
  { value: 'Clothing', label: 'Clothing' },
  { value: 'Furniture', label: 'Furniture' },
  { value: 'Sports', label: 'Sports & Outdoors' },
  { value: 'Tickets', label: 'Tickets & Events' },
  { value: 'Other', label: 'Other' },
]

const conditions = [
  { value: 'New', label: 'New' },
  { value: 'Like New', label: 'Like New' },
  { value: 'Good', label: 'Good' },
  { value: 'Fair', label: 'Fair' },
]

const safeZones = [
  { value: 'student-union', label: 'Student Union', emoji: '🏛️' },
  { value: 'library', label: 'Main Library', emoji: '📚' },
  { value: 'dorm-quad', label: 'Dorm Quad', emoji: '🏠' },
  { value: 'dining-hall', label: 'Dining Hall', emoji: '🍽️' },
  { value: 'gym', label: 'Recreation Center', emoji: '💪' },
  { value: 'parking-lot', label: 'Parking Lot A', emoji: '🅿️' },
]

type DeliveryMethod = 'local' | 'ship' | 'both'

const deliveryOptions: { value: DeliveryMethod; label: string; icon: typeof MapPin; emoji: string }[] = [
  { value: 'local', label: 'Local Meetup', icon: MapPin, emoji: '📍' },
  { value: 'ship', label: 'Willing to Ship', icon: Package, emoji: '📦' },
  { value: 'both', label: 'Both', icon: Truck, emoji: '🚚' },
]

export default function NewListingPage() {
  const router = useRouter()
  const [photos, setPhotos] = useState<string[]>([])
  const [itemName, setItemName] = useState('')
  const [price, setPrice] = useState('')
  const [category, setCategory] = useState('')
  const [condition, setCondition] = useState('Like New')
  const [description, setDescription] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitSuccess, setSubmitSuccess] = useState(false)

  // Delivery options
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('local')
  const [pickupLocation, setPickupLocation] = useState('')
  const [shippingCost, setShippingCost] = useState('')

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (photos.length < 4) {
      setPhotos((prev) => [...prev, `Photo ${prev.length + 1}`])
    }
  }

  const addPhoto = () => {
    if (photos.length < 4) {
      setPhotos((prev) => [...prev, `Photo ${prev.length + 1}`])
    }
  }

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index))
  }

  const showPickupLocation = deliveryMethod === 'local' || deliveryMethod === 'both'
  const showShipping = deliveryMethod === 'ship' || deliveryMethod === 'both'

  const isFormValid =
    itemName.trim() &&
    price &&
    category &&
    condition &&
    (showPickupLocation ? pickupLocation : true)

  const handleSubmit = async () => {
    if (!isFormValid) return

    setIsSubmitting(true)

    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        alert('Please log in to list an item.')
        setIsSubmitting(false)
        return
      }

      const pickupLocationLabel = safeZones.find((z) => z.value === pickupLocation)?.label || null

      const listingData = {
        seller_id: user.id,
        title: itemName.trim(),
        description: description.trim() || null,
        category,
        price_cents: Math.round(parseFloat(price) * 100),
        condition,
        images: photos.length > 0 ? photos : null,
        pickup_location: showPickupLocation ? pickupLocationLabel : null,
        delivery_method: deliveryMethod,
        shipping_cost_cents: showShipping && shippingCost ? Math.round(parseFloat(shippingCost) * 100) : null,
        is_sold: false,
      }

      const { error } = await supabase.from('marketplace_items').insert(listingData)

      if (error) {
        console.error('Error creating listing:', error)
        alert('Failed to create listing. Please try again.')
        setIsSubmitting(false)
        return
      }

      setSubmitSuccess(true)
      setTimeout(() => {
        router.push('/marketplace')
      }, 1500)
    } catch (err) {
      console.error('Error:', err)
      setIsSubmitting(false)
    }
  }

  const inputClass =
    'w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-4 py-3 text-sm ' +
    'placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 ' +
    'focus:border-transparent transition-all'

  const selectClass =
    'w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-4 py-3 text-sm ' +
    'focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all ' +
    'appearance-none cursor-pointer'

  if (submitSuccess) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-6">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', damping: 15 }}
          className="w-24 h-24 mx-auto rounded-full bg-emerald-500/20 flex items-center justify-center"
        >
          <CheckCircle2 className="w-12 h-12 text-emerald-400" />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <h1 className="text-2xl font-bold text-white">Item Listed!</h1>
          <p className="text-slate-400 mt-2">Your item is now live on the marketplace.</p>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">List an Item</h1>
        <p className="text-sm text-slate-400 mt-1">
          Sell to students locally or ship nationwide.
        </p>
      </div>

      {/* Form */}
      <div className="space-y-6">
        {/* Photo Upload */}
        <div className="bg-slate-800 border border-white/5 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Photos</h2>
            <span className="text-xs text-slate-500">{photos.length}/4</span>
          </div>

          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={addPhoto}
            className={`relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer
              transition-all duration-200 ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-500/10'
                  : 'border-slate-700 hover:border-slate-600 hover:bg-slate-700/30'
              }`}
          >
            <UploadCloud
              className={`w-10 h-10 mx-auto mb-3 transition-colors ${
                isDragging ? 'text-indigo-400' : 'text-slate-500'
              }`}
            />
            <p className="text-sm text-slate-400">
              <span className="font-medium text-white">Click to upload</span> or drag and drop
            </p>
            <p className="text-xs text-slate-500 mt-1">PNG, JPG up to 10MB each</p>
          </div>

          {photos.length > 0 && (
            <div className="grid grid-cols-4 gap-3">
              {photos.map((photo, idx) => (
                <div
                  key={idx}
                  className="relative aspect-square bg-slate-700 rounded-lg flex items-center justify-center group"
                >
                  <ImagePlus className="w-6 h-6 text-slate-500" />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      removePhoto(idx)
                    }}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-slate-900 border border-slate-700
                      rounded-full flex items-center justify-center
                      opacity-0 group-hover:opacity-100 transition-opacity
                      hover:bg-red-500 hover:border-red-500"
                  >
                    <X className="w-3 h-3 text-white" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Item Details */}
        <div className="bg-slate-800 border border-white/5 rounded-2xl p-6 space-y-5">
          <h2 className="text-lg font-semibold text-white">Item Details</h2>

          <div className="space-y-2">
            <label htmlFor="itemName" className="block text-sm font-medium text-slate-300">
              Item Name *
            </label>
            <input
              id="itemName"
              type="text"
              placeholder="e.g., Calculus 10th Edition Textbook"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="price" className="block text-sm font-medium text-slate-300">
                Price *
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                <input
                  id="price"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className={`${inputClass} pl-8`}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="category" className="block text-sm font-medium text-slate-300">
                Category *
              </label>
              <div className="relative">
                <select
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={selectClass}
                >
                  {categories.map((cat) => (
                    <option key={cat.value} value={cat.value}>{cat.label}</option>
                  ))}
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                  <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="description" className="block text-sm font-medium text-slate-300">
              Description <span className="text-slate-500">(optional)</span>
            </label>
            <textarea
              id="description"
              rows={3}
              placeholder="Add details about the item, condition notes, etc."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={`${inputClass} resize-none`}
            />
          </div>
        </div>

        {/* Condition */}
        <div className="bg-slate-800 border border-white/5 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white">Condition</h2>

          <div className="flex gap-2">
            {conditions.map((cond) => (
              <button
                key={cond.value}
                type="button"
                onClick={() => setCondition(cond.value)}
                className={`flex-1 py-3 rounded-lg text-sm font-medium transition-all duration-150 ${
                  condition === cond.value
                    ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/25'
                    : 'bg-slate-900 text-slate-400 border border-slate-700 hover:border-slate-600 hover:text-white'
                }`}
              >
                {cond.label}
              </button>
            ))}
          </div>
        </div>

        {/* Delivery Method */}
        <div className="bg-slate-800 border border-white/5 rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-white">Delivery Method</h2>
            <p className="text-sm text-slate-400 mt-1">How can buyers get this item?</p>
          </div>

          {/* Segmented Control */}
          <div className="bg-slate-900 p-1 rounded-xl flex gap-1">
            {deliveryOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setDeliveryMethod(option.value)}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-2 rounded-lg text-sm font-medium
                  transition-all duration-200 ${
                    deliveryMethod === option.value
                      ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/25'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
              >
                <span className="text-base">{option.emoji}</span>
                <span className="hidden sm:inline">{option.label}</span>
              </button>
            ))}
          </div>

          {/* Conditional: Local Meetup */}
          <AnimatePresence>
            {showPickupLocation && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="space-y-3 pt-2">
                  <label className="block text-sm font-medium text-slate-300">
                    <span className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-emerald-400" />
                      Campus Safe Zone *
                    </span>
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {safeZones.map((zone) => (
                      <button
                        key={zone.value}
                        type="button"
                        onClick={() => setPickupLocation(zone.value)}
                        className={`flex items-center gap-2 py-3 px-3 rounded-lg text-sm font-medium
                          transition-all duration-150 ${
                            pickupLocation === zone.value
                              ? 'bg-emerald-500/20 border-2 border-emerald-500 text-emerald-400'
                              : 'bg-slate-900 border border-slate-700 text-slate-400 hover:border-slate-600 hover:text-white'
                          }`}
                      >
                        <span>{zone.emoji}</span>
                        <span className="truncate">{zone.label}</span>
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-slate-500">
                    Meet buyers in a safe, public location on campus.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Conditional: Shipping */}
          <AnimatePresence>
            {showShipping && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="space-y-3 pt-2">
                  <label htmlFor="shippingCost" className="block text-sm font-medium text-slate-300">
                    <span className="flex items-center gap-2">
                      <Package className="w-4 h-4 text-indigo-400" />
                      Estimated Shipping Cost
                    </span>
                  </label>
                  <div className="relative max-w-xs">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                    <input
                      id="shippingCost"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="5.00"
                      value={shippingCost}
                      onChange={(e) => setShippingCost(e.target.value)}
                      className={`${inputClass} pl-8`}
                    />
                  </div>
                  <p className="text-xs text-slate-500">
                    Enter your estimated shipping cost. Actual cost may vary by buyer location.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Submit Button */}
        <motion.button
          type="button"
          onClick={handleSubmit}
          disabled={!isFormValid || isSubmitting}
          className="w-full bg-indigo-500 hover:bg-indigo-600 text-white font-bold
            py-4 rounded-xl transition-all duration-150
            shadow-[0_0_20px_rgba(99,102,241,0.4)]
            hover:shadow-[0_0_30px_rgba(99,102,241,0.5)]
            disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100
            disabled:shadow-none text-lg"
          whileHover={isFormValid && !isSubmitting ? { scale: 1.02 } : {}}
          whileTap={isFormValid && !isSubmitting ? { scale: 0.98 } : {}}
        >
          {isSubmitting ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin" />
              Creating Listing...
            </span>
          ) : (
            'List Item Now'
          )}
        </motion.button>

        <p className="text-center text-xs text-slate-500">
          By listing, you agree to our marketplace guidelines.
        </p>
      </div>
    </div>
  )
}

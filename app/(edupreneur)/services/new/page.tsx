'use client'

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  UploadCloud,
  Plus,
  Trash2,
  ChevronRight,
  ChevronLeft,
  Check,
  Play,
  Heart,
  MessageCircle,
  Share2,
  ShieldCheck,
  X,
  DollarSign,
} from 'lucide-react'

type AddOn = {
  id: string
  name: string
  price: string
}

type IntakeQuestion = {
  id: string
  question: string
}

const CATEGORIES = [
  'Tutoring',
  'Design & Creative',
  'Tech & Development',
  'Writing & Editing',
  'Photography & Video',
  'Music & Audio',
  'Fitness & Wellness',
  'Events & Entertainment',
  'Errands & Tasks',
  'Other',
] as const

const STEPS = [
  { id: 1, title: 'Basic Info', description: 'Title & category' },
  { id: 2, title: 'Media', description: 'Video or image' },
  { id: 3, title: 'Pricing', description: 'Price & add-ons' },
]

function generateId() {
  return Math.random().toString(36).slice(2, 9)
}

export default function NewServicePage() {
  const [currentStep, setCurrentStep] = useState(1)
  
  // Step 1: Basic Info
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')

  // Step 2: Media
  const [mediaFile, setMediaFile] = useState<File | null>(null)
  const [mediaPreviewUrl, setMediaPreviewUrl] = useState<string | null>(null)
  const [isVideo, setIsVideo] = useState(false)
  const videoPreviewRef = useRef<HTMLVideoElement>(null)

  // Step 3: Pricing
  const [basePrice, setBasePrice] = useState('')
  const [addOns, setAddOns] = useState<AddOn[]>([])
  const [intakeQuestions, setIntakeQuestions] = useState<IntakeQuestion[]>([])

  // Handle media file selection
  useEffect(() => {
    if (mediaFile) {
      const url = URL.createObjectURL(mediaFile)
      setMediaPreviewUrl(url)
      setIsVideo(mediaFile.type.startsWith('video/'))
      return () => URL.revokeObjectURL(url)
    } else {
      setMediaPreviewUrl(null)
      setIsVideo(false)
    }
  }, [mediaFile])

  // Add-on handlers
  function addAddOn() {
    setAddOns((prev) => [...prev, { id: generateId(), name: '', price: '' }])
  }

  function updateAddOn(id: string, field: keyof Omit<AddOn, 'id'>, value: string) {
    setAddOns((prev) =>
      prev.map((a) => (a.id === id ? { ...a, [field]: value } : a))
    )
  }

  function removeAddOn(id: string) {
    setAddOns((prev) => prev.filter((a) => a.id !== id))
  }

  // Intake question handlers
  function addIntakeQuestion() {
    setIntakeQuestions((prev) => [...prev, { id: generateId(), question: '' }])
  }

  function updateIntakeQuestion(id: string, question: string) {
    setIntakeQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, question } : q))
    )
  }

  function removeIntakeQuestion(id: string) {
    setIntakeQuestions((prev) => prev.filter((q) => q.id !== id))
  }

  // Navigation
  function nextStep() {
    if (currentStep < 3) setCurrentStep(currentStep + 1)
  }

  function prevStep() {
    if (currentStep > 1) setCurrentStep(currentStep - 1)
  }

  // Validation
  const isStep1Valid = title.trim().length > 0 && category.length > 0
  const isStep2Valid = true // Media is optional
  const isStep3Valid = parseFloat(basePrice) > 0

  // Submit
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const serviceData = {
      title,
      category,
      description,
      base_price_cents: Math.round(parseFloat(basePrice || '0') * 100),
      add_ons: addOns
        .filter((a) => a.name.trim())
        .map((a) => ({
          name: a.name,
          price_cents: Math.round(parseFloat(a.price || '0') * 100),
        })),
      intake_questions: intakeQuestions.map((q) => q.question).filter(Boolean),
    }

    console.log('Service data ready for Supabase:', serviceData)
    alert('Service created! (Check console for payload)')
  }

  // Shared classes
  const inputCls =
    'w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-4 py-3 text-sm ' +
    'placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 ' +
    'focus:border-transparent transition-all'

  const labelCls = 'block text-sm font-medium text-slate-300 mb-2'

  // Calculate total price for preview
  const basePriceNum = parseFloat(basePrice) || 0

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Service Studio</h1>
        <p className="text-sm text-slate-400 mt-1">
          Design your service offering and publish it to your campus.
        </p>
      </div>

      {/* Progress Bar */}
      <div className="relative">
        <div className="flex items-center justify-between">
          {STEPS.map((step, index) => (
            <div key={step.id} className="flex-1 flex items-center">
              <button
                type="button"
                onClick={() => setCurrentStep(step.id)}
                className="flex items-center gap-3 group"
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm
                    transition-all duration-300 ${
                      currentStep > step.id
                        ? 'bg-emerald-500 text-white'
                        : currentStep === step.id
                          ? 'bg-indigo-500 text-white shadow-[0_0_15px_rgba(99,102,241,0.5)]'
                          : 'bg-slate-800 text-slate-500 group-hover:bg-slate-700'
                    }`}
                >
                  {currentStep > step.id ? <Check className="w-5 h-5" /> : step.id}
                </div>
                <div className="hidden sm:block text-left">
                  <p className={`text-sm font-medium ${
                    currentStep >= step.id ? 'text-white' : 'text-slate-500'
                  }`}>
                    {step.title}
                  </p>
                  <p className="text-xs text-slate-500">{step.description}</p>
                </div>
              </button>
              {index < STEPS.length - 1 && (
                <div className="flex-1 mx-4">
                  <div className="h-0.5 bg-slate-800 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-indigo-500"
                      initial={{ width: 0 }}
                      animate={{ width: currentStep > step.id ? '100%' : '0%' }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Form Section */}
        <div>
          <form onSubmit={handleSubmit}>
            <AnimatePresence mode="wait">
              {/* Step 1: Basic Info */}
              {currentStep === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="bg-slate-800 border border-white/10 rounded-xl p-6 space-y-6"
                >
                  <div>
                    <h2 className="text-lg font-semibold text-white">Basic Information</h2>
                    <p className="text-sm text-slate-400 mt-1">
                      What service are you offering?
                    </p>
                  </div>

                  <div>
                    <label htmlFor="title" className={labelCls}>
                      Service Title *
                    </label>
                    <input
                      id="title"
                      type="text"
                      placeholder="e.g. Dorm Room Haircuts"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label htmlFor="category" className={labelCls}>
                      Category *
                    </label>
                    <select
                      id="category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className={`${inputCls} appearance-none cursor-pointer`}
                    >
                      <option value="" disabled>
                        Select a category…
                      </option>
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="description" className={labelCls}>
                      Description
                    </label>
                    <textarea
                      id="description"
                      placeholder="Describe your service in a few sentences..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={4}
                      className={`${inputCls} resize-none`}
                    />
                  </div>
                </motion.div>
              )}

              {/* Step 2: Media */}
              {currentStep === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="bg-slate-800 border border-white/10 rounded-xl p-6 space-y-6"
                >
                  <div>
                    <h2 className="text-lg font-semibold text-white">Video or Image</h2>
                    <p className="text-sm text-slate-400 mt-1">
                      Upload a video to showcase your work. Videos perform 3x better!
                    </p>
                  </div>

                  {!mediaFile ? (
                    <label
                      htmlFor="media-upload"
                      className="flex flex-col items-center justify-center gap-4 py-16 border-2 border-dashed
                        border-slate-700 rounded-xl cursor-pointer
                        hover:border-indigo-500/50 hover:bg-indigo-500/5 transition-colors"
                    >
                      <div className="w-16 h-16 rounded-full bg-slate-700 flex items-center justify-center">
                        <UploadCloud className="w-8 h-8 text-slate-400" strokeWidth={1.5} />
                      </div>
                      <div className="text-center">
                        <p className="text-sm font-medium text-white">
                          Drag & drop or click to upload
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          MP4, MOV, JPG, PNG up to 50MB
                        </p>
                      </div>
                      <input
                        id="media-upload"
                        type="file"
                        accept="video/*,image/*"
                        className="sr-only"
                        onChange={(e) => setMediaFile(e.target.files?.[0] ?? null)}
                      />
                    </label>
                  ) : (
                    <div className="space-y-4">
                      <div className="relative aspect-video bg-slate-900 rounded-xl overflow-hidden">
                        {isVideo ? (
                          <video
                            ref={videoPreviewRef}
                            src={mediaPreviewUrl || undefined}
                            className="w-full h-full object-cover"
                            controls
                          />
                        ) : (
                          <img
                            src={mediaPreviewUrl || undefined}
                            alt="Preview"
                            className="w-full h-full object-cover"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => setMediaFile(null)}
                          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 backdrop-blur-sm
                            flex items-center justify-center hover:bg-black/80 transition-colors"
                        >
                          <X className="w-4 h-4 text-white" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-400">{mediaFile.name}</span>
                        <span className="text-slate-500">
                          {(mediaFile.size / (1024 * 1024)).toFixed(1)} MB
                        </span>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {/* Step 3: Pricing */}
              {currentStep === 3 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-6"
                >
                  {/* Base Price */}
                  <div className="bg-slate-800 border border-white/10 rounded-xl p-6 space-y-6">
                    <div>
                      <h2 className="text-lg font-semibold text-white">Pricing</h2>
                      <p className="text-sm text-slate-400 mt-1">
                        Set your base price and optional add-ons.
                      </p>
                    </div>

                    <div>
                      <label htmlFor="basePrice" className={labelCls}>
                        Base Price *
                      </label>
                      <div className="relative">
                        <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                        <input
                          id="basePrice"
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="25.00"
                          value={basePrice}
                          onChange={(e) => setBasePrice(e.target.value)}
                          className={`${inputCls} pl-11 text-lg font-semibold`}
                        />
                      </div>
                    </div>

                    {/* Add-ons */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-white">Add-ons</p>
                          <p className="text-xs text-slate-500">Optional extras customers can add</p>
                        </div>
                        <button
                          type="button"
                          onClick={addAddOn}
                          className="flex items-center gap-1.5 bg-indigo-500/10 hover:bg-indigo-500/20
                            text-indigo-400 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add Option
                        </button>
                      </div>

                      <AnimatePresence>
                        {addOns.map((addOn, index) => (
                          <motion.div
                            key={addOn.id}
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="flex items-center gap-3 bg-slate-900 border border-slate-700 rounded-lg p-3">
                              <span className="text-xs text-slate-500 w-5 shrink-0">
                                {index + 1}.
                              </span>
                              <input
                                type="text"
                                placeholder="e.g. Extra Vacuuming"
                                value={addOn.name}
                                onChange={(e) => updateAddOn(addOn.id, 'name', e.target.value)}
                                className="flex-1 bg-transparent border-none text-sm text-white placeholder:text-slate-500
                                  focus:outline-none focus:ring-0"
                              />
                              <div className="flex items-center gap-1 shrink-0 bg-slate-800 rounded-md px-2 py-1">
                                <span className="text-emerald-400 text-sm font-medium">+$</span>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  placeholder="10"
                                  value={addOn.price}
                                  onChange={(e) => updateAddOn(addOn.id, 'price', e.target.value)}
                                  className="w-16 bg-transparent border-none text-sm text-white placeholder:text-slate-500
                                    focus:outline-none focus:ring-0 text-right"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => removeAddOn(addOn.id)}
                                className="text-slate-500 hover:text-red-400 transition-colors p-1"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>

                      {addOns.length === 0 && (
                        <p className="text-xs text-slate-500 text-center py-4 border border-dashed border-slate-700 rounded-lg">
                          No add-ons yet. Click &ldquo;Add Option&rdquo; to create upsells.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Intake Questions */}
                  <div className="bg-slate-800 border border-white/10 rounded-xl p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-white">Intake Questions</p>
                        <p className="text-xs text-slate-500">Info you need before starting</p>
                      </div>
                      <button
                        type="button"
                        onClick={addIntakeQuestion}
                        className="flex items-center gap-1.5 bg-slate-700 hover:bg-slate-600
                          text-slate-300 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Question
                      </button>
                    </div>

                    <AnimatePresence>
                      {intakeQuestions.map((q, idx) => (
                        <motion.div
                          key={q.id}
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="flex items-center gap-3 bg-slate-900 border border-slate-700 rounded-lg p-3">
                            <span className="text-xs text-slate-500 w-5 shrink-0">
                              Q{idx + 1}
                            </span>
                            <input
                              type="text"
                              placeholder="e.g. What dorm are you in?"
                              value={q.question}
                              onChange={(e) => updateIntakeQuestion(q.id, e.target.value)}
                              className="flex-1 bg-transparent border-none text-sm text-white placeholder:text-slate-500
                                focus:outline-none focus:ring-0"
                            />
                            <button
                              type="button"
                              onClick={() => removeIntakeQuestion(q.id)}
                              className="text-slate-500 hover:text-red-400 transition-colors p-1"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>

                    {intakeQuestions.length === 0 && (
                      <p className="text-xs text-slate-500 text-center py-4 border border-dashed border-slate-700 rounded-lg">
                        No questions yet. These help you prepare for the job.
                      </p>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between mt-6">
              {currentStep > 1 ? (
                <button
                  type="button"
                  onClick={prevStep}
                  className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Back
                </button>
              ) : (
                <div />
              )}

              {currentStep < 3 ? (
                <button
                  type="button"
                  onClick={nextStep}
                  disabled={currentStep === 1 && !isStep1Valid}
                  className="flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50
                    disabled:cursor-not-allowed text-white font-medium px-6 py-2.5 rounded-lg transition-all"
                >
                  Continue
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!isStep3Valid}
                  className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50
                    disabled:cursor-not-allowed text-white font-semibold px-8 py-3 rounded-lg
                    shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all"
                >
                  <Check className="w-4 h-4" />
                  Publish Service
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Live Preview Section */}
        <div className="hidden lg:block">
          <div className="sticky top-24">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-slate-400">Live Feed Preview</h3>
                <span className="text-xs text-slate-500">How customers will see it</span>
              </div>

              {/* Phone Mockup */}
              <div className="relative mx-auto w-[280px]">
                {/* Phone frame */}
                <div className="relative bg-slate-950 rounded-[2.5rem] p-2 shadow-2xl">
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-6 bg-slate-950 rounded-b-2xl" />
                  
                  {/* Screen */}
                  <div className="relative bg-black rounded-[2rem] overflow-hidden aspect-[9/16]">
                    {/* Video/Image Background */}
                    <div className="absolute inset-0">
                      {mediaPreviewUrl ? (
                        isVideo ? (
                          <video
                            src={mediaPreviewUrl}
                            className="w-full h-full object-cover"
                            autoPlay
                            loop
                            muted
                            playsInline
                          />
                        ) : (
                          <img
                            src={mediaPreviewUrl}
                            alt="Preview"
                            className="w-full h-full object-cover"
                          />
                        )
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 flex items-center justify-center">
                          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-xl font-bold text-white">
                            {title ? title.charAt(0).toUpperCase() : '?'}
                          </div>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />
                    </div>

                    {/* Play button overlay */}
                    {!mediaPreviewUrl && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center">
                          <Play className="w-5 h-5 text-white ml-0.5" fill="currentColor" />
                        </div>
                      </div>
                    )}

                    {/* Interaction buttons */}
                    <div className="absolute right-2 bottom-24 flex flex-col items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center">
                        <Heart className="w-4 h-4 text-white" />
                      </div>
                      <div className="w-8 h-8 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center">
                        <MessageCircle className="w-4 h-4 text-white" />
                      </div>
                      <div className="w-8 h-8 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center">
                        <Share2 className="w-4 h-4 text-white" />
                      </div>
                      <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center shadow-[0_0_10px_rgba(99,102,241,0.5)]">
                        <span className="text-white text-xs font-bold">$</span>
                      </div>
                    </div>

                    {/* Info card */}
                    <div className="absolute bottom-2 left-2 right-10 p-3 bg-white/10 backdrop-blur-xl border border-white/10 rounded-xl">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="text-[10px] font-medium text-white">Your Name</span>
                        <ShieldCheck className="w-3 h-3 text-indigo-400" />
                        <span className="text-[8px] text-slate-400">🎓 Your University</span>
                      </div>
                      <h4 className="text-xs font-semibold text-white leading-tight line-clamp-1">
                        {title || 'Service Title'}
                      </h4>
                      <p className="text-[10px] text-slate-300 line-clamp-1 mt-0.5">
                        {description || 'Your service description will appear here...'}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-sm font-bold text-emerald-400">
                          ${basePriceNum > 0 ? basePriceNum.toFixed(0) : '0'}
                        </span>
                        <span className="text-[8px] bg-indigo-500 text-white px-2 py-0.5 rounded font-medium">
                          Book Now
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tips */}
              <div className="bg-slate-800/50 border border-white/5 rounded-lg p-4 mt-6">
                <h4 className="text-xs font-medium text-slate-400 mb-2">💡 Tips for success</h4>
                <ul className="space-y-1.5 text-xs text-slate-500">
                  <li>• Videos get 3x more bookings than images</li>
                  <li>• Keep titles short and descriptive</li>
                  <li>• Competitive pricing attracts first customers</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

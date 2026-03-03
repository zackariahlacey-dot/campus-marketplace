'use client'

import { useRef, useState, useEffect } from 'react'
import { motion } from 'framer-motion'

export const categories = [
  { id: 'all', emoji: '✨', label: 'All' },
  { id: 'tech', emoji: '💻', label: 'Tech Support' },
  { id: 'beauty', emoji: '✂️', label: 'Hair & Beauty' },
  { id: 'auto', emoji: '🚗', label: 'Auto Care' },
  { id: 'tutoring', emoji: '📚', label: 'Tutoring' },
  { id: 'cleaning', emoji: '🧹', label: 'Dorm Cleaning' },
  { id: 'photo', emoji: '📸', label: 'Photography' },
  { id: 'design', emoji: '🎨', label: 'Design' },
  { id: 'music', emoji: '🎸', label: 'Music Lessons' },
]

type CategoryBarProps = {
  activeCategory: string
  onCategoryChange: (categoryId: string) => void
}

export default function CategoryBar({ activeCategory, onCategoryChange }: CategoryBarProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map())
  const [pillStyle, setPillStyle] = useState({ left: 0, width: 0 })
  const [isReady, setIsReady] = useState(false)

  // Update pill position when active category changes
  useEffect(() => {
    const updatePillPosition = () => {
      const container = containerRef.current
      const activeButton = buttonRefs.current.get(activeCategory)

      if (container && activeButton) {
        const containerRect = container.getBoundingClientRect()
        const buttonRect = activeButton.getBoundingClientRect()

        setPillStyle({
          left: buttonRect.left - containerRect.left + container.scrollLeft,
          width: buttonRect.width,
        })
        setIsReady(true)
      }
    }

    updatePillPosition()

    // Also update on resize
    window.addEventListener('resize', updatePillPosition)
    return () => window.removeEventListener('resize', updatePillPosition)
  }, [activeCategory])

  // Scroll active category into view
  useEffect(() => {
    const activeButton = buttonRefs.current.get(activeCategory)
    if (activeButton && containerRef.current) {
      const container = containerRef.current
      const buttonRect = activeButton.getBoundingClientRect()
      const containerRect = container.getBoundingClientRect()

      // Check if button is out of view
      if (buttonRect.left < containerRect.left + 40) {
        container.scrollTo({
          left: container.scrollLeft - (containerRect.left - buttonRect.left + 40),
          behavior: 'smooth',
        })
      } else if (buttonRect.right > containerRect.right - 40) {
        container.scrollTo({
          left: container.scrollLeft + (buttonRect.right - containerRect.right + 40),
          behavior: 'smooth',
        })
      }
    }
  }, [activeCategory])

  const setButtonRef = (id: string) => (el: HTMLButtonElement | null) => {
    if (el) {
      buttonRefs.current.set(id, el)
    }
  }

  return (
    <div className="relative">
      {/* Scrollable container */}
      <div
        ref={containerRef}
        className="relative flex gap-2 overflow-x-auto py-2 px-1 -mx-1 scroll-smooth scrollbar-hide"
        style={{
          maskImage: 'linear-gradient(to right, transparent 0%, black 3%, black 97%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 3%, black 97%, transparent 100%)',
        }}
      >
        {/* Animated pill indicator */}
        <motion.div
          className={`absolute top-2 h-[calc(100%-16px)] rounded-full
            bg-indigo-500/15 border border-indigo-500
            shadow-[0_0_15px_rgba(99,102,241,0.4)]
            pointer-events-none z-0
            ${isReady ? 'opacity-100' : 'opacity-0'}`}
          initial={false}
          animate={{
            left: pillStyle.left,
            width: pillStyle.width,
          }}
          transition={{
            type: 'spring',
            stiffness: 400,
            damping: 30,
          }}
        />

        {categories.map((cat) => {
          const isActive = activeCategory === cat.id

          return (
            <motion.button
              key={cat.id}
              ref={setButtonRef(cat.id)}
              type="button"
              onClick={() => onCategoryChange(cat.id)}
              className={`relative z-10 shrink-0 flex items-center gap-2 rounded-full px-4 py-2.5
                text-sm font-medium cursor-pointer
                transition-colors duration-200
                ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-400 hover:text-white bg-slate-800/50 border border-slate-700/50 hover:border-slate-600'
                }`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <motion.span
                className="transition-all duration-200"
                animate={{
                  scale: isActive ? 1.15 : 1,
                  filter: isActive ? 'drop-shadow(0 0 6px rgba(99,102,241,0.8))' : 'none',
                }}
              >
                {cat.emoji}
              </motion.span>
              <span>{cat.label}</span>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}

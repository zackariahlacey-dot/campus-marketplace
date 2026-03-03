'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  User, 
  ChevronDown, 
  ArrowRightLeft, 
  LogOut,
  Calendar,
  ShoppingBag,
  Settings,
} from 'lucide-react'
import { signOut } from '@/app/(auth)/login/actions'

type Mode = 'student' | 'edupreneur'

const menuItems = [
  { href: '/bookings', label: 'My Bookings', icon: Calendar },
  { href: '/purchases', label: 'Purchases', icon: ShoppingBag },
  { href: '/settings', label: 'Settings', icon: Settings },
]

export default function UserDropdown({
  email,
  currentMode,
}: {
  email: string | undefined
  currentMode: Mode
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const switchTo = currentMode === 'student' ? '/dashboard' : '/feed'
  const switchLabel =
    currentMode === 'student' ? 'Switch to Edupreneur' : 'Switch to Student'

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 px-3 py-2 rounded-full
          bg-slate-800/50 border border-white/5 text-sm text-white
          hover:bg-slate-800 hover:border-white/10 transition-all duration-200"
      >
        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600
          flex items-center justify-center">
          <User size={12} className="text-white" />
        </div>
        <ChevronDown
          size={14}
          className={`text-slate-400 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-56 rounded-xl bg-slate-800/95 backdrop-blur-xl 
              border border-white/10 shadow-2xl py-2 z-50 overflow-hidden"
          >
            {/* User info header */}
            <div className="px-4 py-3 border-b border-white/5">
              <p className="text-xs text-slate-500 uppercase tracking-wider">Signed in as</p>
              <p className="text-sm text-white font-medium truncate mt-0.5">
                {email || 'User'}
              </p>
            </div>

            {/* Menu items */}
            <div className="py-1">
              {menuItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-300
                    hover:bg-white/5 hover:text-white transition-colors"
                >
                  <item.icon size={16} className="text-slate-500" />
                  {item.label}
                </Link>
              ))}
            </div>

            {/* Divider */}
            <div className="border-t border-white/5 my-1" />

            {/* Switch mode */}
            <Link
              href={switchTo}
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-300
                hover:bg-indigo-500/10 hover:text-indigo-400 transition-colors"
            >
              <ArrowRightLeft size={16} className="text-slate-500" />
              {switchLabel}
            </Link>

            {/* Divider */}
            <div className="border-t border-white/5 my-1" />

            {/* Sign out */}
            <form action={signOut}>
              <button
                type="submit"
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-300
                  hover:bg-red-500/10 hover:text-red-400 transition-colors"
              >
                <LogOut size={16} className="text-slate-500" />
                Sign out
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

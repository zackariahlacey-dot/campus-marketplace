'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard,
  Video,
  Wallet,
  Calendar,
  Menu,
  X,
} from 'lucide-react'

const NAV_ITEMS = [
  { href: '/edupreneur/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/edupreneur/services/new', label: 'Service Studio', icon: Video },
  { href: '/edupreneur/ledger', label: 'Ledger', icon: Wallet },
  { href: '/edupreneur/calendar', label: 'Calendar', icon: Calendar },
] as const

type EdupreneurSidebarProps = {
  children: React.ReactNode
}

export default function EdupreneurSidebar({ children }: EdupreneurSidebarProps) {
  const pathname = usePathname()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false)
  }, [pathname])

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileMenuOpen])

  const isActive = (href: string) => {
    if (href === '/edupreneur/dashboard') {
      return pathname === '/edupreneur/dashboard' || pathname === '/edupreneur'
    }
    return pathname.startsWith(href)
  }

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-56 border-r border-white/10 flex-col gap-1 p-4 shrink-0 bg-slate-900/50">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3 px-3">
          Workspace
        </p>
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(href)
          return (
            <Link
              key={href}
              href={href}
              className={`relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
                transition-all duration-150
                ${active 
                  ? 'bg-indigo-500/10 text-white border-l-2 border-indigo-500 ml-0 pl-[10px]' 
                  : 'text-slate-400 hover:bg-white/5 hover:text-white border-l-2 border-transparent'
                }`}
            >
              <Icon 
                size={18} 
                className={active ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-300'} 
              />
              {label}
              {active && (
                <motion.div
                  layoutId="sidebar-active"
                  className="absolute inset-0 bg-indigo-500/10 rounded-lg -z-10"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
            </Link>
          )
        })}
      </aside>

      {/* Mobile Hamburger Button */}
      <button
        type="button"
        onClick={() => setMobileMenuOpen(true)}
        className="md:hidden fixed top-3 left-4 z-50 w-10 h-10 rounded-xl bg-slate-800/90 
          border border-white/10 flex items-center justify-center
          hover:bg-slate-700 transition-colors backdrop-blur-sm"
        aria-label="Open menu"
      >
        <Menu className="w-5 h-5 text-white" />
      </button>

      {/* Mobile Slide-out Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="md:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            />

            {/* Drawer */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="md:hidden fixed top-0 left-0 bottom-0 w-72 bg-slate-900 border-r border-white/10 z-50
                flex flex-col"
            >
              {/* Drawer Header */}
              <div className="flex items-center justify-between p-4 border-b border-white/10">
                <Link href="/edupreneur/dashboard" onClick={() => setMobileMenuOpen(false)}>
                  <Image
                    src="/LOGO1.png"
                    alt="Edupreneur"
                    width={140}
                    height={35}
                    className="h-8 w-auto"
                  />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center
                    hover:bg-slate-700 transition-colors"
                  aria-label="Close menu"
                >
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>

              {/* Navigation */}
              <nav className="flex-1 p-4 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3 px-3">
                  Workspace
                </p>
                {NAV_ITEMS.map(({ href, label, icon: Icon }, index) => {
                  const active = isActive(href)
                  return (
                    <motion.div
                      key={href}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <Link
                        href={href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium
                          transition-all duration-150
                          ${active 
                            ? 'bg-indigo-500/10 text-white border-l-2 border-indigo-500' 
                            : 'text-slate-400 hover:bg-white/5 hover:text-white border-l-2 border-transparent'
                          }`}
                      >
                        <Icon 
                          size={20} 
                          className={active ? 'text-indigo-400' : 'text-slate-500'} 
                        />
                        {label}
                      </Link>
                    </motion.div>
                  )
                })}
              </nav>

              {/* Drawer Footer */}
              <div className="p-4 border-t border-white/10">
                <div className="bg-gradient-to-r from-indigo-500/10 to-purple-500/10 rounded-xl p-4
                  border border-indigo-500/20">
                  <p className="text-xs font-semibold text-indigo-300 mb-1">Pro Tip</p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Create a video for your service to get 3x more bookings!
                  </p>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Page Content */}
      {children}
    </>
  )
}

export function MobileBottomNav() {
  const pathname = usePathname()

  const isActive = (href: string) => {
    if (href === '/edupreneur/dashboard') {
      return pathname === '/edupreneur/dashboard' || pathname === '/edupreneur'
    }
    return pathname.startsWith(href)
  }

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-slate-900/95 backdrop-blur-xl 
      border-t border-white/10 flex items-center justify-around py-2 z-40 safe-area-pb">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = isActive(href)
        return (
          <Link
            key={href}
            href={href}
            className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg transition-all
              ${active 
                ? 'text-indigo-400' 
                : 'text-slate-500 hover:text-slate-300'
              }`}
          >
            <div className="relative">
              <Icon size={20} strokeWidth={active ? 2.5 : 2} />
              {active && (
                <motion.div
                  layoutId="mobile-nav-indicator"
                  className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full 
                    bg-indigo-400 shadow-[0_0_8px_rgba(99,102,241,0.8)]"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
            </div>
            <span className={`text-[10px] font-medium ${active ? 'text-indigo-400' : ''}`}>
              {label}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}

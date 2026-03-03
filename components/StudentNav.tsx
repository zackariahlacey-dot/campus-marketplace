'use client'

import { useRef, useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion } from 'framer-motion'

const navLinks = [
  { href: '/feed', label: 'Feed' },
  { href: '/search', label: 'Services' },
  { href: '/marketplace', label: 'Marketplace' },
]

const mobileNavLinks = [
  { href: '/feed', label: 'Feed' },
  { href: '/search', label: 'Services' },
  { href: '/marketplace', label: 'Market' },
  { href: '/messages', label: 'Inbox' },
]

export function DesktopNav() {
  const pathname = usePathname()
  const navRef = useRef<HTMLElement>(null)
  const [pillStyle, setPillStyle] = useState({ left: 0, width: 0 })
  const [isReady, setIsReady] = useState(false)

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/')

  const activeIndex = navLinks.findIndex((link) => isActive(link.href))

  useEffect(() => {
    const updatePill = () => {
      if (!navRef.current) return

      const links = navRef.current.querySelectorAll('a')
      const activeLink = links[activeIndex]

      if (activeLink) {
        const navRect = navRef.current.getBoundingClientRect()
        const linkRect = activeLink.getBoundingClientRect()

        setPillStyle({
          left: linkRect.left - navRect.left,
          width: linkRect.width,
        })
        setIsReady(true)
      }
    }

    updatePill()
    window.addEventListener('resize', updatePill)

    return () => window.removeEventListener('resize', updatePill)
  }, [activeIndex])

  return (
    <nav
      ref={navRef}
      className="hidden sm:flex items-center gap-1 text-sm relative"
    >
      {/* Floating pill indicator with indigo glow */}
      {activeIndex >= 0 && (
        <motion.div
          className={`absolute top-0 bottom-0 bg-indigo-500/10 border border-indigo-500/30 rounded-full
            shadow-[0_0_15px_rgba(99,102,241,0.25)]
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
      )}

      {navLinks.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={`relative z-10 px-5 py-2 rounded-full transition-all duration-200
            tracking-wide text-[13px] font-medium uppercase ${
            isActive(link.href)
              ? 'text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.3)]'
              : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  )
}

export function MobileNav() {
  const pathname = usePathname()

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/')

  return (
    <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-40
      flex items-center justify-around 
      bg-slate-900/95 backdrop-blur-xl border-t border-white/5 
      py-3 px-2">
      {mobileNavLinks.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={`flex flex-col items-center gap-1.5 px-4 py-1.5 rounded-xl
            transition-all duration-200 text-[11px] font-semibold tracking-wide ${
            isActive(link.href)
              ? 'text-white bg-indigo-500/10'
              : 'text-slate-500'
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full transition-all duration-200 ${
            isActive(link.href) 
              ? 'bg-indigo-400 shadow-[0_0_8px_rgba(99,102,241,0.8)]' 
              : 'bg-transparent'
          }`} />
          {link.label}
        </Link>
      ))}
    </nav>
  )
}

export default function StudentNav() {
  return <DesktopNav />
}

import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import UserDropdown from '@/components/UserDropdown'
import StudentNav, { MobileNav } from '@/components/StudentNav'
import LocationToggle from '@/components/LocationToggle'
import MessagesIcon from '@/components/MessagesIcon'
import TransitionWrapper from '@/components/TransitionWrapper'
import { LocationProvider } from '@/contexts/LocationContext'

export const metadata: Metadata = {
  title: 'Student Hub | Edupreneur',
  description: 'Browse campus services and connect with peers',
}

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const universityName = user.user_metadata?.university_name || 'UVM'

  return (
    <LocationProvider userUniversity={universityName}>
      <div className="min-h-screen bg-slate-900 text-white flex flex-col">

        {/* Top Navigation - Premium Glassmorphism */}
        <header className="sticky top-0 z-50 border-b border-white/5 bg-slate-900/80 backdrop-blur-xl">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">

            {/* Left: Logo */}
            <Link href="/feed" className="shrink-0">
              <Image
                src="/LOGO1.png"
                alt="Edupreneur"
                width={140}
                height={35}
                className="h-8 sm:h-9 w-auto"
                priority
              />
            </Link>

            {/* Center: Main Nav (Desktop) */}
            <div className="hidden sm:flex flex-1 justify-center">
              <StudentNav />
            </div>

            {/* Right: Utilities */}
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Location Toggle - Desktop only */}
              <div className="hidden lg:block">
                <LocationToggle />
              </div>

              {/* Messages Icon */}
              <MessagesIcon />

              {/* User Dropdown */}
              <UserDropdown email={user.email} currentMode="student" />
            </div>

          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto pb-20 sm:pb-0">
          <div className="max-w-5xl mx-auto px-4 py-6">
            <TransitionWrapper>
              {children}
            </TransitionWrapper>
          </div>
        </main>

        {/* Mobile Bottom Nav */}
        <MobileNav />

      </div>
    </LocationProvider>
  )
}

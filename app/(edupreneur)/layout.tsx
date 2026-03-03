import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import UserDropdown from '@/components/UserDropdown'
import EdupreneurSidebar, { MobileBottomNav } from '@/components/EdupreneurSidebar'

export const metadata: Metadata = {
  title: 'Workspace | Edupreneur',
  description: 'Manage your student business',
}

export default async function EdupreneurLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col">

      {/* Desktop Header */}
      <header className="hidden md:flex border-b border-white/10 px-6 py-3 items-center justify-between shrink-0
        bg-slate-900/80 backdrop-blur-xl sticky top-0 z-40">
        <Link href="/edupreneur/dashboard" className="shrink-0">
          <Image
            src="/LOGO1.png"
            alt="Edupreneur"
            width={160}
            height={40}
            className="h-10 w-auto"
            priority
          />
        </Link>
        <UserDropdown email={user.email} currentMode="edupreneur" />
      </header>

      {/* Mobile Header */}
      <header className="md:hidden flex border-b border-white/10 px-4 py-3 items-center justify-between shrink-0
        bg-slate-900/95 backdrop-blur-xl sticky top-0 z-30">
        {/* Spacer for hamburger menu */}
        <div className="w-10" />
        <Link href="/edupreneur/dashboard" className="shrink-0">
          <Image
            src="/LOGO1.png"
            alt="Edupreneur"
            width={140}
            height={35}
            className="h-8 w-auto"
          />
        </Link>
        <UserDropdown email={user.email} currentMode="edupreneur" />
      </header>

      <div className="flex flex-1 overflow-hidden">
        <EdupreneurSidebar>
          {/* Page Content */}
          <main className="flex-1 overflow-auto p-6 pb-24 md:pb-6">
            {children}
          </main>
        </EdupreneurSidebar>
      </div>

      {/* Mobile Bottom Nav */}
      <MobileBottomNav />

    </div>
  )
}

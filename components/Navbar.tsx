import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import { signOut } from '@/app/(auth)/login/actions'

export default async function Navbar() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return (
    <header className="border-b px-6 py-3 flex items-center justify-between gap-4">
      <Link href="/feed" className="font-semibold text-base shrink-0">
        StudentBiz
      </Link>

      <nav className="flex items-center gap-6 text-sm">
        <Link href="/feed" className="hover:underline">
          Feed
        </Link>
        <Link href="/marketplace" className="hover:underline">
          Marketplace
        </Link>
        <Link href="/dashboard" className="hover:underline">
          Dashboard
        </Link>
      </nav>

      <div className="flex items-center gap-3 text-sm shrink-0">
        {user && (
          <span className="text-xs text-gray-500 hidden sm:block truncate max-w-[180px]">
            {user.email}
          </span>
        )}
        <form action={signOut}>
          <button
            type="submit"
            className="border rounded px-3 py-1 text-xs hover:bg-gray-50"
          >
            Sign out
          </button>
        </form>
      </div>
    </header>
  )
}

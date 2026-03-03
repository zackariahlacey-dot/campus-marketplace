import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Sign In | Edupreneur',
  description: 'Access your student business platform',
}

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <main className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      {children}
    </main>
  )
}

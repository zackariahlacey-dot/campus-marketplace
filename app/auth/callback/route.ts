import { NextResponse } from 'next/server'
import { exchangeCodeForSession } from '@/actions/auth'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/feed'

  if (code) {
    const result = await exchangeCodeForSession(code)
    if (!result.error) {
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  // Email confirmation failed — redirect to login with error hint
  return NextResponse.redirect(`${origin}/login?error=email_confirmation_failed`)
}

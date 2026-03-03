'use server'

import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'

export type FormState = {
  error: string | null
  success: boolean
  message?: string
}

// ─── Sign Out ─────────────────────────────────────────────────────────────────

export async function signOut(): Promise<void> {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}

// ─── Login ────────────────────────────────────────────────────────────────────

export async function login(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const email    = (formData.get('email')    as string).trim()
  const password =  formData.get('password') as string

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) return { error: error.message, success: false }

  redirect('/feed')
}

// ─── Signup ───────────────────────────────────────────────────────────────────

export async function signup(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const email      = (formData.get('email')      as string).trim().toLowerCase()
  const password   =  formData.get('password')   as string
  const firstName  = (formData.get('firstName')  as string ?? '').trim()
  const lastName   = (formData.get('lastName')   as string ?? '').trim()
  const university = (formData.get('university') as string ?? '').trim()

  // ── Validate names ──────────────────────────────────────────────────────────
  if (!firstName || !lastName) {
    return { error: 'Please enter your first and last name.', success: false }
  }

  // ── .edu gate — checked before any Supabase call ────────────────────────────
  if (!email.endsWith('.edu')) {
    return { error: 'Only valid college .edu emails are allowed', success: false }
  }

  // ── Password length ─────────────────────────────────────────────────────────
  if (password.length < 8) {
    return { error: 'Password must be at least 8 characters.', success: false }
  }

  const fullName = `${firstName} ${lastName}`
  const supabase = await createClient()

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // Stored as raw_user_meta_data on the auth.users row.
      // A database trigger can sync these into a public.profiles row.
      data: {
        full_name:       fullName,
        university_name: university || null,
      },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/auth/callback`,
    },
  })

  if (error) return { error: error.message, success: false }

  // Redirect to the personalised welcome screen.
  // URL-encode the university name so spaces and special chars survive the query string.
  redirect(`/welcome?college=${encodeURIComponent(university || 'Your University')}`)
}

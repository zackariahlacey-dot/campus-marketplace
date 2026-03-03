'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import type { ActionState } from '@/types'

// ─── Validation Helpers ───────────────────────────────────────────────────────

function isEduEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase()
  return normalized.endsWith('.edu')
}

function extractFormString(formData: FormData, key: string): string {
  const value = formData.get(key)
  if (typeof value !== 'string') return ''
  return value.trim()
}

// ─── Sign Up ──────────────────────────────────────────────────────────────────

export async function signUp(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const email = extractFormString(formData, 'email')
  const password = extractFormString(formData, 'password')
  const fullName = extractFormString(formData, 'fullName')

  // .edu gate — must be validated before any Supabase call
  if (!isEduEmail(email)) {
    return {
      error: 'Registration requires a valid .edu email address.',
      success: false,
    }
  }

  if (password.length < 8) {
    return {
      error: 'Password must be at least 8 characters.',
      success: false,
    }
  }

  const supabase = await createClient()

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName || null,
      },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
    },
  })

  if (error) {
    return { error: error.message, success: false }
  }

  return {
    error: null,
    success: true,
    message:
      'Account created! Check your .edu inbox to confirm your email before signing in.',
  }
}

// ─── Sign In ──────────────────────────────────────────────────────────────────

export async function signIn(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const email = extractFormString(formData, 'email')
  const password = extractFormString(formData, 'password')

  if (!isEduEmail(email)) {
    return {
      error: 'Only .edu email addresses are permitted.',
      success: false,
    }
  }

  const supabase = await createClient()

  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    return { error: error.message, success: false }
  }

  redirect('/feed')
}

// ─── Sign Out ─────────────────────────────────────────────────────────────────

export async function signOut(): Promise<void> {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}

// ─── Auth Callback (email confirmation) ──────────────────────────────────────

export async function exchangeCodeForSession(code: string): Promise<ActionState> {
  const supabase = await createClient()

  const { error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    return { error: error.message, success: false }
  }

  return { error: null, success: true }
}

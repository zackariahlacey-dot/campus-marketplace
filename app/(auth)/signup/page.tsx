'use client'

import { useActionState } from 'react'
import { signUp } from '@/actions/auth'
import type { ActionState } from '@/types'
import Link from 'next/link'

const initialState: ActionState = { error: null, success: false }

export default function SignUpPage() {
  const [state, formAction, isPending] = useActionState(signUp, initialState)

  if (state.success) {
    return (
      <div className="w-full max-w-md space-y-4">
        <h1 className="text-2xl font-bold">Check your inbox</h1>
        <p className="text-sm text-gray-600">{state.message}</p>
        <Link href="/login" className="text-sm underline">
          Back to sign in
        </Link>
      </div>
    )
  }

  return (
    <div className="w-full max-w-md space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Create your account</h1>
        <p className="text-sm text-gray-500 mt-1">
          A valid <strong>.edu</strong> email address is required.
        </p>
      </div>

      <form action={formAction} className="space-y-4">
        <div className="space-y-1">
          <label htmlFor="fullName" className="block text-sm font-medium">
            Full Name
          </label>
          <input
            id="fullName"
            name="fullName"
            type="text"
            autoComplete="name"
            required
            className="w-full border rounded px-3 py-2 text-sm"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="email" className="block text-sm font-medium">
            University Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@university.edu"
            required
            className="w-full border rounded px-3 py-2 text-sm"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="password" className="block text-sm font-medium">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            className="w-full border rounded px-3 py-2 text-sm"
          />
          <p className="text-xs text-gray-400">Minimum 8 characters</p>
        </div>

        {state.error && (
          <p role="alert" className="text-sm text-red-600 border border-red-200 rounded px-3 py-2">
            {state.error}
          </p>
        )}

        <button
          type="submit"
          disabled={isPending}
          className="w-full border rounded px-4 py-2 text-sm font-medium disabled:opacity-50"
        >
          {isPending ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <p className="text-sm text-center">
        Already have an account?{' '}
        <Link href="/login" className="underline">
          Sign in
        </Link>
      </p>
    </div>
  )
}

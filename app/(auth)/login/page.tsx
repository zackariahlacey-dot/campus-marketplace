'use client'

import { useActionState, useState } from 'react'
import Image from 'next/image'
import { Eye, EyeOff, ShieldCheck, School } from 'lucide-react'
import { login, signup, type FormState } from './actions'

type Mode = 'login' | 'signup'

const INITIAL_STATE: FormState = { error: null, success: false }

// ─── University domain extractor ──────────────────────────────────────────────
// "student@ohio-state.edu" → "Ohio State"   "student@mit.edu" → "MIT"

function extractUniversity(email: string): string {
  const match = email.match(/@([^@]+)\.edu$/i)
  if (!match) return ''
  return match[1]
    .split(/[.\-_]/)
    .map((part) =>
      part.length <= 4
        ? part.toUpperCase()
        : part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()
    )
    .join(' ')
}

// ─── Password strength ────────────────────────────────────────────────────────

function getPasswordStrength(pw: string): 0 | 1 | 2 | 3 {
  if (pw.length === 0) return 0
  if (pw.length < 6)   return 1
  let score = 1
  if (pw.length >= 10) score++
  if (/[A-Z]/.test(pw) && (/[0-9]/.test(pw) || /[^A-Za-z0-9]/.test(pw))) score++
  return Math.min(3, score) as 0 | 1 | 2 | 3
}

const STRENGTH_META = [
  { label: 'Weak',   bar: 'bg-red-400',     text: 'text-red-400'     },
  { label: 'Fair',   bar: 'bg-amber-400',   text: 'text-amber-400'   },
  { label: 'Strong', bar: 'bg-emerald-400', text: 'text-emerald-400' },
] as const

// ─── Spinner ──────────────────────────────────────────────────────────────────

function Spinner() {
  return (
    <svg
      className="animate-spin h-4 w-4 text-white"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )
}

// ─── Shared submit button ─────────────────────────────────────────────────────

function SubmitButton({
  label,
  pending,
  disabled,
}: {
  label: string
  pending: boolean
  disabled?: boolean
}) {
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="w-full bg-indigo-500 hover:bg-indigo-600 text-white font-bold py-3 rounded-lg
        transition-all duration-150
        hover:scale-[1.02] active:scale-[0.98] disabled:scale-100
        shadow-[0_0_15px_rgba(99,102,241,0.4)]
        disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {pending ? (
        <span className="flex items-center justify-center gap-2">
          <Spinner />
          Processing…
        </span>
      ) : label}
    </button>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function LoginPage() {
  // mode
  const [mode, setMode] = useState<Mode>('login')

  // name fields (signup only)
  const [firstName, setFirstName] = useState('')
  const [lastName,  setLastName]  = useState('')

  // controlled email / passwords
  const [email,     setEmail]     = useState('')
  const [password,  setPassword]  = useState('')
  const [confirmPw, setConfirmPw] = useState('')

  // eye toggles
  const [showPw,        setShowPw]        = useState(false)
  const [showConfirmPw, setShowConfirmPw] = useState(false)

  // which input is focused (for label colour)
  const [focusedField, setFocusedField] = useState<string | null>(null)

  // card shake
  const [shake, setShake] = useState(false)

  // server action state
  const [loginState,  loginAction,  loginPending]  = useActionState(login,  INITIAL_STATE)
  const [signupState, signupAction, signupPending] = useActionState(signup, INITIAL_STATE)

  // ── derived ────────────────────────────────────────────────────────────────

  const isLogin    = mode === 'login'
  const state      = isLogin ? loginState  : signupState
  const formAction = isLogin ? loginAction : signupAction
  const isPending  = isLogin ? loginPending : signupPending

  const isEduEmail       = /^[^\s@]+@[^\s@]+\.edu$/i.test(email.trim())
  const detectedUniversity = isEduEmail ? extractUniversity(email.trim()) : ''

  // confirm + button only appear once .edu email is confirmed
  const showSignupExtras = !isLogin && isEduEmail

  const hasMismatch    = !!confirmPw && password !== confirmPw
  const passwordsMatch = !confirmPw  || password === confirmPw
  const pwStrength     = getPasswordStrength(password)

  // All signup fields must be filled for the Create Account button to enable
  const signupIncomplete =
    !firstName.trim() || !lastName.trim() || hasMismatch || !confirmPw

  // ── helpers ───────────────────────────────────────────────────────────────

  function triggerShake() {
    setShake(true)
    setTimeout(() => setShake(false), 600)
  }

  function handleModeChange(next: Mode) {
    setMode(next)
    setFirstName('')
    setLastName('')
    setPassword('')
    setConfirmPw('')
    setShowPw(false)
    setShowConfirmPw(false)
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (isLogin) return
    if (!isEduEmail || !passwordsMatch || !firstName.trim() || !lastName.trim()) {
      e.preventDefault()
      triggerShake()
    }
  }

  // label turns indigo while focused
  function labelCls(field: string) {
    return `block text-sm font-medium transition-colors duration-200 ${
      focusedField === field ? 'text-indigo-400' : 'text-slate-300'
    }`
  }

  // base input style — border is composed per-field
  // ring-offset-slate-900 matches input bg so the offset gap blends in
  const base =
    'w-full bg-slate-900 text-white rounded-lg px-4 py-2.5 text-sm ' +
    'placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 ' +
    'focus:ring-offset-2 focus:ring-offset-slate-900 ' +
    'focus:border-transparent transition-all duration-200 border'

  // ── render ────────────────────────────────────────────────────────────────

  return (
    <div className="w-full max-w-md">

      {/* ── Card ── */}
      <div
        className={`bg-slate-800 border border-white/10 rounded-2xl shadow-xl p-8 space-y-6 ${
          shake ? 'animate-shake' : ''
        }`}
      >

        {/* Header */}
        <div>
          <Image
            src="/LOGO1.png"
            alt="Edupreneur"
            width={180}
            height={45}
            className="h-11 w-auto mb-6"
            priority
          />
          <p className="text-sm text-slate-400">
            A .edu email address is required to access the platform.
          </p>
        </div>

        {/* Mode toggle */}
        <div className="flex bg-slate-900 border border-slate-700 rounded-lg p-1">
          {(['login', 'signup'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => handleModeChange(m)}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-all duration-200 ${
                mode === m ? 'bg-indigo-500 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              {m === 'login' ? 'Sign In' : 'Sign Up'}
            </button>
          ))}
        </div>

        {/* Signup success banner */}
        {signupState.success && signupState.message && (
          <div role="status" className="bg-indigo-500/10 border border-indigo-500/30 rounded-lg px-4 py-3 space-y-1">
            <p className="text-sm font-semibold text-indigo-300">Check your inbox</p>
            <p className="text-xs text-slate-400">{signupState.message}</p>
          </div>
        )}

        {/* ── Form ── */}
        {/* px-1 -mx-1 creates internal gutter for focus rings without affecting card padding */}
        <form action={formAction} onSubmit={handleSubmit} className="space-y-5 px-1 -mx-1">

          {/* ── Name row — slides in on signup mode ── */}
          <div
            className={`grid transition-all duration-500 ease-in-out ${
              !isLogin ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            {/* p-1 -m-1 gives focus rings room to breathe without affecting layout */}
            <div className="overflow-hidden p-1 -m-1">
              {/* pb-4 creates the visual gap to the email field below */}
              <div className="grid grid-cols-2 gap-3 pb-4">

                {/* First Name */}
                <div className="space-y-1.5">
                  <label htmlFor="firstName" className={labelCls('firstName')}>
                    First Name
                  </label>
                  <input
                    id="firstName"
                    name="firstName"
                    type="text"
                    autoComplete="given-name"
                    placeholder="Alex"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    onFocus={() => setFocusedField('firstName')}
                    onBlur={() => setFocusedField(null)}
                    required={!isLogin}
                    className={`${base} border-slate-700`}
                  />
                </div>

                {/* Last Name */}
                <div className="space-y-1.5">
                  <label htmlFor="lastName" className={labelCls('lastName')}>
                    Last Name
                  </label>
                  <input
                    id="lastName"
                    name="lastName"
                    type="text"
                    autoComplete="family-name"
                    placeholder="Rivera"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    onFocus={() => setFocusedField('lastName')}
                    onBlur={() => setFocusedField(null)}
                    required={!isLogin}
                    className={`${base} border-slate-700`}
                  />
                </div>

              </div>
            </div>
          </div>

          {/* ── Email ── */}
          <div className="space-y-1.5">
            <label htmlFor="email" className={labelCls('email')}>University Email</label>
            <div className="relative">
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@university.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
                required
                className={`${base} pr-10 ${isEduEmail ? 'border-emerald-500/50' : 'border-slate-700'}`}
              />
              {/* ShieldCheck — fades in on valid .edu */}
              <span
                className={`absolute right-3 top-1/2 -translate-y-1/2 text-emerald-400 pointer-events-none
                  transition-all duration-300 ${isEduEmail ? 'opacity-100 scale-100' : 'opacity-0 scale-75'}`}
                aria-hidden={!isEduEmail}
              >
                <ShieldCheck size={16} />
              </span>
            </div>

            {/* University detection badge — signup only */}
            <div
              className={`transition-all duration-400 overflow-hidden ${
                !isLogin && isEduEmail ? 'max-h-10 opacity-100' : 'max-h-0 opacity-0'
              }`}
            >
              <div className="flex items-center gap-1.5 bg-indigo-500/20 text-indigo-400 text-xs
                px-2.5 py-1.5 rounded-md mt-1.5 w-fit">
                <School size={12} aria-hidden="true" />
                <span>{detectedUniversity}</span>
              </div>
            </div>

            {/* Amber nudge — signup + not yet .edu */}
            {!isLogin && email && !isEduEmail && (
              <p className="text-xs text-amber-400">Enter a .edu email to unlock sign-up</p>
            )}

            {/* Pass detected university to the server action */}
            <input type="hidden" name="university" value={detectedUniversity} />
          </div>

          {/* ── Password ── */}
          <div className="space-y-1.5">
            <label htmlFor="password" className={labelCls('password')}>Password</label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPw ? 'text' : 'password'}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                minLength={isLogin ? undefined : 8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
                required
                className={`${base} pr-10 border-slate-700`}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                tabIndex={-1}
                aria-label={showPw ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors duration-150"
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            {/* Strength meter — signup only, fades in while typing */}
            <div
              className={`transition-all duration-300 overflow-hidden ${
                !isLogin && password ? 'max-h-12 opacity-100' : 'max-h-0 opacity-0'
              }`}
            >
              <div className="flex gap-1.5 mt-2">
                {[1, 2, 3].map((lvl) => (
                  <div
                    key={lvl}
                    className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                      pwStrength >= lvl ? STRENGTH_META[lvl - 1].bar : 'bg-slate-700'
                    }`}
                  />
                ))}
              </div>
              {pwStrength > 0 && (
                <p className={`text-xs mt-1.5 ${STRENGTH_META[pwStrength - 1].text}`}>
                  {STRENGTH_META[pwStrength - 1].label} password
                </p>
              )}
            </div>
          </div>

          {/* ── Signup extras: Confirm Password + Create Account ── */}
          {/* Grid-rows 0fr→1fr keeps the height transition clean without max-h guessing */}
          <div
            className={`grid transition-all duration-500 ease-in-out ${
              showSignupExtras ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            {/* p-1 -m-1 gives focus rings room to breathe without affecting layout */}
            <div className="overflow-hidden p-1 -m-1">
              <div className="space-y-5 pt-1">

                {/* Confirm Password */}
                <div className="space-y-1.5">
                  <label htmlFor="confirmPw" className={labelCls('confirmPw')}>
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      id="confirmPw"
                      name="confirmPassword"
                      type={showConfirmPw ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPw}
                      onChange={(e) => setConfirmPw(e.target.value)}
                      onFocus={() => setFocusedField('confirmPw')}
                      onBlur={() => setFocusedField(null)}
                      required={showSignupExtras}
                      className={`${base} pr-10 ${
                        hasMismatch
                          ? 'border-red-500/60 focus:ring-red-500 focus:ring-offset-slate-900'
                          : confirmPw && passwordsMatch
                            ? 'border-emerald-500/50 focus:ring-emerald-500 focus:ring-offset-slate-900'
                            : 'border-slate-700'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPw((v) => !v)}
                      tabIndex={-1}
                      aria-label={showConfirmPw ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors duration-150"
                    >
                      {showConfirmPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {hasMismatch && (
                    <p className="text-xs text-red-400">Passwords do not match</p>
                  )}
                </div>

                {/* Server error (signup) */}
                {state.error && (
                  <div role="alert" className="bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3 text-sm text-red-400">
                    {state.error}
                  </div>
                )}

                {/* Create Account — disabled until all fields are valid */}
                <SubmitButton
                  label="Create Account"
                  pending={isPending}
                  disabled={signupIncomplete}
                />

              </div>
            </div>
          </div>

          {/* ── Login: error + Sign In ── */}
          {isLogin && (
            <>
              {state.error && (
                <div role="alert" className="bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3 text-sm text-red-400">
                  {state.error}
                </div>
              )}
              <SubmitButton label="Sign In" pending={isPending} />
            </>
          )}

        </form>
      </div>
    </div>
  )
}

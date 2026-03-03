'use client'

import { useState, useTransition } from 'react'
import { Check, Loader2 } from 'lucide-react'
import { createBooking } from './actions'
import type { AddOn, IntakeQuestion, IntakeResponse } from '@/types'

type BookingFormProps = {
  serviceId: string
  sellerId: string
  basePriceCents: number
  addOns: AddOn[]
  intakeQuestions: IntakeQuestion[]
}

export default function BookingForm({
  serviceId,
  sellerId,
  basePriceCents,
  addOns,
  intakeQuestions,
}: BookingFormProps) {
  const [selectedAddOns, setSelectedAddOns] = useState<Set<number>>(new Set())
  const [intakeAnswers, setIntakeAnswers] = useState<Record<number, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const toggleAddOn = (index: number) => {
    setSelectedAddOns((prev) => {
      const next = new Set(prev)
      if (next.has(index)) {
        next.delete(index)
      } else {
        next.add(index)
      }
      return next
    })
  }

  const updateAnswer = (index: number, value: string) => {
    setIntakeAnswers((prev) => ({ ...prev, [index]: value }))
  }

  const addOnsTotal = Array.from(selectedAddOns).reduce(
    (sum, idx) => sum + (addOns[idx]?.price_cents ?? 0),
    0
  )

  const totalCents = basePriceCents + addOnsTotal

  const requiredQuestionsFilled = intakeQuestions
    .filter((q) => q.required)
    .every((_, idx) => intakeAnswers[idx]?.trim())

  const canSubmit = requiredQuestionsFilled && !isPending

  const handleSubmit = () => {
    setError(null)

    const selectedAddOnsList: AddOn[] = Array.from(selectedAddOns).map(
      (idx) => addOns[idx]
    )

    const responses: IntakeResponse[] = intakeQuestions.map((q, idx) => ({
      question: q.question,
      answer: intakeAnswers[idx] || '',
    }))

    startTransition(async () => {
      const result = await createBooking(
        serviceId,
        sellerId,
        basePriceCents,
        selectedAddOnsList,
        totalCents,
        responses
      )
      if (result.error) {
        setError(result.error)
      }
    })
  }

  return (
    <div className="space-y-6">
      {/* ── Pricing Calculator ── */}
      <div className="bg-slate-800 border border-white/5 rounded-2xl p-6 space-y-5">
        <h2 className="text-lg font-semibold text-white">Pricing</h2>

        {/* Base Price */}
        <div className="flex items-center justify-between py-3 border-b border-white/5">
          <span className="text-slate-300">Base Price</span>
          <span className="text-lg font-bold text-white">
            ${(basePriceCents / 100).toFixed(2)}
          </span>
        </div>

        {/* Add-ons */}
        {addOns.length > 0 && (
          <div className="space-y-3">
            <p className="text-sm font-medium text-slate-400">Add-ons (optional)</p>
            {addOns.map((addOn, idx) => (
              <label
                key={idx}
                className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all ${
                  selectedAddOns.has(idx)
                    ? 'bg-indigo-500/20 border border-indigo-500/40'
                    : 'bg-slate-900/50 border border-slate-700 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${
                      selectedAddOns.has(idx)
                        ? 'bg-indigo-500'
                        : 'bg-slate-700 border border-slate-600'
                    }`}
                  >
                    {selectedAddOns.has(idx) && (
                      <Check className="w-3 h-3 text-white" />
                    )}
                  </div>
                  <span className="text-sm text-white">{addOn.name}</span>
                </div>
                <span className="text-sm font-medium text-emerald-400">
                  +${(addOn.price_cents / 100).toFixed(2)}
                </span>
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={selectedAddOns.has(idx)}
                  onChange={() => toggleAddOn(idx)}
                />
              </label>
            ))}
          </div>
        )}

        {/* Total */}
        <div className="flex items-center justify-between pt-4 border-t border-white/10">
          <span className="text-lg font-semibold text-white">Total</span>
          <span className="text-2xl font-bold text-emerald-400">
            ${(totalCents / 100).toFixed(2)}
          </span>
        </div>
      </div>

      {/* ── Intake Form ── */}
      {intakeQuestions.length > 0 && (
        <div className="bg-slate-800 border border-white/5 rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Questions from the Seller
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Please answer these to help them prepare for your booking.
            </p>
          </div>

          <div className="space-y-4">
            {intakeQuestions.map((q, idx) => (
              <div key={idx} className="space-y-2">
                <label
                  htmlFor={`intake-${idx}`}
                  className="block text-sm font-medium text-slate-300"
                >
                  {q.question}
                  {q.required && (
                    <span className="text-red-400 ml-1">*</span>
                  )}
                </label>
                <input
                  id={`intake-${idx}`}
                  type="text"
                  value={intakeAnswers[idx] || ''}
                  onChange={(e) => updateAnswer(idx, e.target.value)}
                  placeholder="Your answer..."
                  required={q.required}
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg
                    px-4 py-3 text-sm placeholder:text-slate-500
                    focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent
                    transition-all"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Error Message ── */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* ── Confirm Booking Button ── */}
      <button
        type="button"
        onClick={handleSubmit}
        disabled={!canSubmit}
        className="w-full bg-indigo-500 hover:bg-indigo-600 text-white font-bold
          py-5 rounded-xl transition-all duration-150
          shadow-[0_0_25px_rgba(99,102,241,0.5)]
          hover:shadow-[0_0_35px_rgba(99,102,241,0.6)]
          hover:scale-[1.02] active:scale-[0.98]
          disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100
          disabled:shadow-none
          text-lg"
      >
        {isPending ? (
          <span className="flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            Processing...
          </span>
        ) : (
          `Confirm Booking — $${(totalCents / 100).toFixed(2)}`
        )}
      </button>

      <p className="text-xs text-slate-500 text-center">
        By confirming, you agree to the seller's terms. You won't be charged until
        they accept your booking.
      </p>
    </div>
  )
}

'use server'

import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import type { AddOn, IntakeResponse } from '@/types'

export type BookingState = {
  error: string | null
  success: boolean
}

export async function createBooking(
  serviceId: string,
  sellerId: string,
  basePriceCents: number,
  selectedAddOns: AddOn[],
  totalCents: number,
  intakeResponses: IntakeResponse[]
): Promise<BookingState> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'You must be logged in to book a service.', success: false }
  }

  const { error } = await supabase.from('bookings').insert({
    service_id: serviceId,
    buyer_id: user.id,
    seller_id: sellerId,
    base_price_cents: basePriceCents,
    add_ons_selected: selectedAddOns.length > 0 ? selectedAddOns : null,
    total_cents: totalCents,
    intake_responses: intakeResponses.length > 0 ? intakeResponses : null,
    status: 'pending',
  })

  if (error) {
    return { error: error.message, success: false }
  }

  redirect('/bookings?success=true')
}

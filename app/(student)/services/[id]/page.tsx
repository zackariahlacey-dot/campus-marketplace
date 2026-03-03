import { notFound } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import ServiceStorefront from './ServiceStorefront'

type ServiceData = {
  id: string
  title: string
  description: string | null
  category: string | null
  price_cents: number
  hero_image_url: string | null
  hero_video_url: string | null
  add_ons: { name: string; price_cents: number }[] | null
  intake_questions: { question: string; required: boolean }[] | null
  profiles: {
    id: string
    full_name: string | null
    university: string | null
    avatar_url: string | null
    bio: string | null
  } | null
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data: service, error } = await supabase
    .from('services')
    .select(`
      id,
      title,
      description,
      category,
      price_cents,
      hero_image_url,
      hero_video_url,
      add_ons,
      intake_questions,
      profiles:seller_id (
        id,
        full_name,
        university,
        avatar_url,
        bio
      )
    `)
    .eq('id', id)
    .eq('is_active', true)
    .single()

  if (error || !service) {
    notFound()
  }

  const typedService = service as ServiceData

  return (
    <ServiceStorefront
      service={{
        id: typedService.id,
        title: typedService.title,
        description: typedService.description,
        category: typedService.category,
        price_cents: typedService.price_cents,
        hero_image_url: typedService.hero_image_url,
        hero_video_url: typedService.hero_video_url,
        add_ons: typedService.add_ons,
        intake_questions: typedService.intake_questions,
        seller: typedService.profiles,
      }}
    />
  )
}

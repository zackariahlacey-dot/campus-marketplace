'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'

type ConversationContext = {
  type: 'item' | 'service'
  id: string
  title: string
}

type StartConversationOptions = {
  onSuccess?: () => void
  onError?: (error: Error) => void
}

export function useStartConversation() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [showToast, setShowToast] = useState(false)

  const startConversation = async (
    sellerId: string,
    context?: ConversationContext,
    options?: StartConversationOptions
  ) => {
    if (loading) return
    setLoading(true)

    try {
      const supabase = createClient()
      
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }

      // Don't allow messaging yourself
      if (user.id === sellerId) {
        setLoading(false)
        return
      }

      // Check if conversation already exists between these users
      const { data: existingConvo } = await supabase
        .from('conversations')
        .select('id')
        .or(
          `and(participant_1.eq.${user.id},participant_2.eq.${sellerId}),and(participant_1.eq.${sellerId},participant_2.eq.${user.id})`
        )
        .maybeSingle()

      if (existingConvo) {
        // Conversation exists, redirect to it
        router.push(`/messages/${existingConvo.id}`)
        return
      }

      // Create new conversation
      const { data: newConvo, error } = await supabase
        .from('conversations')
        .insert({
          participant_1: user.id,
          participant_2: sellerId,
          last_message: context 
            ? `Started conversation about: ${context.title}`
            : null,
          last_message_at: new Date().toISOString(),
        })
        .select('id')
        .single()

      if (error) {
        console.error('Error creating conversation:', error)
        options?.onError?.(new Error(error.message))
        setLoading(false)
        return
      }

      // Send an initial message with context
      if (context) {
        await supabase.from('messages').insert({
          conversation_id: newConvo.id,
          sender_id: user.id,
          content: `Hi! I'm interested in your ${context.type === 'item' ? 'listing' : 'service'}: "${context.title}"`,
        })
      }

      // Show toast and trigger callback
      setShowToast(true)
      options?.onSuccess?.()

      // Redirect after brief delay to show toast
      setTimeout(() => {
        router.push(`/messages/${newConvo.id}`)
      }, 500)
    } catch (err) {
      console.error('Error starting conversation:', err)
      options?.onError?.(err as Error)
      setLoading(false)
    }
  }

  const dismissToast = () => setShowToast(false)

  return { startConversation, loading, showToast, dismissToast }
}

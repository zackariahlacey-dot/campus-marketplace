'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { MessageSquare } from 'lucide-react'
import { createClient } from '@/utils/supabase/client'

export default function MessagesIcon() {
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    async function fetchUnreadCount() {
      const supabase = createClient()
      
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Get all conversations for this user
      const { data: conversations } = await supabase
        .from('conversations')
        .select('id')
        .or(`participant_1.eq.${user.id},participant_2.eq.${user.id}`)

      if (!conversations || conversations.length === 0) return

      const conversationIds = conversations.map((c) => c.id)

      // Count unread messages not sent by current user
      const { count } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .in('conversation_id', conversationIds)
        .eq('is_read', false)
        .neq('sender_id', user.id)

      setUnreadCount(count || 0)
    }

    fetchUnreadCount()

    // Set up realtime subscription for new messages
    const supabase = createClient()
    const channel = supabase
      .channel('unread-messages')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        () => {
          fetchUnreadCount()
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
        },
        () => {
          fetchUnreadCount()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  return (
    <Link
      href="/messages"
      className="relative p-2.5 rounded-xl bg-slate-800/60 border border-white/10
        hover:bg-slate-700/80 hover:border-white/20 transition-all duration-200
        group"
    >
      <MessageSquare 
        size={20} 
        className="text-slate-300 group-hover:text-white transition-colors" 
        strokeWidth={2}
      />
      
      {/* Unread indicator - glowing red dot */}
      {unreadCount > 0 && (
        <span className="absolute -top-1 -right-1 flex items-center justify-center
          min-w-[20px] h-[20px] px-1 rounded-full
          bg-red-500 text-white text-[10px] font-bold
          shadow-[0_0_12px_rgba(239,68,68,0.7)]
          animate-pulse">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </Link>
  )
}

'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageSquare, Search, ShoppingBag, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { createClient } from '@/utils/supabase/client'
import type { Conversation, Profile } from '@/types'

type ConversationWithPartner = Conversation & {
  partner: Profile | null
  unread_count: number
}

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'now'
  if (diffMins < 60) return `${diffMins}m`
  if (diffHours < 24) return `${diffHours}h`
  if (diffDays < 7) return `${diffDays}d`
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function ConversationSkeleton() {
  return (
    <div className="flex items-center gap-3 p-4 animate-pulse">
      <div className="w-12 h-12 rounded-full bg-slate-700/50" />
      <div className="flex-1 space-y-2">
        <div className="h-4 bg-slate-700/50 rounded w-24" />
        <div className="h-3 bg-slate-700/50 rounded w-40" />
      </div>
      <div className="h-3 bg-slate-700/50 rounded w-8" />
    </div>
  )
}

function EmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-20 px-6 text-center"
    >
      {/* Illustration */}
      <div className="relative mb-8">
        {/* Decorative rings */}
        <div className="absolute inset-0 -m-8">
          <div className="absolute inset-0 rounded-full border border-indigo-500/20 animate-ping" style={{ animationDuration: '3s' }} />
          <div className="absolute inset-4 rounded-full border border-indigo-500/10" />
        </div>
        
        {/* Main icon container */}
        <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-indigo-500/20 to-purple-500/20 
          flex items-center justify-center border border-white/10">
          <MessageSquare className="w-10 h-10 text-indigo-400" />
          
          {/* Floating sparkles */}
          <motion.div
            className="absolute -top-1 -right-1"
            animate={{ y: [-2, 2, -2], rotate: [0, 10, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <Sparkles className="w-5 h-5 text-amber-400" />
          </motion.div>
        </div>
      </div>

      <h2 className="text-xl font-bold text-white mb-2">No messages yet</h2>
      <p className="text-slate-400 text-sm max-w-xs mb-8 leading-relaxed">
        Start a conversation from the Marketplace or when booking a Service!
      </p>

      {/* CTAs */}
      <div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm">
        <Link
          href="/marketplace"
          className="flex-1 flex items-center justify-center gap-2 bg-slate-800 border border-white/10
            text-white font-medium py-3 px-4 rounded-xl
            hover:bg-slate-700 hover:border-white/20 transition-all"
        >
          <ShoppingBag className="w-4 h-4" />
          Browse Marketplace
        </Link>
        <Link
          href="/search"
          className="flex-1 flex items-center justify-center gap-2 bg-indigo-500 
            text-white font-medium py-3 px-4 rounded-xl
            hover:bg-indigo-600 transition-all
            shadow-[0_0_15px_rgba(99,102,241,0.3)]"
        >
          <Search className="w-4 h-4" />
          Explore Services
        </Link>
      </div>
    </motion.div>
  )
}

export default function InboxPage() {
  const [conversations, setConversations] = useState<ConversationWithPartner[]>([])
  const [loading, setLoading] = useState(true)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    async function fetchConversations() {
      const supabase = createClient()
      
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setLoading(false)
        return
      }
      setCurrentUserId(user.id)

      const { data: convos, error } = await supabase
        .from('conversations')
        .select('*')
        .or(`participant_1.eq.${user.id},participant_2.eq.${user.id}`)
        .order('last_message_at', { ascending: false, nullsFirst: false })

      if (error || !convos) {
        console.error('Error fetching conversations:', error)
        setLoading(false)
        return
      }

      const conversationsWithPartners: ConversationWithPartner[] = await Promise.all(
        convos.map(async (convo) => {
          const partnerId = convo.participant_1 === user.id 
            ? convo.participant_2 
            : convo.participant_1

          const { data: partner } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', partnerId)
            .single()

          const { count } = await supabase
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('conversation_id', convo.id)
            .eq('is_read', false)
            .neq('sender_id', user.id)

          return {
            ...convo,
            partner,
            unread_count: count || 0,
          }
        })
      )

      setConversations(conversationsWithPartners)
      setLoading(false)
    }

    fetchConversations()
  }, [])

  const filteredConversations = conversations.filter((convo) => {
    if (!searchQuery.trim()) return true
    const name = convo.partner?.full_name?.toLowerCase() || ''
    const message = convo.last_message?.toLowerCase() || ''
    const query = searchQuery.toLowerCase()
    return name.includes(query) || message.includes(query)
  })

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white tracking-tight">Messages</h1>
        {conversations.length > 0 && (
          <span className="text-xs text-slate-500">
            {conversations.filter((c) => c.unread_count > 0).length} unread
          </span>
        )}
      </div>

      {/* Search */}
      {conversations.length > 0 && (
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-800/50 border border-white/5 text-white rounded-xl pl-11 pr-4 py-3 text-sm
              placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50
              focus:border-transparent transition-all"
          />
        </div>
      )}

      {/* Conversation List */}
      <div className="bg-slate-800/50 border border-white/5 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="divide-y divide-white/5">
            {[...Array(4)].map((_, i) => (
              <ConversationSkeleton key={i} />
            ))}
          </div>
        ) : conversations.length === 0 ? (
          <EmptyState />
        ) : filteredConversations.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-slate-500 text-sm">No conversations match "{searchQuery}"</p>
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            <div className="divide-y divide-white/5">
              {filteredConversations.map((convo, index) => (
                <motion.div
                  key={convo.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Link
                    href={`/messages/${convo.id}`}
                    className="flex items-center gap-3 p-4 hover:bg-slate-700/30 transition-colors group"
                  >
                    {/* Avatar */}
                    <div className="relative">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600
                        flex items-center justify-center text-white font-semibold text-sm
                        ring-2 ring-slate-800 group-hover:ring-slate-700 transition-all">
                        {convo.partner?.avatar_url ? (
                          <img
                            src={convo.partner.avatar_url}
                            alt={convo.partner.full_name || 'User'}
                            className="w-full h-full rounded-full object-cover"
                          />
                        ) : (
                          convo.partner?.full_name?.charAt(0)?.toUpperCase() || '?'
                        )}
                      </div>
                      
                      {/* Online indicator (placeholder) */}
                      <div className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 
                        border-2 border-slate-800 group-hover:border-slate-700" />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`font-medium truncate ${
                          convo.unread_count > 0 ? 'text-white' : 'text-slate-300'
                        }`}>
                          {convo.partner?.full_name || 'Unknown User'}
                        </span>
                        {convo.partner?.university && (
                          <span className="text-xs text-slate-500 hidden sm:inline">
                            • {convo.partner.university}
                          </span>
                        )}
                      </div>
                      <p className={`text-sm truncate mt-0.5 ${
                        convo.unread_count > 0 ? 'text-slate-300 font-medium' : 'text-slate-500'
                      }`}>
                        {convo.last_message || 'No messages yet'}
                      </p>
                    </div>

                    {/* Meta */}
                    <div className="flex flex-col items-end gap-1.5">
                      <span className="text-xs text-slate-500">
                        {convo.last_message_at ? formatTimeAgo(convo.last_message_at) : ''}
                      </span>
                      
                      {/* Unread indicator */}
                      {convo.unread_count > 0 && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="min-w-[20px] h-5 px-1.5 rounded-full bg-indigo-500 
                            flex items-center justify-center"
                        >
                          <span className="text-xs font-bold text-white">
                            {convo.unread_count > 9 ? '9+' : convo.unread_count}
                          </span>
                        </motion.div>
                      )}
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </AnimatePresence>
        )}
      </div>

      {/* Quick tip */}
      {conversations.length > 0 && (
        <p className="text-center text-xs text-slate-500">
          Tap a conversation to view messages
        </p>
      )}
    </div>
  )
}

'use client'

import { useEffect, useState, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, Send, Circle, ExternalLink, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { createClient } from '@/utils/supabase/client'
import type { Message, Profile, Conversation } from '@/types'

type MessageWithSender = Message & {
  sender?: Profile
}

type ConversationContext = {
  type: 'item' | 'service' | null
  id: string | null
  title: string | null
}

function formatTime(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleTimeString('en-US', { 
    hour: 'numeric', 
    minute: '2-digit',
    hour12: true 
  })
}

function formatDateDivider(dateString: string): string {
  const date = new Date(dateString)
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  if (date.toDateString() === today.toDateString()) return 'Today'
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday'
  
  return date.toLocaleDateString('en-US', { 
    weekday: 'long',
    month: 'short', 
    day: 'numeric' 
  })
}

function shouldShowDateDivider(currentMsg: Message, prevMsg: Message | null): boolean {
  if (!prevMsg) return true
  const currentDate = new Date(currentMsg.created_at).toDateString()
  const prevDate = new Date(prevMsg.created_at).toDateString()
  return currentDate !== prevDate
}

export default function ChatPage() {
  const params = useParams()
  const router = useRouter()
  const conversationId = params.id as string
  
  const [messages, setMessages] = useState<MessageWithSender[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [partner, setPartner] = useState<Profile | null>(null)
  const [conversation, setConversation] = useState<Conversation | null>(null)
  const [context, setContext] = useState<ConversationContext>({ type: null, id: null, title: null })
  const [isOnline] = useState(true) // Placeholder for actual presence
  
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior })
  }

  useEffect(() => {
    const supabase = createClient()

    async function fetchChatData() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }
      setCurrentUserId(user.id)

      // Fetch conversation
      const { data: convo, error: convoError } = await supabase
        .from('conversations')
        .select('*')
        .eq('id', conversationId)
        .single()

      if (convoError || !convo) {
        console.error('Conversation not found:', convoError)
        router.push('/messages')
        return
      }
      setConversation(convo)

      // Fetch partner profile
      const partnerId = convo.participant_1 === user.id 
        ? convo.participant_2 
        : convo.participant_1

      const { data: partnerProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', partnerId)
        .single()

      setPartner(partnerProfile)

      // Fetch messages
      const { data: msgs, error: msgsError } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true })

      if (msgsError) {
        console.error('Error fetching messages:', msgsError)
      } else {
        setMessages(msgs || [])
      }

      // Mark messages as read
      await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('conversation_id', conversationId)
        .neq('sender_id', user.id)
        .eq('is_read', false)

      setLoading(false)
      setTimeout(() => scrollToBottom('auto'), 100)
    }

    fetchChatData()

    // Realtime subscription
    const channel = supabase
      .channel(`messages:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        async (payload) => {
          const newMsg = payload.new as Message
          
          // Avoid duplicates
          setMessages((prev) => {
            if (prev.some((m) => m.id === newMsg.id)) return prev
            return [...prev, newMsg]
          })

          // Mark as read if not from current user
          if (newMsg.sender_id !== currentUserId) {
            await supabase
              .from('messages')
              .update({ is_read: true })
              .eq('id', newMsg.id)
          }

          setTimeout(() => scrollToBottom(), 100)
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [conversationId, router, currentUserId])

  const handleSend = async () => {
    if (!newMessage.trim() || !currentUserId || sending) return

    const messageContent = newMessage.trim()
    setNewMessage('')
    setSending(true)

    const supabase = createClient()

    const { error } = await supabase.from('messages').insert({
      conversation_id: conversationId,
      sender_id: currentUserId,
      content: messageContent,
    })

    if (error) {
      console.error('Error sending message:', error)
      setNewMessage(messageContent) // Restore message on error
    } else {
      // Update conversation's last_message
      await supabase
        .from('conversations')
        .update({
          last_message: messageContent,
          last_message_at: new Date().toISOString(),
        })
        .eq('id', conversationId)
    }

    setSending(false)
    inputRef.current?.focus()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-[calc(100vh-60px)] max-w-2xl mx-auto">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-slate-900/95 backdrop-blur-md border-b border-white/5 px-4 py-3">
        <div className="flex items-center gap-3">
          {/* Back button */}
          <Link
            href="/messages"
            className="p-2 -ml-2 rounded-full hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-slate-400" />
          </Link>

          {/* Avatar */}
          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600
              flex items-center justify-center text-white font-semibold text-sm">
              {partner?.avatar_url ? (
                <img
                  src={partner.avatar_url}
                  alt={partner.full_name || 'User'}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                partner?.full_name?.charAt(0)?.toUpperCase() || '?'
              )}
            </div>
            {isOnline && (
              <div className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 
                border-2 border-slate-900" />
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <h2 className="font-semibold text-white truncate">
              {partner?.full_name || 'Unknown User'}
            </h2>
            <div className="flex items-center gap-1.5 text-xs">
              {isOnline ? (
                <>
                  <Circle className="w-2 h-2 fill-emerald-500 text-emerald-500" />
                  <span className="text-emerald-400">Online</span>
                </>
              ) : (
                <span className="text-slate-500">Offline</span>
              )}
              {partner?.university && (
                <span className="text-slate-500">• {partner.university}</span>
              )}
            </div>
          </div>

          {/* Context link */}
          {context.type && context.id && (
            <Link
              href={context.type === 'item' ? `/marketplace/${context.id}` : `/services/${context.id}`}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 border border-white/10
                rounded-full text-xs text-slate-300 hover:text-white hover:border-white/20 transition-all"
            >
              <span className="truncate max-w-[100px]">{context.title || 'View Item'}</span>
              <ExternalLink className="w-3 h-3 flex-shrink-0" />
            </Link>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
        <AnimatePresence initial={false}>
          {messages.map((message, index) => {
            const isOwn = message.sender_id === currentUserId
            const prevMessage = index > 0 ? messages[index - 1] : null
            const showDate = shouldShowDateDivider(message, prevMessage)
            const showAvatar = !isOwn && (
              !messages[index + 1] || 
              messages[index + 1].sender_id !== message.sender_id
            )

            return (
              <div key={message.id}>
                {/* Date divider */}
                {showDate && (
                  <div className="flex items-center justify-center my-4">
                    <span className="px-3 py-1 bg-slate-800/50 rounded-full text-xs text-slate-500">
                      {formatDateDivider(message.created_at)}
                    </span>
                  </div>
                )}

                {/* Message bubble */}
                <motion.div
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ 
                    type: 'spring',
                    damping: 25,
                    stiffness: 300,
                  }}
                  className={`flex items-end gap-2 ${isOwn ? 'justify-end' : 'justify-start'}`}
                >
                  {/* Partner avatar (only on last message in group) */}
                  {!isOwn && (
                    <div className={`w-6 h-6 rounded-full flex-shrink-0 ${showAvatar ? '' : 'invisible'}`}>
                      {showAvatar && (
                        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600
                          flex items-center justify-center text-white text-[10px] font-semibold">
                          {partner?.avatar_url ? (
                            <img
                              src={partner.avatar_url}
                              alt=""
                              className="w-full h-full rounded-full object-cover"
                            />
                          ) : (
                            partner?.full_name?.charAt(0)?.toUpperCase() || '?'
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div
                    className={`max-w-[75%] px-4 py-2.5 rounded-2xl ${
                      isOwn
                        ? 'bg-indigo-600 text-white rounded-br-md'
                        : 'bg-slate-800 text-white rounded-bl-md'
                    }`}
                  >
                    <p className="text-sm leading-relaxed break-words">{message.content}</p>
                    <p className={`text-[10px] mt-1 ${
                      isOwn ? 'text-indigo-200' : 'text-slate-500'
                    }`}>
                      {formatTime(message.created_at)}
                    </p>
                  </div>
                </motion.div>
              </div>
            )
          })}
        </AnimatePresence>

        {/* Empty state */}
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center py-12">
            <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mb-4">
              <Send className="w-6 h-6 text-slate-600" />
            </div>
            <p className="text-slate-400 text-sm">No messages yet</p>
            <p className="text-slate-500 text-xs mt-1">Say hello to start the conversation!</p>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input bar */}
      <div className="sticky bottom-0 bg-slate-900/95 backdrop-blur-md border-t border-white/5 p-4">
        <div className="flex items-center gap-3">
          <input
            ref={inputRef}
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            className="flex-1 bg-slate-800 border border-white/5 text-white rounded-full px-5 py-3
              text-sm placeholder:text-slate-500
              focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-transparent
              transition-all"
          />
          <motion.button
            onClick={handleSend}
            disabled={!newMessage.trim() || sending}
            className="w-12 h-12 rounded-full bg-indigo-500 flex items-center justify-center
              disabled:opacity-50 disabled:cursor-not-allowed
              transition-all duration-200"
            whileHover={newMessage.trim() && !sending ? { 
              scale: 1.05,
              boxShadow: '0 0 20px rgba(99, 102, 241, 0.5)',
            } : {}}
            whileTap={newMessage.trim() && !sending ? { scale: 0.95 } : {}}
          >
            {sending ? (
              <Loader2 className="w-5 h-5 text-white animate-spin" />
            ) : (
              <Send className="w-5 h-5 text-white" />
            )}
          </motion.button>
        </div>

        {/* Typing indicator placeholder */}
        <div className="h-4 mt-2">
          {/* Future: Show "{name} is typing..." */}
        </div>
      </div>
    </div>
  )
}

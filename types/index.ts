export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

// ─── Supabase Database Shape ──────────────────────────────────────────────────
// Extend table definitions here as you run migrations.
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          avatar_url: string | null
          bio: string | null
          university: string | null
          stripe_account_id: string | null
          is_seller: boolean
          is_business: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          university?: string | null
          stripe_account_id?: string | null
          is_seller?: boolean
          is_business?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          university?: string | null
          stripe_account_id?: string | null
          is_seller?: boolean
          is_business?: boolean
          updated_at?: string
        }
      }
      posts: {
        Row: {
          id: string
          author_id: string
          caption: string | null
          media_url: string | null
          media_type: 'image' | 'video' | null
          created_at: string
        }
        Insert: {
          id?: string
          author_id: string
          caption?: string | null
          media_url?: string | null
          media_type?: 'image' | 'video' | null
          created_at?: string
        }
        Update: {
          caption?: string | null
          media_url?: string | null
          media_type?: 'image' | 'video' | null
        }
      }
      services: {
        Row: {
          id: string
          seller_id: string
          title: string
          description: string | null
          category: string | null
          price_cents: number
          hero_image_url: string | null
          hero_video_url: string | null
          add_ons: { name: string; price_cents: number }[] | null
          intake_questions: { question: string; required: boolean }[] | null
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          seller_id: string
          title: string
          description?: string | null
          category?: string | null
          price_cents: number
          hero_image_url?: string | null
          hero_video_url?: string | null
          add_ons?: { name: string; price_cents: number }[] | null
          intake_questions?: { question: string; required: boolean }[] | null
          is_active?: boolean
          created_at?: string
        }
        Update: {
          title?: string
          description?: string | null
          category?: string | null
          price_cents?: number
          hero_image_url?: string | null
          hero_video_url?: string | null
          add_ons?: { name: string; price_cents: number }[] | null
          intake_questions?: { question: string; required: boolean }[] | null
          is_active?: boolean
        }
      }
      bookings: {
        Row: {
          id: string
          service_id: string
          buyer_id: string
          seller_id: string
          base_price_cents: number
          add_ons_selected: { name: string; price_cents: number }[] | null
          total_cents: number
          intake_responses: { question: string; answer: string }[] | null
          status: 'pending' | 'confirmed' | 'completed' | 'cancelled'
          scheduled_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          service_id: string
          buyer_id: string
          seller_id: string
          base_price_cents: number
          add_ons_selected?: { name: string; price_cents: number }[] | null
          total_cents: number
          intake_responses?: { question: string; answer: string }[] | null
          status?: 'pending' | 'confirmed' | 'completed' | 'cancelled'
          scheduled_at?: string | null
          created_at?: string
        }
        Update: {
          status?: 'pending' | 'confirmed' | 'completed' | 'cancelled'
          scheduled_at?: string | null
        }
      }
      transactions: {
        Row: {
          id: string
          seller_id: string
          buyer_id: string | null
          service_id: string | null
          amount_cents: number
          type: 'income' | 'expense'
          description: string | null
          receipt_url: string | null
          stripe_payment_intent_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          seller_id: string
          buyer_id?: string | null
          service_id?: string | null
          amount_cents: number
          type: 'income' | 'expense'
          description?: string | null
          receipt_url?: string | null
          stripe_payment_intent_id?: string | null
          created_at?: string
        }
        Update: {
          description?: string | null
          receipt_url?: string | null
        }
      }
      marketplace_items: {
        Row: {
          id: string
          seller_id: string
          title: string
          description: string | null
          category: string | null
          price_cents: number
          condition: 'New' | 'Like New' | 'Good' | 'Fair'
          images: string[] | null
          pickup_location: string | null
          delivery_method: 'local' | 'ship' | 'both'
          shipping_cost_cents: number | null
          is_sold: boolean
          created_at: string
        }
        Insert: {
          id?: string
          seller_id: string
          title: string
          description?: string | null
          category?: string | null
          price_cents: number
          condition?: 'New' | 'Like New' | 'Good' | 'Fair'
          images?: string[] | null
          pickup_location?: string | null
          delivery_method?: 'local' | 'ship' | 'both'
          shipping_cost_cents?: number | null
          is_sold?: boolean
          created_at?: string
        }
        Update: {
          title?: string
          description?: string | null
          category?: string | null
          price_cents?: number
          condition?: 'New' | 'Like New' | 'Good' | 'Fair'
          images?: string[] | null
          pickup_location?: string | null
          delivery_method?: 'local' | 'ship' | 'both'
          shipping_cost_cents?: number | null
          is_sold?: boolean
        }
      }
      marketplace_saves: {
        Row: {
          id: string
          user_id: string
          item_id: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          item_id: string
          created_at?: string
        }
        Update: Record<string, never>
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          type: 'offer' | 'booking' | 'message' | 'system'
          title: string
          message: string
          data: Record<string, unknown> | null
          is_read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          type: 'offer' | 'booking' | 'message' | 'system'
          title: string
          message: string
          data?: Record<string, unknown> | null
          is_read?: boolean
          created_at?: string
        }
        Update: {
          is_read?: boolean
        }
      }
      conversations: {
        Row: {
          id: string
          participant_1: string
          participant_2: string
          last_message: string | null
          last_message_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          participant_1: string
          participant_2: string
          last_message?: string | null
          last_message_at?: string | null
          created_at?: string
        }
        Update: {
          last_message?: string | null
          last_message_at?: string | null
        }
      }
      messages: {
        Row: {
          id: string
          conversation_id: string
          sender_id: string
          content: string
          is_read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          conversation_id: string
          sender_id: string
          content: string
          is_read?: boolean
          created_at?: string
        }
        Update: {
          is_read?: boolean
        }
      }
      offers: {
        Row: {
          id: string
          item_id: string
          buyer_id: string
          seller_id: string
          offer_amount_cents: number
          status: 'pending' | 'accepted' | 'declined' | 'expired'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          item_id: string
          buyer_id: string
          seller_id: string
          offer_amount_cents: number
          status?: 'pending' | 'accepted' | 'declined' | 'expired'
          created_at?: string
          updated_at?: string
        }
        Update: {
          status?: 'pending' | 'accepted' | 'declined' | 'expired'
          updated_at?: string
        }
      }
      reviews: {
        Row: {
          id: string
          service_id: string
          booking_id: string | null
          reviewer_id: string
          seller_id: string
          rating: number
          comment: string | null
          created_at: string
        }
        Insert: {
          id?: string
          service_id: string
          booking_id?: string | null
          reviewer_id: string
          seller_id: string
          rating: number
          comment?: string | null
          created_at?: string
        }
        Update: {
          rating?: number
          comment?: string | null
        }
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}

// ─── Derived helpers ──────────────────────────────────────────────────────────
export type Profile = Database['public']['Tables']['profiles']['Row']
export type Post = Database['public']['Tables']['posts']['Row']
export type Service = Database['public']['Tables']['services']['Row']
export type Transaction = Database['public']['Tables']['transactions']['Row']
export type Booking = Database['public']['Tables']['bookings']['Row']
export type MarketplaceItem = Database['public']['Tables']['marketplace_items']['Row']
export type MarketplaceSave = Database['public']['Tables']['marketplace_saves']['Row']
export type Notification = Database['public']['Tables']['notifications']['Row']
export type Conversation = Database['public']['Tables']['conversations']['Row']
export type Message = Database['public']['Tables']['messages']['Row']
export type Offer = Database['public']['Tables']['offers']['Row']
export type Review = Database['public']['Tables']['reviews']['Row']

// ─── JSONB field types ────────────────────────────────────────────────────────
export type AddOn = { name: string; price_cents: number }
export type IntakeQuestion = { question: string; required: boolean }
export type IntakeResponse = { question: string; answer: string }

// ─── Server Action return type ────────────────────────────────────────────────
export type ActionState = {
  error: string | null
  success: boolean
  message?: string
}

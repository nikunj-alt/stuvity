export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  stuvity: {
    Tables: {
      ai_usage: {
        Row: {
          created_at: string
          id: string
          mode: string | null
          model: string | null
          subject: string | null
          tokens_in: number
          tokens_out: number
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          mode?: string | null
          model?: string | null
          subject?: string | null
          tokens_in?: number
          tokens_out?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          mode?: string | null
          model?: string | null
          subject?: string | null
          tokens_in?: number
          tokens_out?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      announcements: {
        Row: {
          body: string | null
          created_at: string
          id: string
          published: boolean
          title: string
          updated_at: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          published?: boolean
          title: string
          updated_at?: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          published?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      daily_quotes: {
        Row: {
          active: boolean
          author: string | null
          category: string | null
          created_at: string
          id: string
          text: string
          used_on: string | null
        }
        Insert: {
          active?: boolean
          author?: string | null
          category?: string | null
          created_at?: string
          id?: string
          text: string
          used_on?: string | null
        }
        Update: {
          active?: boolean
          author?: string | null
          category?: string | null
          created_at?: string
          id?: string
          text?: string
          used_on?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          class_level: number | null
          created_at: string
          daily_study_time: number | null
          email: string | null
          full_name: string
          id: string
          language: string
          role: string
          stream: string | null
          study_preferences: NonNullable<Json>
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          class_level?: number | null
          created_at?: string
          daily_study_time?: number | null
          email?: string | null
          full_name?: string
          id: string
          language?: string
          role?: string
          stream?: string | null
          study_preferences?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          class_level?: number | null
          created_at?: string
          daily_study_time?: number | null
          email?: string | null
          full_name?: string
          id?: string
          language?: string
          role?: string
          stream?: string | null
          study_preferences?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      resources: {
        Row: {
          chapter: string | null
          class_level: number | null
          created_at: string
          description: string | null
          downloads_count: number
          file_size: number | null
          file_type: string | null
          id: string
          published: boolean
          resource_type: string | null
          storage_path: string | null
          stream: string | null
          subject: string | null
          title: string
          updated_at: string
          uploaded_by: string | null
        }
        Insert: {
          chapter?: string | null
          class_level?: number | null
          created_at?: string
          description?: string | null
          downloads_count?: number
          file_size?: number | null
          file_type?: string | null
          id?: string
          published?: boolean
          resource_type?: string | null
          storage_path?: string | null
          stream?: string | null
          subject?: string | null
          title: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Update: {
          chapter?: string | null
          class_level?: number | null
          created_at?: string
          description?: string | null
          downloads_count?: number
          file_size?: number | null
          file_type?: string | null
          id?: string
          published?: boolean
          resource_type?: string | null
          storage_path?: string | null
          stream?: string | null
          subject?: string | null
          title?: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "resources_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      study_progress: {
        Row: {
          id: string
          progress_date: string
          sessions_completed: number
          sessions_planned: number
          streak: number
          total_minutes: number
          updated_at: string
          user_id: string
        }
        Insert: {
          id?: string
          progress_date: string
          sessions_completed?: number
          sessions_planned?: number
          streak?: number
          total_minutes?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          id?: string
          progress_date?: string
          sessions_completed?: number
          sessions_planned?: number
          streak?: number
          total_minutes?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      study_sessions: {
        Row: {
          chapter: string | null
          completed_at: string | null
          created_at: string
          end_time: string | null
          id: string
          session_date: string
          start_time: string | null
          status: string
          subject: string | null
          target_type: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          chapter?: string | null
          completed_at?: string | null
          created_at?: string
          end_time?: string | null
          id?: string
          session_date: string
          start_time?: string | null
          status?: string
          subject?: string | null
          target_type?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          chapter?: string | null
          completed_at?: string | null
          created_at?: string
          end_time?: string | null
          id?: string
          session_date?: string
          start_time?: string | null
          status?: string
          subject?: string | null
          target_type?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_events: {
        Row: {
          amount: number
          billing_period: string | null
          event_type: string
          id: string
          occurred_at: string
          plan: string
          user_id: string
        }
        Insert: {
          amount?: number
          billing_period?: string | null
          event_type: string
          id?: string
          occurred_at?: string
          plan?: string
          user_id: string
        }
        Update: {
          amount?: number
          billing_period?: string | null
          event_type?: string
          id?: string
          occurred_at?: string
          plan?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          active: boolean
          amount_paid: number
          billing_period: string | null
          created_at: string
          expires_at: string | null
          id: string
          plan: string
          updated_at: string
          user_id: string
        }
        Insert: {
          active?: boolean
          amount_paid?: number
          billing_period?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          plan?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          amount_paid?: number
          billing_period?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          plan?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      support_requests: {
        Row: {
          category: string | null
          created_at: string
          email: string
          id: string
          message: string
          name: string
          status: string
          subject: string | null
          user_id: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          status?: string
          subject?: string | null
          user_id?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          status?: string
          subject?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "support_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      actors: {
        Row: {
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["actor_kind"]
          officiel: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: Database["public"]["Enums"]["actor_kind"]
          officiel?: boolean
        }
        Update: {
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["actor_kind"]
          officiel?: boolean
        }
        Relationships: []
      }
      admin_labels: {
        Row: {
          actor_id: string
          created_at: string
          label: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          created_at?: string
          label: string
        }
        Update: {
          actor_id?: string
          created_at?: string
          label?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_labels_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_notes: {
        Row: {
          actor_id: string
          author_user_id: string | null
          body: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          author_user_id?: string | null
          body: string
          created_at?: string
          id?: string
        }
        Update: {
          actor_id?: string
          author_user_id?: string | null
          body?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_notes_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_notes_author_user_id_fkey"
            columns: ["author_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["actor_id"]
          },
        ]
      }
      admin_tasks: {
        Row: {
          body: string
          created_at: string
          id: string
          moved_at: string
          owner_user_id: string | null
          position: number
          status: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          moved_at?: string
          owner_user_id?: string | null
          position?: number
          status?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          moved_at?: string
          owner_user_id?: string | null
          position?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_tasks_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["actor_id"]
          },
        ]
      }
      api_keys: {
        Row: {
          actor_id: string
          created_at: string
          hash: string
          id: string
          label: string
          last_used_at: string | null
          portee: string
          prefix: string
          revoked_at: string | null
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          created_at?: string
          hash: string
          id?: string
          label: string
          last_used_at?: string | null
          portee?: string
          prefix: string
          revoked_at?: string | null
        }
        Update: {
          actor_id?: string
          created_at?: string
          hash?: string
          id?: string
          label?: string
          last_used_at?: string | null
          portee?: string
          prefix?: string
          revoked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "api_keys_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["actor_id"]
          },
        ]
      }
      app_update_comments: {
        Row: {
          actor_id: string
          body: string
          created_at: string
          entity_actor_id: string | null
          id: string
          parent_id: string | null
          update_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          body: string
          created_at?: string
          entity_actor_id?: string | null
          id?: string
          parent_id?: string | null
          update_id: string
        }
        Update: {
          actor_id?: string
          body?: string
          created_at?: string
          entity_actor_id?: string | null
          id?: string
          parent_id?: string | null
          update_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_update_comments_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_update_comments_entity_actor_id_fkey"
            columns: ["entity_actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_update_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "app_update_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_update_comments_update_id_fkey"
            columns: ["update_id"]
            isOneToOne: false
            referencedRelation: "app_updates"
            referencedColumns: ["id"]
          },
        ]
      }
      app_update_drafts: {
        Row: {
          body: string
          id: string
          image_url: string | null
          title: string
          updated_at: string
          version: string
          weight: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          id?: string
          image_url?: string | null
          title: string
          updated_at?: string
          version?: string
          weight?: string
        }
        Update: {
          body?: string
          id?: string
          image_url?: string | null
          title?: string
          updated_at?: string
          version?: string
          weight?: string
        }
        Relationships: []
      }
      app_update_hearts: {
        Row: {
          actor_id: string
          created_at: string
          update_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          created_at?: string
          update_id: string
        }
        Update: {
          actor_id?: string
          created_at?: string
          update_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_update_hearts_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_update_hearts_update_id_fkey"
            columns: ["update_id"]
            isOneToOne: false
            referencedRelation: "app_updates"
            referencedColumns: ["id"]
          },
        ]
      }
      app_updates: {
        Row: {
          author_id: string | null
          body: string
          email_count: number | null
          email_sent_at: string | null
          id: string
          image_url: string | null
          published_at: string
          title: string
          version: string
          weight: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body: string
          email_count?: number | null
          email_sent_at?: string | null
          id?: string
          image_url?: string | null
          published_at?: string
          title: string
          version: string
          weight: string
        }
        Update: {
          author_id?: string | null
          body?: string
          email_count?: number | null
          email_sent_at?: string | null
          id?: string
          image_url?: string | null
          published_at?: string
          title?: string
          version?: string
          weight?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_updates_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
        ]
      }
      content_reports: {
        Row: {
          admin_note: string | null
          comment: string | null
          created_at: string
          id: string
          reason: string
          reporter_actor_id: string | null
          reporter_auth_id: string | null
          resolved_at: string | null
          resolved_by_actor_id: string | null
          status: string
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          reason: string
          reporter_actor_id?: string | null
          reporter_auth_id?: string | null
          resolved_at?: string | null
          resolved_by_actor_id?: string | null
          status?: string
          target_id: string
          target_type: string
        }
        Update: {
          admin_note?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          reason?: string
          reporter_actor_id?: string | null
          reporter_auth_id?: string | null
          resolved_at?: string | null
          resolved_by_actor_id?: string | null
          status?: string
          target_id?: string
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_reports_reporter_actor_id_fkey"
            columns: ["reporter_actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_resolved_by_actor_id_fkey"
            columns: ["resolved_by_actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_members: {
        Row: {
          actor_id: string
          conversation_id: string
          emailed_at: string | null
          joined_at: string
          last_read_at: string
          muted: boolean
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          conversation_id: string
          emailed_at?: string | null
          joined_at?: string
          last_read_at?: string
          muted?: boolean
        }
        Update: {
          actor_id?: string
          conversation_id?: string
          emailed_at?: string | null
          joined_at?: string
          last_read_at?: string
          muted?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "conversation_members_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_members_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          audience: Database["public"]["Enums"]["sujet_audience"] | null
          closed_at: string | null
          created_at: string
          created_by: string
          event_id: string | null
          expires_at: string | null
          id: string
          kind: Database["public"]["Enums"]["conversation_kind"]
          last_message_at: string
          media_fond: boolean
          media_kind: Database["public"]["Enums"]["message_media"] | null
          media_path: string | null
          mot: string | null
          pair_key: string | null
          title: string | null
        }
        ComputedFields: never
        Insert: {
          audience?: Database["public"]["Enums"]["sujet_audience"] | null
          closed_at?: string | null
          created_at?: string
          created_by: string
          event_id?: string | null
          expires_at?: string | null
          id?: string
          kind: Database["public"]["Enums"]["conversation_kind"]
          last_message_at?: string
          media_fond?: boolean
          media_kind?: Database["public"]["Enums"]["message_media"] | null
          media_path?: string | null
          mot?: string | null
          pair_key?: string | null
          title?: string | null
        }
        Update: {
          audience?: Database["public"]["Enums"]["sujet_audience"] | null
          closed_at?: string | null
          created_at?: string
          created_by?: string
          event_id?: string | null
          expires_at?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["conversation_kind"]
          last_message_at?: string
          media_fond?: boolean
          media_kind?: Database["public"]["Enums"]["message_media"] | null
          media_path?: string | null
          mot?: string | null
          pair_key?: string | null
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      copilot_answers: {
        Row: {
          actor_id: string
          answer: string
          answered_at: string
          kind: string
          note_id: string
          until: string | null
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          answer: string
          answered_at?: string
          kind: string
          note_id: string
          until?: string | null
        }
        Update: {
          actor_id?: string
          answer?: string
          answered_at?: string
          kind?: string
          note_id?: string
          until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "copilot_answers_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
        ]
      }
      copilot_days: {
        Row: {
          actor_id: string
          created_at: string
          day: string
          note_ids: string[]
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          created_at?: string
          day: string
          note_ids: string[]
        }
        Update: {
          actor_id?: string
          created_at?: string
          day?: string
          note_ids?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "copilot_days_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
        ]
      }
      copilot_profiles: {
        Row: {
          actor_id: string
          profile: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          profile: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          actor_id?: string
          profile?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "copilot_profiles_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: true
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
        ]
      }
      declined_follows: {
        Row: {
          declined_at: string
          follow_id: string
        }
        ComputedFields: never
        Insert: {
          declined_at?: string
          follow_id: string
        }
        Update: {
          declined_at?: string
          follow_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "declined_follows_follow_id_fkey"
            columns: ["follow_id"]
            isOneToOne: true
            referencedRelation: "follows"
            referencedColumns: ["id"]
          },
        ]
      }
      discussion_mutes: {
        Row: {
          actor_id: string
          created_at: string
          event_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          created_at?: string
          event_id: string
        }
        Update: {
          actor_id?: string
          created_at?: string
          event_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "discussion_mutes_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discussion_mutes_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      entities: {
        Row: {
          actor_id: string
          avatar_url: string | null
          banner_position: number
          banner_url: string | null
          billing_interval: string | null
          billing_no_siren: boolean
          bio: string | null
          brand_name: string
          cancel_at: string | null
          city: string | null
          comped_pro_until: string | null
          craft_type: string | null
          created_at: string
          current_period_end: string | null
          department: string | null
          discount_end: string | null
          discount_label: string | null
          formule: string
          is_ambassador: boolean
          legal_name: string | null
          links: NonNullable<Json>
          location: string | null
          paid_by_user: string | null
          plan: Database["public"]["Enums"]["user_plan"]
          postal_code: string | null
          public_slug: string | null
          revenue_clear_chosen_at: string | null
          siren: string | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          subscription_status: string | null
          trial_end: string | null
          type: Database["public"]["Enums"]["entity_type"]
          verified: boolean
          website: string | null
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          avatar_url?: string | null
          banner_position?: number
          banner_url?: string | null
          billing_interval?: string | null
          billing_no_siren?: boolean
          bio?: string | null
          brand_name: string
          cancel_at?: string | null
          city?: string | null
          comped_pro_until?: string | null
          craft_type?: string | null
          created_at?: string
          current_period_end?: string | null
          department?: string | null
          discount_end?: string | null
          discount_label?: string | null
          formule?: string
          is_ambassador?: boolean
          legal_name?: string | null
          links?: NonNullable<Json>
          location?: string | null
          paid_by_user?: string | null
          plan?: Database["public"]["Enums"]["user_plan"]
          postal_code?: string | null
          public_slug?: string | null
          revenue_clear_chosen_at?: string | null
          siren?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          subscription_status?: string | null
          trial_end?: string | null
          type: Database["public"]["Enums"]["entity_type"]
          verified?: boolean
          website?: string | null
        }
        Update: {
          actor_id?: string
          avatar_url?: string | null
          banner_position?: number
          banner_url?: string | null
          billing_interval?: string | null
          billing_no_siren?: boolean
          bio?: string | null
          brand_name?: string
          cancel_at?: string | null
          city?: string | null
          comped_pro_until?: string | null
          craft_type?: string | null
          created_at?: string
          current_period_end?: string | null
          department?: string | null
          discount_end?: string | null
          discount_label?: string | null
          formule?: string
          is_ambassador?: boolean
          legal_name?: string | null
          links?: NonNullable<Json>
          location?: string | null
          paid_by_user?: string | null
          plan?: Database["public"]["Enums"]["user_plan"]
          postal_code?: string | null
          public_slug?: string | null
          revenue_clear_chosen_at?: string | null
          siren?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          subscription_status?: string | null
          trial_end?: string | null
          type?: Database["public"]["Enums"]["entity_type"]
          verified?: boolean
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "entities_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: true
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entities_paid_by_user_fkey"
            columns: ["paid_by_user"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["actor_id"]
          },
        ]
      }
      entity_bases: {
        Row: {
          address: string
          entity_id: string
          latitude: number
          longitude: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address: string
          entity_id: string
          latitude: number
          longitude: number
          updated_at?: string
        }
        Update: {
          address?: string
          entity_id?: string
          latitude?: number
          longitude?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "entity_bases_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: true
            referencedRelation: "entities"
            referencedColumns: ["actor_id"]
          },
        ]
      }
      event_ledger_entries: {
        Row: {
          actor_id: string
          amount: number
          category: string
          created_at: string
          direction: string
          event_id: string
          id: string
          label: string | null
          report_id: string
          source: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          amount: number
          category: string
          created_at?: string
          direction: string
          event_id: string
          id?: string
          label?: string | null
          report_id: string
          source?: string
        }
        Update: {
          actor_id?: string
          amount?: number
          category?: string
          created_at?: string
          direction?: string
          event_id?: string
          id?: string
          label?: string | null
          report_id?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_ledger_entries_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_ledger_entries_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_ledger_entries_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "event_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      event_reports: {
        Row: {
          acted_by_user_id: string | null
          actor_id: string
          booth_cost: number | null
          charges: number | null
          created_at: string
          event_id: string
          id: string
          improvements: string[] | null
          media_paths: string[]
          note: string | null
          potential_orders: number | null
          revenue: number | null
          wins: string[] | null
        }
        ComputedFields: never
        Insert: {
          acted_by_user_id?: string | null
          actor_id: string
          booth_cost?: number | null
          charges?: number | null
          created_at?: string
          event_id: string
          id?: string
          improvements?: string[] | null
          media_paths?: string[]
          note?: string | null
          potential_orders?: number | null
          revenue?: number | null
          wins?: string[] | null
        }
        Update: {
          acted_by_user_id?: string | null
          actor_id?: string
          booth_cost?: number | null
          charges?: number | null
          created_at?: string
          event_id?: string
          id?: string
          improvements?: string[] | null
          media_paths?: string[]
          note?: string | null
          potential_orders?: number | null
          revenue?: number | null
          wins?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "event_reports_acted_by_user_id_fkey"
            columns: ["acted_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["actor_id"]
          },
          {
            foreignKeyName: "event_reports_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_reports_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_slug_history: {
        Row: {
          event_id: string
          replaced_at: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          event_id: string
          replaced_at?: string
          slug: string
        }
        Update: {
          event_id?: string
          replaced_at?: string
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_slug_history_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_thread_replies: {
        Row: {
          acted_by_user_id: string | null
          actor_id: string
          body: string
          created_at: string
          id: string
          thread_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acted_by_user_id?: string | null
          actor_id: string
          body: string
          created_at?: string
          id?: string
          thread_id: string
          updated_at?: string
        }
        Update: {
          acted_by_user_id?: string | null
          actor_id?: string
          body?: string
          created_at?: string
          id?: string
          thread_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_thread_replies_acted_by_user_id_fkey"
            columns: ["acted_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["actor_id"]
          },
          {
            foreignKeyName: "event_thread_replies_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_thread_replies_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "event_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      event_threads: {
        Row: {
          acted_by_user_id: string | null
          actor_id: string
          audience: Database["public"]["Enums"]["thread_audience"]
          best_reply_id: string | null
          body: string | null
          created_at: string
          event_id: string
          id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acted_by_user_id?: string | null
          actor_id: string
          audience: Database["public"]["Enums"]["thread_audience"]
          best_reply_id?: string | null
          body?: string | null
          created_at?: string
          event_id: string
          id?: string
          title: string
          updated_at?: string
        }
        Update: {
          acted_by_user_id?: string | null
          actor_id?: string
          audience?: Database["public"]["Enums"]["thread_audience"]
          best_reply_id?: string | null
          body?: string | null
          created_at?: string
          event_id?: string
          id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_threads_acted_by_user_id_fkey"
            columns: ["acted_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["actor_id"]
          },
          {
            foreignKeyName: "event_threads_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_threads_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_best_reply"
            columns: ["best_reply_id"]
            isOneToOne: false
            referencedRelation: "event_thread_replies"
            referencedColumns: ["id"]
          },
        ]
      }
      event_versions: {
        Row: {
          address: string | null
          author_entity: string | null
          author_user: string | null
          city: string
          contact_email: string | null
          created_at: string
          department: string
          description: string | null
          end_date: string
          event_id: string
          external_url: string | null
          geo_precision: string | null
          id: number
          image_url: string | null
          latitude: number | null
          longitude: number | null
          name: string
          note: string | null
          registration_deadline: string | null
          registration_note: string | null
          registration_url: string | null
          start_date: string
          tags: string[] | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          author_entity?: string | null
          author_user?: string | null
          city: string
          contact_email?: string | null
          created_at?: string
          department: string
          description?: string | null
          end_date: string
          event_id: string
          external_url?: string | null
          geo_precision?: string | null
          id?: number
          image_url?: string | null
          latitude?: number | null
          longitude?: number | null
          name: string
          note?: string | null
          registration_deadline?: string | null
          registration_note?: string | null
          registration_url?: string | null
          start_date: string
          tags?: string[] | null
        }
        Update: {
          address?: string | null
          author_entity?: string | null
          author_user?: string | null
          city?: string
          contact_email?: string | null
          created_at?: string
          department?: string
          description?: string | null
          end_date?: string
          event_id?: string
          external_url?: string | null
          geo_precision?: string | null
          id?: number
          image_url?: string | null
          latitude?: number | null
          longitude?: number | null
          name?: string
          note?: string | null
          registration_deadline?: string | null
          registration_note?: string | null
          registration_url?: string | null
          start_date?: string
          tags?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "event_versions_author_entity_fkey"
            columns: ["author_entity"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["actor_id"]
          },
          {
            foreignKeyName: "event_versions_author_user_fkey"
            columns: ["author_user"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["actor_id"]
          },
          {
            foreignKeyName: "event_versions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          acted_by_user_id: string | null
          address: string | null
          city: string
          contact_email: string | null
          country: string
          created_at: string
          created_by_actor: string | null
          department: string
          description: string | null
          edition: number | null
          end_date: string
          expected_attendance: string | null
          external_url: string | null
          geo_precision: string | null
          id: string
          image_url: string | null
          is_private: boolean
          latitude: number | null
          longitude: number | null
          name: string
          opening_hours: string | null
          previous_edition_id: string | null
          registration_deadline: string | null
          registration_note: string | null
          registration_url: string | null
          slug: string
          stand_price: string | null
          stand_size: string | null
          start_date: string
          tags: string[] | null
        }
        ComputedFields: never
        Insert: {
          acted_by_user_id?: string | null
          address?: string | null
          city: string
          contact_email?: string | null
          country?: string
          created_at?: string
          created_by_actor?: string | null
          department: string
          description?: string | null
          edition?: number | null
          end_date: string
          expected_attendance?: string | null
          external_url?: string | null
          geo_precision?: string | null
          id?: string
          image_url?: string | null
          is_private?: boolean
          latitude?: number | null
          longitude?: number | null
          name: string
          opening_hours?: string | null
          previous_edition_id?: string | null
          registration_deadline?: string | null
          registration_note?: string | null
          registration_url?: string | null
          slug?: string
          stand_price?: string | null
          stand_size?: string | null
          start_date: string
          tags?: string[] | null
        }
        Update: {
          acted_by_user_id?: string | null
          address?: string | null
          city?: string
          contact_email?: string | null
          country?: string
          created_at?: string
          created_by_actor?: string | null
          department?: string
          description?: string | null
          edition?: number | null
          end_date?: string
          expected_attendance?: string | null
          external_url?: string | null
          geo_precision?: string | null
          id?: string
          image_url?: string | null
          is_private?: boolean
          latitude?: number | null
          longitude?: number | null
          name?: string
          opening_hours?: string | null
          previous_edition_id?: string | null
          registration_deadline?: string | null
          registration_note?: string | null
          registration_url?: string | null
          slug?: string
          stand_price?: string | null
          stand_size?: string | null
          start_date?: string
          tags?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "events_acted_by_user_id_fkey"
            columns: ["acted_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["actor_id"]
          },
          {
            foreignKeyName: "events_created_by_actor_fkey"
            columns: ["created_by_actor"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_previous_edition_id_fkey"
            columns: ["previous_edition_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      faq_questions: {
        Row: {
          answer: string
          created_at: string
          id: string
          position: number
          question: string
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          answer: string
          created_at?: string
          id?: string
          position?: number
          question: string
          visible?: boolean
        }
        Update: {
          answer?: string
          created_at?: string
          id?: string
          position?: number
          question?: string
          visible?: boolean
        }
        Relationships: []
      }
      festival_propositions: {
        Row: {
          created_at: string
          fiche: NonNullable<Json>
          id: string
          refusee_le: string | null
          sources: string[]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fiche: NonNullable<Json>
          id?: string
          refusee_le?: string | null
          sources: string[]
        }
        Update: {
          created_at?: string
          fiche?: NonNullable<Json>
          id?: string
          refusee_le?: string | null
          sources?: string[]
        }
        Relationships: []
      }
      follows: {
        Row: {
          created_at: string
          follower_actor: string
          following_actor: string
          id: string
          welcome: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_actor: string
          following_actor: string
          id?: string
          welcome?: boolean
        }
        Update: {
          created_at?: string
          follower_actor?: string
          following_actor?: string
          id?: string
          welcome?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "follows_follower_actor_fkey"
            columns: ["follower_actor"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_following_actor_fkey"
            columns: ["following_actor"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
        ]
      }
      memberships: {
        Row: {
          created_at: string
          entity_actor_id: string
          id: string
          role: Database["public"]["Enums"]["membership_role"]
          user_actor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_actor_id: string
          id?: string
          role?: Database["public"]["Enums"]["membership_role"]
          user_actor_id: string
        }
        Update: {
          created_at?: string
          entity_actor_id?: string
          id?: string
          role?: Database["public"]["Enums"]["membership_role"]
          user_actor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memberships_entity_actor_id_fkey"
            columns: ["entity_actor_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["actor_id"]
          },
          {
            foreignKeyName: "memberships_user_actor_id_fkey"
            columns: ["user_actor_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["actor_id"]
          },
        ]
      }
      message_reactions: {
        Row: {
          actor_id: string
          conversation_id: string
          emoji: string | null
          message_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          conversation_id: string
          emoji?: string | null
          message_id: string
          updated_at?: string
        }
        Update: {
          actor_id?: string
          conversation_id?: string
          emoji?: string | null
          message_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reactions_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reactions_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          author_actor: string
          body: string | null
          conversation_id: string
          created_at: string
          edited_at: string | null
          event_id: string | null
          id: string
          media_kind: Database["public"]["Enums"]["message_media"] | null
          media_path: string | null
          mentions: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          author_actor: string
          body?: string | null
          conversation_id: string
          created_at?: string
          edited_at?: string | null
          event_id?: string | null
          id?: string
          media_kind?: Database["public"]["Enums"]["message_media"] | null
          media_path?: string | null
          mentions?: NonNullable<Json>
        }
        Update: {
          author_actor?: string
          body?: string | null
          conversation_id?: string
          created_at?: string
          edited_at?: string | null
          event_id?: string | null
          id?: string
          media_kind?: Database["public"]["Enums"]["message_media"] | null
          media_path?: string | null
          mentions?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "messages_author_actor_fkey"
            columns: ["author_actor"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      notes: {
        Row: {
          acted_by_user_id: string | null
          actor_id: string
          content: string
          created_at: string
          event_id: string
          id: string
          visibility: Database["public"]["Enums"]["note_visibility"]
        }
        ComputedFields: never
        Insert: {
          acted_by_user_id?: string | null
          actor_id: string
          content: string
          created_at?: string
          event_id: string
          id?: string
          visibility?: Database["public"]["Enums"]["note_visibility"]
        }
        Update: {
          acted_by_user_id?: string | null
          actor_id?: string
          content?: string
          created_at?: string
          event_id?: string
          id?: string
          visibility?: Database["public"]["Enums"]["note_visibility"]
        }
        Relationships: [
          {
            foreignKeyName: "notes_acted_by_user_id_fkey"
            columns: ["acted_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["actor_id"]
          },
          {
            foreignKeyName: "notes_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          actor_id: string
          created_at: string
          data: NonNullable<Json>
          id: string
          read: boolean
          type: Database["public"]["Enums"]["notification_type"]
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          read?: boolean
          type: Database["public"]["Enums"]["notification_type"]
        }
        Update: {
          actor_id?: string
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          read?: boolean
          type?: Database["public"]["Enums"]["notification_type"]
        }
        Relationships: [
          {
            foreignKeyName: "notifications_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
        ]
      }
      organizer_waitlist: {
        Row: {
          created_at: string
          email: string
          id: string
          source: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          source?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          source?: string
        }
        Relationships: []
      }
      participation_dossiers: {
        Row: {
          actor_id: string
          application_note: string | null
          application_sent_on: string | null
          balance_due_on: string | null
          deposit_amount: number | null
          event_id: string
          note: string | null
          refusal_reason: string | null
          revenue_goal: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          application_note?: string | null
          application_sent_on?: string | null
          balance_due_on?: string | null
          deposit_amount?: number | null
          event_id: string
          note?: string | null
          refusal_reason?: string | null
          revenue_goal?: number | null
          updated_at?: string
        }
        Update: {
          actor_id?: string
          application_note?: string | null
          application_sent_on?: string | null
          balance_due_on?: string | null
          deposit_amount?: number | null
          event_id?: string
          note?: string | null
          refusal_reason?: string | null
          revenue_goal?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "participation_dossiers_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participation_dossiers_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      participations: {
        Row: {
          acted_by_user_id: string | null
          actor_id: string
          created_at: string
          event_id: string
          id: string
          payment_orientation: string
          payment_status: string | null
          payments: Json | null
          refusal_note: string | null
          remind_deadline: boolean
          status: Database["public"]["Enums"]["participation_status"]
          total_cost: number | null
          visibility: Database["public"]["Enums"]["participation_visibility"]
        }
        ComputedFields: never
        Insert: {
          acted_by_user_id?: string | null
          actor_id: string
          created_at?: string
          event_id: string
          id?: string
          payment_orientation?: string
          payment_status?: string | null
          payments?: Json | null
          refusal_note?: string | null
          remind_deadline?: boolean
          status?: Database["public"]["Enums"]["participation_status"]
          total_cost?: number | null
          visibility?: Database["public"]["Enums"]["participation_visibility"]
        }
        Update: {
          acted_by_user_id?: string | null
          actor_id?: string
          created_at?: string
          event_id?: string
          id?: string
          payment_orientation?: string
          payment_status?: string | null
          payments?: Json | null
          refusal_note?: string | null
          remind_deadline?: boolean
          status?: Database["public"]["Enums"]["participation_status"]
          total_cost?: number | null
          visibility?: Database["public"]["Enums"]["participation_visibility"]
        }
        Relationships: [
          {
            foreignKeyName: "participations_acted_by_user_id_fkey"
            columns: ["acted_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["actor_id"]
          },
          {
            foreignKeyName: "participations_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      prospect_brouillons: {
        Row: {
          body: string
          created_at: string
          id: string
          prospect_id: string
          retouche_le: string | null
          subject: string
          template_id: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          prospect_id: string
          retouche_le?: string | null
          subject: string
          template_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          prospect_id?: string
          retouche_le?: string | null
          subject?: string
          template_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prospect_brouillons_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: true
            referencedRelation: "prospect_suivi"
            referencedColumns: ["prospect_id"]
          },
          {
            foreignKeyName: "prospect_brouillons_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: true
            referencedRelation: "prospects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_brouillons_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "prospect_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      prospect_messages: {
        Row: {
          body_text: string
          created_at: string
          delivery: string | null
          direction: string
          from_email: string
          has_attachments: boolean
          id: string
          in_reply_to: string | null
          message_id: string | null
          prospect_id: string | null
          received_at: string | null
          references_ids: string[]
          resend_id: string | null
          sender_id: string | null
          sent_at: string | null
          subject: string
          template_id: string | null
          to_email: string
        }
        ComputedFields: never
        Insert: {
          body_text?: string
          created_at?: string
          delivery?: string | null
          direction: string
          from_email: string
          has_attachments?: boolean
          id?: string
          in_reply_to?: string | null
          message_id?: string | null
          prospect_id?: string | null
          received_at?: string | null
          references_ids?: string[]
          resend_id?: string | null
          sender_id?: string | null
          sent_at?: string | null
          subject?: string
          template_id?: string | null
          to_email: string
        }
        Update: {
          body_text?: string
          created_at?: string
          delivery?: string | null
          direction?: string
          from_email?: string
          has_attachments?: boolean
          id?: string
          in_reply_to?: string | null
          message_id?: string | null
          prospect_id?: string | null
          received_at?: string | null
          references_ids?: string[]
          resend_id?: string | null
          sender_id?: string | null
          sent_at?: string | null
          subject?: string
          template_id?: string | null
          to_email?: string
        }
        Relationships: [
          {
            foreignKeyName: "prospect_messages_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "prospect_suivi"
            referencedColumns: ["prospect_id"]
          },
          {
            foreignKeyName: "prospect_messages_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "prospects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "prospect_senders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_messages_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "prospect_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      prospect_senders: {
        Row: {
          active: boolean
          alias: string
          created_at: string
          display_name: string
          id: string
          signature: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          alias: string
          created_at?: string
          display_name: string
          id?: string
          signature?: string
          user_id: string
        }
        Update: {
          active?: boolean
          alias?: string
          created_at?: string
          display_name?: string
          id?: string
          signature?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prospect_senders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["actor_id"]
          },
        ]
      }
      prospect_templates: {
        Row: {
          archived_at: string | null
          body: string
          body_feminine: string | null
          created_at: string
          created_by: string | null
          id: string
          kind: string
          name: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          body?: string
          body_feminine?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          kind: string
          name: string
          subject?: string
        }
        Update: {
          archived_at?: string | null
          body?: string
          body_feminine?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          name?: string
          subject?: string
        }
        Relationships: []
      }
      prospects: {
        Row: {
          a_relancer: boolean
          activity: string | null
          activity_secondary: string | null
          brand: string | null
          city: string | null
          contact_channel: string | null
          contacted_on: string | null
          created_at: string
          created_by: string | null
          email: string | null
          email_status: string
          festival_commun: boolean
          festivals_croises: string | null
          gender: string | null
          id: string
          linked_at: string | null
          linked_by: string | null
          name: string | null
          note: string | null
          owner_id: string | null
          phone: string | null
          relance_vue_pour: string | null
          social_primary: string | null
          social_secondary: string | null
          source: string | null
          unsubscribe_token: string
          unsubscribed_at: string | null
          user_id: string | null
          website: string | null
          prospect_attend_reponse: boolean | null
        }
        ComputedFields: "prospect_attend_reponse"
        Insert: {
          a_relancer?: boolean
          activity?: string | null
          activity_secondary?: string | null
          brand?: string | null
          city?: string | null
          contact_channel?: string | null
          contacted_on?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          email_status?: string
          festival_commun?: boolean
          festivals_croises?: string | null
          gender?: string | null
          id?: string
          linked_at?: string | null
          linked_by?: string | null
          name?: string | null
          note?: string | null
          owner_id?: string | null
          phone?: string | null
          relance_vue_pour?: string | null
          social_primary?: string | null
          social_secondary?: string | null
          source?: string | null
          unsubscribe_token?: string
          unsubscribed_at?: string | null
          user_id?: string | null
          website?: string | null
        }
        Update: {
          a_relancer?: boolean
          activity?: string | null
          activity_secondary?: string | null
          brand?: string | null
          city?: string | null
          contact_channel?: string | null
          contacted_on?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          email_status?: string
          festival_commun?: boolean
          festivals_croises?: string | null
          gender?: string | null
          id?: string
          linked_at?: string | null
          linked_by?: string | null
          name?: string | null
          note?: string | null
          owner_id?: string | null
          phone?: string | null
          relance_vue_pour?: string | null
          social_primary?: string | null
          social_secondary?: string | null
          source?: string | null
          unsubscribe_token?: string
          unsubscribed_at?: string | null
          user_id?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prospects_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["actor_id"]
          },
          {
            foreignKeyName: "prospects_relance_vue_pour_fkey"
            columns: ["relance_vue_pour"]
            isOneToOne: false
            referencedRelation: "prospect_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospects_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["actor_id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          created_at: string
          endpoint: string
          id: string
          keys: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          endpoint: string
          id?: string
          keys: NonNullable<Json>
          user_id: string
        }
        Update: {
          created_at?: string
          endpoint?: string
          id?: string
          keys?: NonNullable<Json>
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["actor_id"]
          },
        ]
      }
      referral_codes: {
        Row: {
          code: string
          created_at: string
          owner_entity_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          owner_entity_id: string
        }
        Update: {
          code?: string
          created_at?: string
          owner_entity_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_codes_owner_entity_id_fkey"
            columns: ["owner_entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["actor_id"]
          },
        ]
      }
      referrals: {
        Row: {
          attributed_at: string
          filleul_entity_id: string
          filleul_first_paid_at: string | null
          filleul_gift_granted: boolean
          id: string
          parrain_entity_id: string
          parrain_rewarded_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attributed_at?: string
          filleul_entity_id: string
          filleul_first_paid_at?: string | null
          filleul_gift_granted?: boolean
          id?: string
          parrain_entity_id: string
          parrain_rewarded_at?: string | null
          status?: string
        }
        Update: {
          attributed_at?: string
          filleul_entity_id?: string
          filleul_first_paid_at?: string | null
          filleul_gift_granted?: boolean
          id?: string
          parrain_entity_id?: string
          parrain_rewarded_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_filleul_entity_id_fkey"
            columns: ["filleul_entity_id"]
            isOneToOne: true
            referencedRelation: "entities"
            referencedColumns: ["actor_id"]
          },
          {
            foreignKeyName: "referrals_parrain_entity_id_fkey"
            columns: ["parrain_entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["actor_id"]
          },
        ]
      }
      report_secrets: {
        Row: {
          actor_id: string
          event_id: string
          payload: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          event_id: string
          payload: string
          updated_at?: string
        }
        Update: {
          actor_id?: string
          event_id?: string
          payload?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_secrets_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_secrets_actor_key_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "revenue_keys"
            referencedColumns: ["actor_id"]
          },
          {
            foreignKeyName: "report_secrets_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      reporting_entreprises: {
        Row: {
          actif: boolean
          alerte_email: string | null
          created_at: string
          date_de_vente: string
          derniere_alerte: string | null
          entity_actor_id: string
          environnement: string
          envoi_a_partir_du: string | null
          rappel_echeance: boolean
          recap_comptable: boolean
          recap_comptable_email: string | null
          recap_conclusion: string | null
          recap_intro: string | null
          regime_tva: string
        }
        ComputedFields: never
        Insert: {
          actif?: boolean
          alerte_email?: string | null
          created_at?: string
          date_de_vente?: string
          derniere_alerte?: string | null
          entity_actor_id: string
          environnement?: string
          envoi_a_partir_du?: string | null
          rappel_echeance?: boolean
          recap_comptable?: boolean
          recap_comptable_email?: string | null
          recap_conclusion?: string | null
          recap_intro?: string | null
          regime_tva?: string
        }
        Update: {
          actif?: boolean
          alerte_email?: string | null
          created_at?: string
          date_de_vente?: string
          derniere_alerte?: string | null
          entity_actor_id?: string
          environnement?: string
          envoi_a_partir_du?: string | null
          rappel_echeance?: boolean
          recap_comptable?: boolean
          recap_comptable_email?: string | null
          recap_conclusion?: string | null
          recap_intro?: string | null
          regime_tva?: string
        }
        Relationships: [
          {
            foreignKeyName: "reporting_entreprises_entity_actor_id_fkey"
            columns: ["entity_actor_id"]
            isOneToOne: true
            referencedRelation: "entities"
            referencedColumns: ["actor_id"]
          },
        ]
      }
      reporting_envois: {
        Row: {
          envoye_le: string
          http_status: number | null
          id: number
          journee_id: string
          reponse: Json | null
          requete: NonNullable<Json>
          superpdp_ids: number[] | null
        }
        ComputedFields: never
        Insert: {
          envoye_le?: string
          http_status?: number | null
          id?: never
          journee_id: string
          reponse?: Json | null
          requete: NonNullable<Json>
          superpdp_ids?: number[] | null
        }
        Update: {
          envoye_le?: string
          http_status?: number | null
          id?: never
          journee_id?: string
          reponse?: Json | null
          requete?: NonNullable<Json>
          superpdp_ids?: number[] | null
        }
        Relationships: [
          {
            foreignKeyName: "reporting_envois_journee_id_fkey"
            columns: ["journee_id"]
            isOneToOne: false
            referencedRelation: "reporting_journees"
            referencedColumns: ["id"]
          },
        ]
      }
      reporting_journees: {
        Row: {
          anomalies: NonNullable<Json>
          detail: NonNullable<Json>
          entity_actor_id: string
          environnement: string
          id: string
          jour: string
          lignes: NonNullable<Json>
          statut: string
          updated_at: string
          validee_le: string | null
          validee_par: string | null
        }
        ComputedFields: never
        Insert: {
          anomalies?: NonNullable<Json>
          detail?: NonNullable<Json>
          entity_actor_id: string
          environnement: string
          id?: string
          jour: string
          lignes?: NonNullable<Json>
          statut: string
          updated_at?: string
          validee_le?: string | null
          validee_par?: string | null
        }
        Update: {
          anomalies?: NonNullable<Json>
          detail?: NonNullable<Json>
          entity_actor_id?: string
          environnement?: string
          id?: string
          jour?: string
          lignes?: NonNullable<Json>
          statut?: string
          updated_at?: string
          validee_le?: string | null
          validee_par?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reporting_journees_entity_actor_id_fkey"
            columns: ["entity_actor_id"]
            isOneToOne: false
            referencedRelation: "reporting_entreprises"
            referencedColumns: ["entity_actor_id"]
          },
          {
            foreignKeyName: "reporting_journees_validee_par_fkey"
            columns: ["validee_par"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["actor_id"]
          },
        ]
      }
      reporting_recap_envois: {
        Row: {
          entity_actor_id: string
          envoye_a: string
          envoye_le: string
          mois: string
        }
        ComputedFields: never
        Insert: {
          entity_actor_id: string
          envoye_a: string
          envoye_le?: string
          mois: string
        }
        Update: {
          entity_actor_id?: string
          envoye_a?: string
          envoye_le?: string
          mois?: string
        }
        Relationships: [
          {
            foreignKeyName: "reporting_recap_envois_entity_actor_id_fkey"
            columns: ["entity_actor_id"]
            isOneToOne: false
            referencedRelation: "reporting_entreprises"
            referencedColumns: ["entity_actor_id"]
          },
        ]
      }
      reporting_recap_notes: {
        Row: {
          entity_actor_id: string
          modifiee_le: string
          modifiee_par: string | null
          mois: string
          note: string
        }
        ComputedFields: never
        Insert: {
          entity_actor_id: string
          modifiee_le?: string
          modifiee_par?: string | null
          mois: string
          note: string
        }
        Update: {
          entity_actor_id?: string
          modifiee_le?: string
          modifiee_par?: string | null
          mois?: string
          note?: string
        }
        Relationships: [
          {
            foreignKeyName: "reporting_recap_notes_entity_actor_id_fkey"
            columns: ["entity_actor_id"]
            isOneToOne: false
            referencedRelation: "reporting_entreprises"
            referencedColumns: ["entity_actor_id"]
          },
          {
            foreignKeyName: "reporting_recap_notes_modifiee_par_fkey"
            columns: ["modifiee_par"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["actor_id"]
          },
        ]
      }
      reporting_sources: {
        Row: {
          actif: boolean
          derniere_erreur: string | null
          derniere_lecture: string | null
          entity_actor_id: string
          id: string
          identifiant: string
          type: string
        }
        ComputedFields: never
        Insert: {
          actif?: boolean
          derniere_erreur?: string | null
          derniere_lecture?: string | null
          entity_actor_id: string
          id?: string
          identifiant: string
          type: string
        }
        Update: {
          actif?: boolean
          derniere_erreur?: string | null
          derniere_lecture?: string | null
          entity_actor_id?: string
          id?: string
          identifiant?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "reporting_sources_entity_actor_id_fkey"
            columns: ["entity_actor_id"]
            isOneToOne: false
            referencedRelation: "reporting_entreprises"
            referencedColumns: ["entity_actor_id"]
          },
        ]
      }
      reporting_ventes_pro: {
        Row: {
          entity_actor_id: string
          marquee_le: string
          marquee_par: string | null
          reference: string
          source: string
        }
        ComputedFields: never
        Insert: {
          entity_actor_id: string
          marquee_le?: string
          marquee_par?: string | null
          reference: string
          source: string
        }
        Update: {
          entity_actor_id?: string
          marquee_le?: string
          marquee_par?: string | null
          reference?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "reporting_ventes_pro_entity_actor_id_fkey"
            columns: ["entity_actor_id"]
            isOneToOne: false
            referencedRelation: "reporting_entreprises"
            referencedColumns: ["entity_actor_id"]
          },
          {
            foreignKeyName: "reporting_ventes_pro_marquee_par_fkey"
            columns: ["marquee_par"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["actor_id"]
          },
        ]
      }
      revenue_keys: {
        Row: {
          actor_id: string
          check: string
          created_at: string
          iterations: number
          salt: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          check: string
          created_at?: string
          iterations: number
          salt: string
        }
        Update: {
          actor_id?: string
          check?: string
          created_at?: string
          iterations?: number
          salt?: string
        }
        Relationships: [
          {
            foreignKeyName: "revenue_keys_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: true
            referencedRelation: "entities"
            referencedColumns: ["actor_id"]
          },
        ]
      }
      review_replies: {
        Row: {
          acted_by_user_id: string | null
          actor_id: string
          body: string
          created_at: string
          id: string
          review_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acted_by_user_id?: string | null
          actor_id: string
          body: string
          created_at?: string
          id?: string
          review_id: string
          updated_at?: string
        }
        Update: {
          acted_by_user_id?: string | null
          actor_id?: string
          body?: string
          created_at?: string
          id?: string
          review_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_replies_acted_by_user_id_fkey"
            columns: ["acted_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["actor_id"]
          },
          {
            foreignKeyName: "review_replies_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_replies_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          acted_by_user_id: string | null
          actor_id: string
          affluence: number
          anonymous: boolean
          comment: string | null
          created_at: string
          event_id: string
          id: string
          organisation: number
          rentabilite: number
        }
        ComputedFields: never
        Insert: {
          acted_by_user_id?: string | null
          actor_id: string
          affluence: number
          anonymous?: boolean
          comment?: string | null
          created_at?: string
          event_id: string
          id?: string
          organisation: number
          rentabilite: number
        }
        Update: {
          acted_by_user_id?: string | null
          actor_id?: string
          affluence?: number
          anonymous?: boolean
          comment?: string | null
          created_at?: string
          event_id?: string
          id?: string
          organisation?: number
          rentabilite?: number
        }
        Relationships: [
          {
            foreignKeyName: "reviews_acted_by_user_id_fkey"
            columns: ["acted_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["actor_id"]
          },
          {
            foreignKeyName: "reviews_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      stripe_events_processed: {
        Row: {
          event_id: string
          event_type: string
          processed_at: string
        }
        ComputedFields: never
        Insert: {
          event_id: string
          event_type: string
          processed_at?: string
        }
        Update: {
          event_id?: string
          event_type?: string
          processed_at?: string
        }
        Relationships: []
      }
      suggestion_dismissals: {
        Row: {
          actor_id: string
          created_at: string
          event_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          created_at?: string
          event_id: string
        }
        Update: {
          actor_id?: string
          created_at?: string
          event_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "suggestion_dismissals_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suggestion_dismissals_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      sujet_views: {
        Row: {
          actor_id: string
          conversation_id: string
          seen_at: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          conversation_id: string
          seen_at?: string
        }
        Update: {
          actor_id?: string
          conversation_id?: string
          seen_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sujet_views_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sujet_views_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      tags: {
        Row: {
          bg_color: string
          created_at: string
          id: string
          name: string
          slug: string
          sort_order: number
          text_color: string
        }
        ComputedFields: never
        Insert: {
          bg_color: string
          created_at?: string
          id?: string
          name: string
          slug: string
          sort_order?: number
          text_color: string
        }
        Update: {
          bg_color?: string
          created_at?: string
          id?: string
          name?: string
          slug?: string
          sort_order?: number
          text_color?: string
        }
        Relationships: []
      }
      testimonials: {
        Row: {
          actor_id: string | null
          avatar_url: string | null
          craft: string
          created_at: string
          entity_slug: string | null
          id: string
          is_active: boolean
          name: string
          quote: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          avatar_url?: string | null
          craft: string
          created_at?: string
          entity_slug?: string | null
          id?: string
          is_active?: boolean
          name: string
          quote: string
          sort_order?: number
        }
        Update: {
          actor_id?: string | null
          avatar_url?: string | null
          craft?: string
          created_at?: string
          entity_slug?: string | null
          id?: string
          is_active?: boolean
          name?: string
          quote?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "testimonials_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          actor_id: string
          auth_id: string
          avatar_url: string | null
          city: string | null
          community_seen_at: string
          created_at: string
          department: string | null
          display_name: string | null
          email: string
          email_token: string
          explore_seen_at: string
          handle: string | null
          last_seen_at: string | null
          notifications_seen_at: string
          phone: string | null
          postal_code: string | null
          push_muted: string[]
          role: string
          sex: Database["public"]["Enums"]["user_sex"] | null
          suspended_at: string | null
          updates_email_off: boolean
          updates_seen_at: string
          visits: number
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          auth_id: string
          avatar_url?: string | null
          city?: string | null
          community_seen_at?: string
          created_at?: string
          department?: string | null
          display_name?: string | null
          email: string
          email_token?: string
          explore_seen_at?: string
          handle?: string | null
          last_seen_at?: string | null
          notifications_seen_at?: string
          phone?: string | null
          postal_code?: string | null
          push_muted?: string[]
          role?: string
          sex?: Database["public"]["Enums"]["user_sex"] | null
          suspended_at?: string | null
          updates_email_off?: boolean
          updates_seen_at?: string
          visits?: number
        }
        Update: {
          actor_id?: string
          auth_id?: string
          avatar_url?: string | null
          city?: string | null
          community_seen_at?: string
          created_at?: string
          department?: string | null
          display_name?: string | null
          email?: string
          email_token?: string
          explore_seen_at?: string
          handle?: string | null
          last_seen_at?: string | null
          notifications_seen_at?: string
          phone?: string | null
          postal_code?: string | null
          push_muted?: string[]
          role?: string
          sex?: Database["public"]["Enums"]["user_sex"] | null
          suspended_at?: string | null
          updates_email_off?: boolean
          updates_seen_at?: string
          visits?: number
        }
        Relationships: [
          {
            foreignKeyName: "users_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: true
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
        ]
      }
      visites_jour: {
        Row: {
          actor_id: string
          jour: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          jour: string
        }
        Update: {
          actor_id?: string
          jour?: string
        }
        Relationships: [
          {
            foreignKeyName: "visites_jour_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["actor_id"]
          },
        ]
      }
    }
    Views: {
      actor_public: {
        Row: {
          actor_id: string | null
          avatar_url: string | null
          entity_type: Database["public"]["Enums"]["entity_type"] | null
          kind: Database["public"]["Enums"]["actor_kind"] | null
          label: string | null
          public_slug: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      event_editions: {
        Row: {
          edition_id: string | null
          edition_start: string | null
          fiche_id: string | null
          rang: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      event_scores: {
        Row: {
          avg_affluence: number | null
          avg_organisation: number | null
          avg_overall: number | null
          avg_rentabilite: number | null
          event_id: string | null
          review_count: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      friends: {
        Row: {
          friend_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "follows_follower_actor_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_following_actor_fkey"
            columns: ["friend_id"]
            isOneToOne: false
            referencedRelation: "actors"
            referencedColumns: ["id"]
          },
        ]
      }
      prospect_suivi: {
        Row: {
          brand: string | null
          dernier_envoi: string | null
          envois: number | null
          etat: string | null
          name: string | null
          prospect_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      _evenement_lisible: { Args: { p_event: string }; Returns: boolean }
      accounts_to_follow: {
        Args: { p_actor: string }
        Returns: {
          avatar: string
          city: string
          id: string
          name: string
          reason: Json
          slug: string
        }[]
      }
      actor_sees_sujet: {
        Args: { p_actor: string; p_conversation: string }
        Returns: boolean
      }
      admin_accueil: {
        Args: Record<PropertyKey, never>
        Returns: {
          abonnements: number[]
          avis: number[]
          comptes: number
          comptes_semaine: number
          dates_a_venir: number
          dates_suivies: number[]
          echecs: number
          essais: number
          essais_bientot: number
          fiches: number[]
          messages_a_classer: number
          pro: number
          signalements: number
          venus_aujourdhui: number
          venus_mois: number
          venus_semaine: number
          visiteurs_par_jour: number[]
        }[]
      }
      admin_activite: {
        Args: { p_actors: string[] }
        Returns: {
          abonnes: number
          avis: number
          bilans: number
          dates: number
          fiches: number
          questions: number
        }[]
      }
      admin_ambassadeur: {
        Args: { p_entity: string; p_oui: boolean }
        Returns: undefined
      }
      admin_categorie_enregistrer: {
        Args: {
          p_bg: string
          p_id: string
          p_name: string
          p_ordre: number
          p_slug: string
          p_text: string
        }
        Returns: string
      }
      admin_categories: {
        Args: Record<PropertyKey, never>
        Returns: {
          bg_color: string
          evenements: number
          id: string
          name: string
          slug: string
          sort_order: number
          text_color: string
        }[]
      }
      admin_cherche: {
        Args: { p_q: string; p_valeur: string }
        Returns: boolean
      }
      admin_chiffres: {
        Args: Record<PropertyKey, never>
        Returns: {
          comptes: number
          comptes_semaine: number
          echecs: number
          essais: number
          essais_bientot: number
          pro: number
          pro_offerts: number
        }[]
      }
      admin_corriger_enseigne: {
        Args: {
          p_brand_name: string
          p_city: string
          p_craft_type: string
          p_id: string
          p_legal_name: string
          p_public_slug: string
          p_siren: string
        }
        Returns: undefined
      }
      admin_corriger_personne: {
        Args: {
          p_display_name: string
          p_handle: string
          p_id: string
          p_phone: string
          p_postal_code: string
        }
        Returns: undefined
      }
      admin_ecarter_message: { Args: { p_message: string }; Returns: undefined }
      admin_enseigne: {
        Args: { p_id: string }
        Returns: {
          abonnes: number
          actor_id: string
          avatar_url: string
          avis: number
          bilans: number
          billing_interval: string
          brand_name: string
          city: string
          comped_pro_until: string
          craft_type: string
          created_at: string
          current_period_end: string
          dates: number
          discount_end: string
          discount_label: string
          fiches: number
          filleuls: number
          is_ambassador: boolean
          legal_name: string
          paid_by_name: string
          paid_by_user: string
          parrain_nom: string
          plan: string
          public_slug: string
          questions: number
          siren: string
          stripe_customer_id: string
          subscription_status: string
          trial_end: string
          type: string
        }[]
      }
      admin_enseignes: {
        Args: { p_filtre?: string; p_page?: number; p_q?: string }
        Returns: {
          actor_id: string
          avatar_url: string
          avis: number
          billing_interval: string
          brand_name: string
          city: string
          comped_pro_until: string
          created_at: string
          dates: number
          discount_label: string
          is_ambassador: boolean
          paid_by_name: string
          plan: string
          subscription_status: string
          total: number
          trial_end: string
          type: string
        }[]
      }
      admin_enseignes_de: {
        Args: { p_person: string }
        Returns: {
          avatar_url: string
          billing_interval: string
          brand_name: string
          city: string
          comped_pro_until: string
          discount_label: string
          entity_id: string
          paid_by_user: string
          plan: string
          role: string
          subscription_status: string
          trial_end: string
          type: string
        }[]
      }
      admin_evenements: {
        Args: { p_page?: number; p_q?: string }
        Returns: {
          city: string
          created_at: string
          creator_name: string
          department: string
          end_date: string
          exposants: number
          id: string
          is_private: boolean
          name: string
          start_date: string
          tags: string[]
          total: number
        }[]
      }
      admin_filtres: {
        Args: { p_q?: string; p_vue: string }
        Returns: {
          filtre: string
          nombre: number
        }[]
      }
      admin_garde: { Args: Record<PropertyKey, never>; Returns: undefined }
      admin_gestes: {
        Args: { p_actors: string[] }
        Returns: {
          quand: string
          quoi: string
        }[]
      }
      admin_membres: {
        Args: { p_entities: string[] }
        Returns: {
          actor_id: string
          avatar_url: string
          created_at: string
          display_name: string
          email: string
          entity_id: string
          phone: string
          role: string
        }[]
      }
      admin_offre: {
        Args: { p_comped: string; p_plan: string; p_status: string }
        Returns: string
      }
      admin_offrir_mois: {
        Args: { p_entity: string; p_mois: number }
        Returns: string
      }
      admin_personne: {
        Args: { p_id: string }
        Returns: {
          actor_id: string
          avatar_url: string
          avis: number
          city: string
          created_at: string
          dates: number
          display_name: string
          email: string
          fiches: number
          handle: string
          last_seen_at: string
          phone: string
          postal_code: string
          push_muted: string[]
          questions: number
          role: string
          suspended_at: string
          visits: number
        }[]
      }
      admin_personnes: {
        Args: { p_filtre?: string; p_page?: number; p_q?: string }
        Returns: {
          actor_id: string
          avatar_url: string
          avis: number
          billing_interval: string
          brand_name: string
          comped_pro_until: string
          created_at: string
          dates: number
          discount_label: string
          display_name: string
          email: string
          entity_id: string
          entity_type: string
          last_seen_at: string
          plan: string
          role: string
          subscription_status: string
          suspended_at: string
          total: number
          trial_end: string
          visits: number
        }[]
      }
      admin_prospect: {
        Args: { p_id: string }
        Returns: {
          a_relancer: boolean
          activity: string
          activity_secondary: string
          brand: string
          city: string
          contact_channel: string
          contacted_on: string
          created_at: string
          email: string
          email_status: string
          festival_commun: boolean
          festivals_croises: string
          gender: string
          id: string
          name: string
          note: string
          owner_id: string
          owner_name: string
          phone: string
          social_primary: string
          social_secondary: string
          source: string
          unsubscribed_at: string
          user_id: string
          user_name: string
          website: string
        }[]
      }
      admin_prospect_de: {
        Args: { p_user: string }
        Returns: {
          contact_channel: string
          contacted_on: string
          id: string
          linked_at: string
          linked_by: string
          source: string
        }[]
      }
      admin_prospect_depuis_message: {
        Args: { p_message: string }
        Returns: string
      }
      admin_prospect_expediteurs: {
        Args: Record<PropertyKey, never>
        Returns: {
          active: boolean
          alias: string
          display_name: string
          envoyes_aujourdhui: number
          id: string
          palier: number
          signature: string
          user_id: string
          user_name: string
        }[]
      }
      admin_prospect_messages: {
        Args: { p_id: string }
        Returns: {
          at: string
          body_text: string
          delivery: string
          direction: string
          from_email: string
          has_attachments: boolean
          id: string
          message_id: string
          references_ids: string[]
          sender_name: string
          sender_user_id: string
          subject: string
          to_email: string
        }[]
      }
      admin_prospect_modeles: {
        Args: Record<PropertyKey, never>
        Returns: {
          archived_at: string
          body: string
          body_feminine: string
          envois: number
          id: string
          kind: string
          name: string
          reponses: number
          subject: string
        }[]
      }
      admin_prospects: {
        Args: {
          p_balise?: string
          p_filtre?: string
          p_page?: number
          p_q?: string
          p_reseau?: string
          p_source?: string
          p_suivi?: string
        }
        Returns: {
          a_relancer: boolean
          a_repondre: boolean
          activity: string
          activity_secondary: string
          brand: string
          city: string
          contact_channel: string
          contacted_on: string
          created_at: string
          email: string
          email_status: string
          id: string
          linked_at: string
          linked_by: string
          name: string
          note: string
          owner_id: string
          owner_name: string
          phone: string
          source: string
          total: number
          unsubscribed_at: string
          user_id: string
          user_name: string
        }[]
      }
      admin_prospects_a_rapprocher: {
        Args: Record<PropertyKey, never>
        Returns: {
          par: string
          prospect_brand: string
          prospect_id: string
          prospect_name: string
          user_email: string
          user_id: string
          user_name: string
        }[]
      }
      admin_prospects_balises: {
        Args: Record<PropertyKey, never>
        Returns: {
          balise: string
        }[]
      }
      admin_prospects_chiffres: {
        Args: Record<PropertyKey, never>
        Returns: {
          comptes: number
          comptes_pro: number
          contactes: number
          repondu: number
          semaine: number
          total: number
        }[]
      }
      admin_prospects_filtres: {
        Args: {
          p_balise?: string
          p_q?: string
          p_reseau?: string
          p_source?: string
          p_suivi?: string
        }
        Returns: {
          filtre: string
          nombre: number
        }[]
      }
      admin_prospects_non_classes: {
        Args: Record<PropertyKey, never>
        Returns: {
          body_text: string
          from_email: string
          has_attachments: boolean
          id: string
          received_at: string
          subject: string
          to_email: string
        }[]
      }
      admin_prospects_sources: {
        Args: Record<PropertyKey, never>
        Returns: {
          source: string
        }[]
      }
      admin_ranger_message: {
        Args: { p_message: string; p_prospect: string }
        Returns: undefined
      }
      admin_rapprocher: {
        Args: { p_par: string; p_prospect: string; p_user: string }
        Returns: undefined
      }
      admin_shuffle_deck: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      admin_signalements: {
        Args: { p_statut?: string }
        Returns: {
          admin_note: string
          comment: string
          created_at: string
          id: string
          reason: string
          reporter_avatar: string
          reporter_name: string
          resolved_at: string
          status: string
          target_name: string
          target_path: string
          target_type: string
        }[]
      }
      admin_tel: { Args: { p_q: string; p_tel: string }; Returns: boolean }
      admin_visiteurs_recents: {
        Args: { p_limite?: number }
        Returns: {
          actor_id: string
          avatar_url: string
          brand_name: string
          display_name: string
          entity_avatar_url: string
          entity_id: string
          entity_type: string
          last_seen_at: string
          visits: number
        }[]
      }
      ajouter_membres: {
        Args: { p_actor: string; p_conversation: string; p_others: string[] }
        Returns: undefined
      }
      apercu_fiche: {
        Args: { p_event: string }
        Returns: {
          avis: number
          exposants: number
          extrait: string
          extrait_annee: number
          metiers: Json
          note: number
          questions: number
          visages: string[]
        }[]
      }
      app_update_audience: { Args: Record<PropertyKey, never>; Returns: number }
      app_update_email_recipients: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          token: string
        }[]
      }
      app_update_people: { Args: Record<PropertyKey, never>; Returns: string[] }
      are_friends: {
        Args: { user_a: string; user_b: string }
        Returns: boolean
      }
      are_friends_of_friends: {
        Args: { user_a: string; user_b: string }
        Returns: boolean
      }
      attribute_referral: {
        Args: { p_code: string; p_filleul_entity_id: string }
        Returns: string
      }
      can_act_as: { Args: { target_actor: string }; Returns: boolean }
      can_see_conversation: {
        Args: { p_conversation: string }
        Returns: boolean
      }
      can_see_discussion_media: { Args: { p_path: string }; Returns: boolean }
      can_use_v2: { Args: Record<PropertyKey, never>; Returns: boolean }
      cloturer_sujet: {
        Args: { p_actor: string; p_conversation: string }
        Returns: undefined
      }
      community_feed: {
        Args: {
          p_actor: string
          p_before?: string
          p_kinds?: string[]
          p_limit?: number
          p_scope?: string
        }
        Returns: {
          comment: string
          companions: Json
          detail: string
          event_city: string
          event_department: string
          event_end: string
          event_id: string
          event_image: string
          event_name: string
          event_start: string
          event_tags: string[]
          id: string
          kind: string
          occurred_at: string
          stars: number
          target_id: string
          target_name: string
          target_slug: string
          who_avatar: string
          who_id: string
          who_name: string
          who_slug: string
        }[]
      }
      comptes_officiels: { Args: Record<PropertyKey, never>; Returns: string[] }
      create_owned_entity: {
        Args: {
          p_brand_name: string
          p_city?: string
          p_craft_type?: string
          p_department?: string
          p_postal_code?: string
          p_public_slug?: string
          p_type: Database["public"]["Enums"]["entity_type"]
        }
        Returns: string
      }
      crossing_dates: {
        Args: { p_actor: string }
        Returns: {
          companions: number
          event_end: string
          event_id: string
          event_image: string
          event_name: string
          event_start: string
          event_tags: string[]
          faces: Json
        }[]
      }
      decline_friend_request: {
        Args: { p_actor: string; p_follower: string }
        Returns: undefined
      }
      department_code: { Args: { raw: string }; Returns: string }
      email_reseau: {
        Args: { p_since: string }
        Returns: {
          dates: number
          people: Json
          pro: boolean
          token: string
        }[]
      }
      ensure_referral_code: {
        Args: { p_base_code: string; p_entity_id: string }
        Returns: string
      }
      envoyer_message: {
        Args: {
          p_actor: string
          p_body?: string
          p_conversation: string
          p_event?: string
          p_media_kind?: Database["public"]["Enums"]["message_media"]
          p_media_path?: string
          p_mentions?: string[]
        }
        Returns: string
      }
      event_public_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          event_id: string
          interested: number
          rating: number
          rating_count: number
          registered: number
        }[]
      }
      events_base_slug: {
        Args: { p_name: string; p_year: number }
        Returns: string
      }
      events_free_slug: {
        Args: { p_city: string; p_id: string; p_name: string; p_year: number }
        Returns: string
      }
      events_slug_taken: {
        Args: { p_id: string; p_slug: string }
        Returns: boolean
      }
      events_within: {
        Args: { p_km: number; p_lat: number; p_lng: number }
        Returns: {
          acted_by_user_id: string | null
          address: string | null
          city: string
          contact_email: string | null
          country: string
          created_at: string
          created_by_actor: string | null
          department: string
          description: string | null
          edition: number | null
          end_date: string
          expected_attendance: string | null
          external_url: string | null
          geo_precision: string | null
          id: string
          image_url: string | null
          is_private: boolean
          latitude: number | null
          longitude: number | null
          name: string
          opening_hours: string | null
          previous_edition_id: string | null
          registration_deadline: string | null
          registration_note: string | null
          registration_url: string | null
          slug: string
          stand_price: string | null
          stand_size: string | null
          start_date: string
          tags: string[] | null
        }[]
        SetofOptions: {
          from: "*"
          to: "events"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      exposeur_chiffres: {
        Args: { p_debut: string; p_fin: string; p_hash: string }
        Returns: Json
      }
      exposeur_plateforme: {
        Args: { p_debut: string; p_fin: string; p_hash: string }
        Returns: Json
      }
      festivals_lancer_email: { Args: { p_test?: string }; Returns: undefined }
      friend_requests: {
        Args: { p_actor: string }
        Returns: {
          avatar: string
          city: string
          id: string
          name: string
          slug: string
        }[]
      }
      get_coevent_suggestions: {
        Args: { p_actor_id: string }
        Returns: {
          shared_events: number
          suggested_actor: string
        }[]
      }
      get_event_reviews: {
        Args: { p_event_id: string; p_viewer_actor: string }
        Returns: {
          affluence: number
          anonymous: boolean
          author_actor_id: string
          author_avatar_url: string
          author_label: string
          author_slug: string
          comment: string
          created_at: string
          edition_start: string
          event_id: string
          identity_visible: boolean
          is_self: boolean
          organisation: number
          rentabilite: number
          review_id: string
        }[]
      }
      get_follow_suggestions: {
        Args: { p_actor_id: string }
        Returns: {
          shared_followers: number
          suggested_actor: string
        }[]
      }
      get_followers_with_dates: {
        Args: { p_actor_id: string }
        Returns: {
          followed_at: string
          follower_id: string
        }[]
      }
      get_following_with_dates: {
        Args: { p_actor_id: string }
        Returns: {
          followed_at: string
          following_id: string
        }[]
      }
      get_friend_ids: { Args: { p_user_id: string }; Returns: string[] }
      get_friends_with_dates: {
        Args: { p_user_id: string }
        Returns: {
          friend_id: string
          friended_at: string
        }[]
      }
      get_network_follow_activity: {
        Args: { p_actor_id: string; p_since: string }
        Returns: {
          dst_actor: string
          follow_id: string
          occurred_at: string
          src_actor: string
        }[]
      }
      get_network_reviews: {
        Args: { p_actor_id: string; p_since: string }
        Returns: {
          actor_id: string
          affluence: number
          comment: string
          created_at: string
          event_id: string
          id: string
          organisation: number
          rentabilite: number
        }[]
      }
      get_referral_overview: {
        Args: { p_entity_id: string }
        Returns: {
          code: string
          is_ambassador: boolean
          pending_count: number
          rewarded_count: number
        }[]
      }
      get_review_replies: {
        Args: { p_review_id: string; p_viewer_actor: string }
        Returns: {
          author_actor_id: string
          author_avatar_url: string
          author_label: string
          author_slug: string
          body: string
          created_at: string
          identity_visible: boolean
          is_self: boolean
          reply_id: string
          review_id: string
          updated_at: string
        }[]
      }
      histoire_evenement: {
        Args: { p_event: string }
        Returns: {
          author_avatar: string
          author_brand: string
          author_id: string
          author_name: string
          author_official: boolean
          author_slug: string
          changed: string[]
          created_at: string
          id: number
          is_origin: boolean
          note: string
        }[]
      }
      identifiant_pris: { Args: { p_handle: string }; Returns: boolean }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_entity_owner: { Args: { target_entity: string }; Returns: boolean }
      km_between: {
        Args: { lat1: number; lat2: number; lng1: number; lng2: number }
        Returns: number
      }
      marquer_lu: {
        Args: { p_actor: string; p_conversation: string }
        Returns: undefined
      }
      media_belongs_to: {
        Args: { p_actor: string; p_path: string }
        Returns: boolean
      }
      mentions_de: {
        Args: { p_body: string; p_others: string[] }
        Returns: Json
      }
      mes_conversations: {
        Args: { p_actor: string }
        Returns: {
          closed_at: string
          created_by: string
          event_id: string
          event_image: string
          event_name: string
          event_tags: string[]
          expires_at: string
          id: string
          kind: Database["public"]["Enums"]["conversation_kind"]
          last_author: string
          last_author_label: string
          last_body: string
          last_media_kind: Database["public"]["Enums"]["message_media"]
          last_message_at: string
          member_count: number
          mot: string
          muted: boolean
          others: Json
          title: string
          unread: number
        }[]
      }
      mes_enseignes: {
        Args: Record<PropertyKey, never>
        Returns: {
          actor_id: string
          avatar_url: string | null
          banner_position: number
          banner_url: string | null
          billing_interval: string | null
          billing_no_siren: boolean
          bio: string | null
          brand_name: string
          cancel_at: string | null
          city: string | null
          comped_pro_until: string | null
          craft_type: string | null
          created_at: string
          current_period_end: string | null
          department: string | null
          discount_end: string | null
          discount_label: string | null
          formule: string
          is_ambassador: boolean
          legal_name: string | null
          links: NonNullable<Json>
          location: string | null
          paid_by_user: string | null
          plan: Database["public"]["Enums"]["user_plan"]
          postal_code: string | null
          public_slug: string | null
          revenue_clear_chosen_at: string | null
          siren: string | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          subscription_status: string | null
          trial_end: string | null
          type: Database["public"]["Enums"]["entity_type"]
          verified: boolean
          website: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "entities"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      message_modifiable: {
        Args: { p_actor: string; p_message: string }
        Returns: string
      }
      messages_a_envoyer: {
        Args: { p_delai?: string }
        Returns: {
          author_name: string
          conversation_id: string
          member_actor: string
          title: string
          unread: number
        }[]
      }
      messages_lancer_emails: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      modifier_evenement: {
        Args: {
          p_as_entity?: string
          p_event: string
          p_expected_version?: number
          p_fields: Json
          p_note?: string
        }
        Returns: number
      }
      modifier_message: {
        Args: {
          p_actor: string
          p_body: string
          p_mentions?: string[]
          p_message: string
        }
        Returns: undefined
      }
      mutual_friends: {
        Args: { p_actor: string; p_others: string[] }
        Returns: {
          faces: Json
          other_id: string
          total: number
        }[]
      }
      my_actor_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      nombre_filleuls: { Args: { p_entity_id: string }; Returns: number }
      normalized_department: { Args: { raw: string }; Returns: string }
      noter_visite: { Args: Record<PropertyKey, never>; Returns: undefined }
      ouvrir_conversation: {
        Args: { p_actor: string; p_others: string[]; p_title?: string }
        Returns: string
      }
      person_is_pro: { Args: { p_person: string }; Returns: boolean }
      peut_ecrire: {
        Args: { p_actor: string; p_other: string }
        Returns: boolean
      }
      phone_key: { Args: { p_tel: string }; Returns: string }
      prevenir_destinataires: {
        Args: { p_message: string }
        Returns: undefined
      }
      prevenir_mentions: {
        Args: { p_before: Json; p_message: string }
        Returns: undefined
      }
      prospect_attend_reponse: {
        Args: {
          p: Omit<
            Database["public"]["Tables"]["prospects"]["Row"],
            Database["public"]["Tables"]["prospects"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      prospect_balise: {
        Args: {
          p: Omit<
            Database["public"]["Tables"]["prospects"]["Row"],
            Database["public"]["Tables"]["prospects"]["ComputedFields"]
          >
          p_balise: string
        }
        Returns: boolean
      }
      prospect_balises: { Args: { p_note: string }; Returns: string[] }
      prospect_cherche: {
        Args: {
          p: Omit<
            Database["public"]["Tables"]["prospects"]["Row"],
            Database["public"]["Tables"]["prospects"]["ComputedFields"]
          >
          p_q: string
          p_source: string
        }
        Returns: boolean
      }
      prospect_dans_filtre: {
        Args: {
          p: Omit<
            Database["public"]["Tables"]["prospects"]["Row"],
            Database["public"]["Tables"]["prospects"]["ComputedFields"]
          >
          p_filtre: string
        }
        Returns: boolean
      }
      prospect_reseau: {
        Args: {
          p: Omit<
            Database["public"]["Tables"]["prospects"]["Row"],
            Database["public"]["Tables"]["prospects"]["ComputedFields"]
          >
          p_reseau: string
        }
        Returns: boolean
      }
      prospect_suivi: {
        Args: {
          p: Omit<
            Database["public"]["Tables"]["prospects"]["Row"],
            Database["public"]["Tables"]["prospects"]["ComputedFields"]
          >
          p_suivi: string
        }
        Returns: boolean
      }
      prospects_relancer: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      publier_sujet: {
        Args: {
          p_actor: string
          p_audience: Database["public"]["Enums"]["sujet_audience"]
          p_event?: string
          p_media_fond?: boolean
          p_media_kind?: Database["public"]["Enums"]["message_media"]
          p_media_path?: string
          p_mentions?: string[]
          p_mot: string
        }
        Returns: string
      }
      publish_app_update: {
        Args: {
          p_body: string
          p_image_url: string
          p_title: string
          p_version: string
          p_weight: string
        }
        Returns: string
      }
      quitter_conversation: {
        Args: { p_actor: string; p_conversation: string }
        Returns: undefined
      }
      reagir_message: {
        Args: { p_actor: string; p_emoji?: string; p_message: string }
        Returns: undefined
      }
      referral_owner: { Args: { p_code: string }; Returns: string }
      register_push_subscription: {
        Args: { p_auth: string; p_endpoint: string; p_p256dh: string }
        Returns: undefined
      }
      regler_sourdine: {
        Args: { p_actor: string; p_conversation: string; p_muted: boolean }
        Returns: undefined
      }
      rekey_revenue: {
        Args: {
          p_actor: string
          p_check: string
          p_iterations: number
          p_payloads: Json
          p_salt: string
        }
        Returns: undefined
      }
      renommer_groupe: {
        Args: { p_actor: string; p_conversation: string; p_title: string }
        Returns: undefined
      }
      reporting_lancer_quotidien: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      reporting_secret: {
        Args: { p_entity: string; p_environnement: string; p_nom: string }
        Returns: string
      }
      reporting_valider_journee: {
        Args: { p_journee: string }
        Returns: undefined
      }
      reset_revenue_key: { Args: { p_actor: string }; Returns: undefined }
      revenir_a_version_evenement: {
        Args: { p_version: number }
        Returns: number
      }
      seal_revenue:
        | {
            Args: { p_actor: string; p_event: string; p_payload: string }
            Returns: undefined
          }
        | {
            Args: {
              p_actor: string
              p_check: string
              p_event: string
              p_payload: string
            }
            Returns: undefined
          }
      search_similar_events: {
        Args: { search_name: string; search_year?: number; threshold?: number }
        Returns: {
          city: string
          department: string
          end_date: string
          exhibitors: number
          id: string
          image_url: string
          name: string
          score: number
          start_date: string
          tags: string[]
        }[]
      }
      send_daily_new_events: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      send_deadline_reminders: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      send_suggestions: { Args: Record<PropertyKey, never>; Returns: number }
      set_clear_order: {
        Args: {
          p_actor: string
          p_amount: number
          p_event: string
          p_kind: string
        }
        Returns: undefined
      }
      set_stand_amount: {
        Args: { p_actor_id: string; p_amount: number; p_event_id: string }
        Returns: undefined
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      slug_actuel: { Args: { p_slug: string }; Returns: string }
      suggestion_candidates: {
        Args: { p_actor: string }
        Returns: {
          event_id: string
          reason: Json
          score: number
          start_date: string
          strong: boolean
        }[]
      }
      suggestions_for: { Args: { p_actor: string }; Returns: Json }
      sujet_is_open: { Args: { p_conversation: string }; Returns: boolean }
      sujets_du_moment: {
        Args: { p_actor: string }
        Returns: {
          audience: Database["public"]["Enums"]["sujet_audience"]
          author_avatar: string
          author_label: string
          created_at: string
          created_by: string
          event_end: string
          event_id: string
          event_image: string
          event_name: string
          event_start: string
          event_tags: string[]
          expires_at: string
          id: string
          media_kind: Database["public"]["Enums"]["message_media"]
          media_path: string
          mot: string
          participants: number
          seen: boolean
        }[]
      }
      supprimer_message: {
        Args: { p_actor: string; p_message: string }
        Returns: undefined
      }
      valider_festival: { Args: { p_id: string }; Returns: string }
      version_evenement: {
        Args: { p_version: number }
        Returns: {
          after: Json
          before: Json
          field: string
        }[]
      }
      welcome_exhibitors: {
        Args: { p_actor: string }
        Returns: {
          avatar: string
          city: string
          id: string
          name: string
          reason: string
          shared: number
          slug: string
        }[]
      }
      welcome_festivals: {
        Args: { p_actor: string }
        Returns: {
          city: string
          end_date: string
          id: string
          image_url: string
          name: string
          start_date: string
          tags: string[]
        }[]
      }
    }
    Enums: {
      actor_kind: "person" | "entity"
      conversation_kind: "sujet" | "direct" | "groupe"
      entity_type: "exposant" | "festival" | "entreprise"
      membership_role: "owner" | "admin" | "member"
      message_media: "image" | "video"
      note_visibility: "prive" | "amis"
      notification_type:
        | "deadline_reminder"
        | "friend_going"
        | "new_follower"
        | "friend_note"
        | "event_created"
        | "event_updated"
        | "event_image_added"
        | "event_info_added"
        | "new_exposant"
        | "review_reply"
        | "thread_reply"
        | "best_reply"
        | "thread_question"
        | "new_edition"
        | "friend_added_event"
        | "weekly_new_events"
        | "suggestion"
        | "app_update"
        | "app_update_reply"
        | "app_update_comment"
        | "welcome"
        | "mention"
        | "new_message"
        | "daily_new_events"
      participation_status:
        | "interesse"
        | "inscrit"
        | "confirme"
        | "en_cours"
        | "refuse"
        | "annule"
      participation_visibility: "prive" | "amis" | "public"
      sujet_audience: "amis" | "abonnes" | "public"
      thread_audience: "festivalier" | "exposant" | "organisateur"
      user_plan: "free" | "pro"
      user_sex: "homme" | "femme" | "indefini"
      user_type: "exposant" | "public"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      actor_kind: ["person", "entity"],
      conversation_kind: ["sujet", "direct", "groupe"],
      entity_type: ["exposant", "festival", "entreprise"],
      membership_role: ["owner", "admin", "member"],
      message_media: ["image", "video"],
      note_visibility: ["prive", "amis"],
      notification_type: [
        "deadline_reminder",
        "friend_going",
        "new_follower",
        "friend_note",
        "event_created",
        "event_updated",
        "event_image_added",
        "event_info_added",
        "new_exposant",
        "review_reply",
        "thread_reply",
        "best_reply",
        "thread_question",
        "new_edition",
        "friend_added_event",
        "weekly_new_events",
        "suggestion",
        "app_update",
        "app_update_reply",
        "app_update_comment",
        "welcome",
        "mention",
        "new_message",
        "daily_new_events",
      ],
      participation_status: [
        "interesse",
        "inscrit",
        "confirme",
        "en_cours",
        "refuse",
        "annule",
      ],
      participation_visibility: ["prive", "amis", "public"],
      sujet_audience: ["amis", "abonnes", "public"],
      thread_audience: ["festivalier", "exposant", "organisateur"],
      user_plan: ["free", "pro"],
      user_sex: ["homme", "femme", "indefini"],
      user_type: ["exposant", "public"],
    },
  },
} as const

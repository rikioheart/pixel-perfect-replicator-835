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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      accounting: {
        Row: {
          activity_id: string | null
          association_share: number
          created_at: string
          event_id: string | null
          gross_revenue: number
          id: string
          label: string | null
          professional_id: string | null
          professional_paid_at: string | null
          professional_share: number
          recorded_on: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activity_id?: string | null
          association_share?: number
          created_at?: string
          event_id?: string | null
          gross_revenue?: number
          id?: string
          label?: string | null
          professional_id?: string | null
          professional_paid_at?: string | null
          professional_share?: number
          recorded_on?: string
          updated_at?: string
        }
        Update: {
          activity_id?: string | null
          association_share?: number
          created_at?: string
          event_id?: string | null
          gross_revenue?: number
          id?: string
          label?: string | null
          professional_id?: string | null
          professional_paid_at?: string | null
          professional_share?: number
          recorded_on?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounting_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounting_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      activities: {
        Row: {
          address: string | null
          before_coming: string | null
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          capacity: number | null
          category: string
          created_at: string
          created_by: string | null
          date: string | null
          description: string | null
          dog_policy: string
          eligible_for_loyalty: boolean
          equipment: string | null
          event_id: string | null
          for_you_if: string | null
          id: string
          image_url: string | null
          is_public: boolean
          location: string | null
          max_dogs: number | null
          price_member: number
          price_public: number
          professional_id: string | null
          professional_ids: string[]
          project_id: string | null
          referent_id: string | null
          requires_validation: boolean
          status: string
          terrain_reservation_id: string | null
          title: string
          to_bring: string | null
          type: string
          updated_at: string
          waitlist_enabled: boolean
          with_your_dog: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          before_coming?: string | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          capacity?: number | null
          category?: string
          created_at?: string
          created_by?: string | null
          date?: string | null
          description?: string | null
          dog_policy?: string
          eligible_for_loyalty?: boolean
          equipment?: string | null
          event_id?: string | null
          for_you_if?: string | null
          id?: string
          image_url?: string | null
          is_public?: boolean
          location?: string | null
          max_dogs?: number | null
          price_member?: number
          price_public?: number
          professional_id?: string | null
          professional_ids?: string[]
          project_id?: string | null
          referent_id?: string | null
          requires_validation?: boolean
          status?: string
          terrain_reservation_id?: string | null
          title: string
          to_bring?: string | null
          type?: string
          updated_at?: string
          waitlist_enabled?: boolean
          with_your_dog?: string | null
        }
        Update: {
          address?: string | null
          before_coming?: string | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          capacity?: number | null
          category?: string
          created_at?: string
          created_by?: string | null
          date?: string | null
          description?: string | null
          dog_policy?: string
          eligible_for_loyalty?: boolean
          equipment?: string | null
          event_id?: string | null
          for_you_if?: string | null
          id?: string
          image_url?: string | null
          is_public?: boolean
          location?: string | null
          max_dogs?: number | null
          price_member?: number
          price_public?: number
          professional_id?: string | null
          professional_ids?: string[]
          project_id?: string | null
          referent_id?: string | null
          requires_validation?: boolean
          status?: string
          terrain_reservation_id?: string | null
          title?: string
          to_bring?: string | null
          type?: string
          updated_at?: string
          waitlist_enabled?: boolean
          with_your_dog?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activities_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_referent_id_fkey"
            columns: ["referent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_referent_id_fkey"
            columns: ["referent_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_terrain_reservation_id_fkey"
            columns: ["terrain_reservation_id"]
            isOneToOne: false
            referencedRelation: "terrain_reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      activity_team: {
        Row: {
          activity_id: string
          created_at: string
          created_by: string | null
          id: string
          note: string | null
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          role: string
          user_id: string
        }
        Update: {
          activity_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_team_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_team_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_team_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      advantage_claims: {
        Row: {
          advantage_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          advantage_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          advantage_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "advantage_claims_advantage_id_fkey"
            columns: ["advantage_id"]
            isOneToOne: false
            referencedRelation: "advantages"
            referencedColumns: ["id"]
          },
        ]
      }
      advantages: {
        Row: {
          conditions: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_public: boolean
          kind: string
          partner_name: string | null
          professional_id: string | null
          promo_code: string | null
          quantity: number | null
          status: string
          title: string
          updated_at: string
          valid_from: string | null
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          conditions?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_public?: boolean
          kind?: string
          partner_name?: string | null
          professional_id?: string | null
          promo_code?: string | null
          quantity?: number | null
          status?: string
          title: string
          updated_at?: string
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          conditions?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_public?: boolean
          kind?: string
          partner_name?: string | null
          professional_id?: string | null
          promo_code?: string | null
          quantity?: number | null
          status?: string
          title?: string
          updated_at?: string
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "advantages_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "advantages_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      ag_attendance: {
        Row: {
          id: string
          member_id: string
          proxy_holder_id: string | null
          record_id: string
          recorded_at: string
          recorded_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          member_id: string
          proxy_holder_id?: string | null
          record_id: string
          recorded_at?: string
          recorded_by?: string | null
          status: string
        }
        Update: {
          id?: string
          member_id?: string
          proxy_holder_id?: string | null
          record_id?: string
          recorded_at?: string
          recorded_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ag_attendance_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ag_attendance_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ag_attendance_proxy_holder_id_fkey"
            columns: ["proxy_holder_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ag_attendance_proxy_holder_id_fkey"
            columns: ["proxy_holder_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ag_attendance_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "governance_records"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_suggestions: {
        Row: {
          action: string
          context_id: string | null
          context_type: string | null
          created_at: string
          final_text: string | null
          id: string
          proposal: string
          status: string
          user_id: string
          validated_at: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          context_id?: string | null
          context_type?: string | null
          created_at?: string
          final_text?: string | null
          id?: string
          proposal: string
          status?: string
          user_id?: string
          validated_at?: string | null
        }
        Update: {
          action?: string
          context_id?: string | null
          context_type?: string | null
          created_at?: string
          final_text?: string | null
          id?: string
          proposal?: string
          status?: string
          user_id?: string
          validated_at?: string | null
        }
        Relationships: []
      }
      association_updates: {
        Row: {
          body: string | null
          created_at: string
          created_by: string | null
          id: string
          is_public: boolean
          kind: string
          project_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_public?: boolean
          kind: string
          project_id?: string | null
          title: string
        }
        Update: {
          body?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_public?: boolean
          kind?: string
          project_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "association_updates_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string | null
          id: string
          metadata: Json | null
          new_values: Json | null
          old_values: Json | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          metadata?: Json | null
          new_values?: Json | null
          old_values?: Json | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          metadata?: Json | null
          new_values?: Json | null
          old_values?: Json | null
        }
        Relationships: []
      }
      blog_posts: {
        Row: {
          attachment_name: string | null
          attachment_path: string | null
          author_id: string | null
          content: string | null
          cover_url: string | null
          created_at: string
          excerpt: string | null
          id: string
          published_at: string | null
          review_note: string | null
          slug: string | null
          status: string
          submitted_at: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attachment_name?: string | null
          attachment_path?: string | null
          author_id?: string | null
          content?: string | null
          cover_url?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          published_at?: string | null
          review_note?: string | null
          slug?: string | null
          status?: string
          submitted_at?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          attachment_name?: string | null
          attachment_path?: string | null
          author_id?: string | null
          content?: string | null
          cover_url?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          published_at?: string | null
          review_note?: string | null
          slug?: string | null
          status?: string
          submitted_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      bureau_communications: {
        Row: {
          activity_id: string | null
          body: string | null
          channel: string
          contest_id: string | null
          created_at: string
          created_by: string | null
          event_id: string | null
          formation_id: string | null
          id: string
          internal_notes: string | null
          owner_id: string | null
          project_id: string | null
          published_update_id: string | null
          status: string
          target_audience: string
          target_date: string | null
          task_id: string | null
          title: string
          updated_at: string
          validated_at: string | null
          validated_by: string | null
          visuals_url: string | null
        }
        ComputedFields: never
        Insert: {
          activity_id?: string | null
          body?: string | null
          channel?: string
          contest_id?: string | null
          created_at?: string
          created_by?: string | null
          event_id?: string | null
          formation_id?: string | null
          id?: string
          internal_notes?: string | null
          owner_id?: string | null
          project_id?: string | null
          published_update_id?: string | null
          status?: string
          target_audience?: string
          target_date?: string | null
          task_id?: string | null
          title: string
          updated_at?: string
          validated_at?: string | null
          validated_by?: string | null
          visuals_url?: string | null
        }
        Update: {
          activity_id?: string | null
          body?: string | null
          channel?: string
          contest_id?: string | null
          created_at?: string
          created_by?: string | null
          event_id?: string | null
          formation_id?: string | null
          id?: string
          internal_notes?: string | null
          owner_id?: string | null
          project_id?: string | null
          published_update_id?: string | null
          status?: string
          target_audience?: string
          target_date?: string | null
          task_id?: string | null
          title?: string
          updated_at?: string
          validated_at?: string | null
          validated_by?: string | null
          visuals_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bureau_communications_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bureau_communications_contest_id_fkey"
            columns: ["contest_id"]
            isOneToOne: false
            referencedRelation: "contests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bureau_communications_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bureau_communications_formation_id_fkey"
            columns: ["formation_id"]
            isOneToOne: false
            referencedRelation: "formations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bureau_communications_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bureau_communications_published_update_id_fkey"
            columns: ["published_update_id"]
            isOneToOne: false
            referencedRelation: "association_updates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bureau_communications_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      bureau_objective_links: {
        Row: {
          created_at: string
          created_by: string
          entity_id: string
          entity_type: string
          id: string
          objective_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          entity_id: string
          entity_type: string
          id?: string
          objective_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          entity_id?: string
          entity_type?: string
          id?: string
          objective_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bureau_objective_links_objective_id_fkey"
            columns: ["objective_id"]
            isOneToOne: false
            referencedRelation: "bureau_objectives"
            referencedColumns: ["id"]
          },
        ]
      }
      bureau_objectives: {
        Row: {
          achievable: string
          bureau_function: string
          created_at: string
          created_by: string
          declared_at: string | null
          declared_by: string | null
          due_date: string | null
          id: string
          measurable: string
          owner_id: string | null
          progress_percent: number
          relevant: string
          specific: string
          status: string
          title: string
          updated_at: string
          validated_at: string | null
          validated_by: string | null
        }
        ComputedFields: never
        Insert: {
          achievable?: string
          bureau_function: string
          created_at?: string
          created_by?: string
          declared_at?: string | null
          declared_by?: string | null
          due_date?: string | null
          id?: string
          measurable?: string
          owner_id?: string | null
          progress_percent?: number
          relevant?: string
          specific?: string
          status?: string
          title: string
          updated_at?: string
          validated_at?: string | null
          validated_by?: string | null
        }
        Update: {
          achievable?: string
          bureau_function?: string
          created_at?: string
          created_by?: string
          declared_at?: string | null
          declared_by?: string | null
          due_date?: string | null
          id?: string
          measurable?: string
          owner_id?: string | null
          progress_percent?: number
          relevant?: string
          specific?: string
          status?: string
          title?: string
          updated_at?: string
          validated_at?: string | null
          validated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bureau_objectives_declared_by_fkey"
            columns: ["declared_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bureau_objectives_declared_by_fkey"
            columns: ["declared_by"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bureau_objectives_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bureau_objectives_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bureau_objectives_validated_by_fkey"
            columns: ["validated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bureau_objectives_validated_by_fkey"
            columns: ["validated_by"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_feeds: {
        Row: {
          created_at: string
          token_hash: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          token_hash: string
          user_id: string
        }
        Update: {
          created_at?: string
          token_hash?: string
          user_id?: string
        }
        Relationships: []
      }
      comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          edited_at: string | null
          entity_id: string
          entity_type: string
          id: string
          moderated_at: string | null
          moderated_by: string | null
          moderation_note: string | null
          moderation_status: string
          report_reason: string | null
          reported_at: string | null
          reported_by: string | null
          sensitivity: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          edited_at?: string | null
          entity_id: string
          entity_type: string
          id?: string
          moderated_at?: string | null
          moderated_by?: string | null
          moderation_note?: string | null
          moderation_status?: string
          report_reason?: string | null
          reported_at?: string | null
          reported_by?: string | null
          sensitivity?: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          edited_at?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          moderated_at?: string | null
          moderated_by?: string | null
          moderation_note?: string | null
          moderation_status?: string
          report_reason?: string | null
          reported_at?: string | null
          reported_by?: string | null
          sensitivity?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      config_options: {
        Row: {
          code: string
          color: string | null
          created_at: string
          description: string | null
          family: string
          id: string
          is_active: boolean
          is_system: boolean
          label: string
          metadata: NonNullable<Json>
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          color?: string | null
          created_at?: string
          description?: string | null
          family: string
          id?: string
          is_active?: boolean
          is_system?: boolean
          label: string
          metadata?: NonNullable<Json>
          sort_order?: number
          updated_at?: string
        }
        Update: {
          code?: string
          color?: string | null
          created_at?: string
          description?: string | null
          family?: string
          id?: string
          is_active?: boolean
          is_system?: boolean
          label?: string
          metadata?: NonNullable<Json>
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      contests: {
        Row: {
          created_at: string
          description: string | null
          end_date: string | null
          id: string
          prizes: NonNullable<Json>
          start_date: string | null
          status: string
          title: string
          type: string
          updated_at: string
          winners: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          prizes?: NonNullable<Json>
          start_date?: string | null
          status?: string
          title: string
          type?: string
          updated_at?: string
          winners?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          prizes?: NonNullable<Json>
          start_date?: string | null
          status?: string
          title?: string
          type?: string
          updated_at?: string
          winners?: NonNullable<Json>
        }
        Relationships: []
      }
      contributions: {
        Row: {
          bureau_reply: string | null
          completed_at: string | null
          contribution_type: string
          created_at: string
          description: string | null
          estimated_time: string | null
          id: string
          project_id: string | null
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bureau_reply?: string | null
          completed_at?: string | null
          contribution_type: string
          created_at?: string
          description?: string | null
          estimated_time?: string | null
          id?: string
          project_id?: string | null
          status?: string
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          bureau_reply?: string | null
          completed_at?: string | null
          contribution_type?: string
          created_at?: string
          description?: string | null
          estimated_time?: string | null
          id?: string
          project_id?: string | null
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contributions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contributions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contributions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      delegations: {
        Row: {
          created_at: string
          delegate_id: string
          delegator_id: string
          ends_at: string
          id: string
          permission_code: string
          reason: string
          revoked_at: string | null
          revoked_by: string | null
          scope_id: string
          scope_type: string
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delegate_id: string
          delegator_id: string
          ends_at: string
          id?: string
          permission_code: string
          reason: string
          revoked_at?: string | null
          revoked_by?: string | null
          scope_id: string
          scope_type: string
          starts_at?: string
        }
        Update: {
          created_at?: string
          delegate_id?: string
          delegator_id?: string
          ends_at?: string
          id?: string
          permission_code?: string
          reason?: string
          revoked_at?: string | null
          revoked_by?: string | null
          scope_id?: string
          scope_type?: string
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "delegations_delegate_id_fkey"
            columns: ["delegate_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delegations_delegate_id_fkey"
            columns: ["delegate_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delegations_delegator_id_fkey"
            columns: ["delegator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delegations_delegator_id_fkey"
            columns: ["delegator_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          archived_at: string | null
          category: string | null
          context_id: string | null
          context_type: string | null
          created_at: string
          file_name: string | null
          id: string
          mime_type: string | null
          proof_type: string | null
          sensitivity: string
          service: string | null
          storage_path: string | null
          title: string
          updated_at: string
          uploaded_by: string | null
          url: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          category?: string | null
          context_id?: string | null
          context_type?: string | null
          created_at?: string
          file_name?: string | null
          id?: string
          mime_type?: string | null
          proof_type?: string | null
          sensitivity?: string
          service?: string | null
          storage_path?: string | null
          title: string
          updated_at?: string
          uploaded_by?: string | null
          url: string
          visibility?: string
        }
        Update: {
          archived_at?: string | null
          category?: string | null
          context_id?: string | null
          context_type?: string | null
          created_at?: string
          file_name?: string | null
          id?: string
          mime_type?: string | null
          proof_type?: string | null
          sensitivity?: string
          service?: string | null
          storage_path?: string | null
          title?: string
          updated_at?: string
          uploaded_by?: string | null
          url?: string
          visibility?: string
        }
        Relationships: []
      }
      dog_goals: {
        Row: {
          created_at: string
          created_by: string | null
          dog_id: string
          id: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          dog_id: string
          id?: string
          status?: string
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          dog_id?: string
          id?: string
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "dog_goals_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
        ]
      }
      dog_indicators: {
        Row: {
          category: string
          created_at: string
          created_by: string | null
          dog_id: string
          family: string
          id: string
          label: string
          note: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          created_by?: string | null
          dog_id: string
          family: string
          id?: string
          label: string
          note?: string | null
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string | null
          dog_id?: string
          family?: string
          id?: string
          label?: string
          note?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dog_indicators_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
        ]
      }
      dog_observations: {
        Row: {
          author_id: string
          body: string
          created_at: string
          dog_id: string
          id: string
          sensitivity: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string
          body: string
          created_at?: string
          dog_id: string
          id?: string
          sensitivity?: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          dog_id?: string
          id?: string
          sensitivity?: string
        }
        Relationships: [
          {
            foreignKeyName: "dog_observations_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
        ]
      }
      dog_professional_access: {
        Row: {
          can_activities: boolean
          can_goals: boolean
          can_identity: boolean
          can_info: boolean
          can_observations: boolean
          context: string | null
          created_at: string
          dog_id: string
          expires_at: string | null
          granted_by: string | null
          id: string
          professional_id: string
          revoked: boolean
          revoked_at: string | null
          revoked_by: string | null
          sensitivity: string
          source_access_id: string | null
        }
        ComputedFields: never
        Insert: {
          can_activities?: boolean
          can_goals?: boolean
          can_identity?: boolean
          can_info?: boolean
          can_observations?: boolean
          context?: string | null
          created_at?: string
          dog_id: string
          expires_at?: string | null
          granted_by?: string | null
          id?: string
          professional_id: string
          revoked?: boolean
          revoked_at?: string | null
          revoked_by?: string | null
          sensitivity?: string
          source_access_id?: string | null
        }
        Update: {
          can_activities?: boolean
          can_goals?: boolean
          can_identity?: boolean
          can_info?: boolean
          can_observations?: boolean
          context?: string | null
          created_at?: string
          dog_id?: string
          expires_at?: string | null
          granted_by?: string | null
          id?: string
          professional_id?: string
          revoked?: boolean
          revoked_at?: string | null
          revoked_by?: string | null
          sensitivity?: string
          source_access_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dog_professional_access_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dog_professional_access_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dog_professional_access_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dog_professional_access_source_access_id_fkey"
            columns: ["source_access_id"]
            isOneToOne: false
            referencedRelation: "dog_professional_access"
            referencedColumns: ["id"]
          },
        ]
      }
      dog_referents: {
        Row: {
          created_at: string
          created_by: string | null
          dog_id: string
          id: string
          professional_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          dog_id: string
          id?: string
          professional_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          dog_id?: string
          id?: string
          professional_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dog_referents_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dog_referents_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dog_referents_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      dogs: {
        Row: {
          archived_at: string | null
          archived_reason: string | null
          arrival_date: string | null
          birth_date: string | null
          birth_estimated: boolean
          breed: string | null
          character: string | null
          coat_color: string | null
          created_at: string
          household_id: string | null
          id: string
          identification: string | null
          keeper_person_id: string | null
          living_environment: string | null
          name: string
          needs: string | null
          owner_id: string
          photo_url: string | null
          private_sections: string[]
          referent_can_share_followup: boolean
          sex: string | null
          sterilization: string
          updated_at: string
          useful_information: string | null
          visibility: string
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          archived_reason?: string | null
          arrival_date?: string | null
          birth_date?: string | null
          birth_estimated?: boolean
          breed?: string | null
          character?: string | null
          coat_color?: string | null
          created_at?: string
          household_id?: string | null
          id?: string
          identification?: string | null
          keeper_person_id?: string | null
          living_environment?: string | null
          name: string
          needs?: string | null
          owner_id: string
          photo_url?: string | null
          private_sections?: string[]
          referent_can_share_followup?: boolean
          sex?: string | null
          sterilization?: string
          updated_at?: string
          useful_information?: string | null
          visibility?: string
          weight_kg?: number | null
        }
        Update: {
          archived_at?: string | null
          archived_reason?: string | null
          arrival_date?: string | null
          birth_date?: string | null
          birth_estimated?: boolean
          breed?: string | null
          character?: string | null
          coat_color?: string | null
          created_at?: string
          household_id?: string | null
          id?: string
          identification?: string | null
          keeper_person_id?: string | null
          living_environment?: string | null
          name?: string
          needs?: string | null
          owner_id?: string
          photo_url?: string | null
          private_sections?: string[]
          referent_can_share_followup?: boolean
          sex?: string | null
          sterilization?: string
          updated_at?: string
          useful_information?: string | null
          visibility?: string
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "dogs_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dogs_keeper_person_id_fkey"
            columns: ["keeper_person_id"]
            isOneToOne: false
            referencedRelation: "household_children"
            referencedColumns: ["id"]
          },
        ]
      }
      entity_mairies: {
        Row: {
          created_at: string
          created_by: string | null
          entity_id: string
          entity_type: string
          id: string
          mairie_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          entity_id: string
          entity_type: string
          id?: string
          mairie_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          mairie_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "entity_mairies_mairie_id_fkey"
            columns: ["mairie_id"]
            isOneToOne: false
            referencedRelation: "mairies"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          address: string | null
          before_coming: string | null
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          capacity: number | null
          created_at: string
          created_by: string | null
          description: string | null
          dog_policy: string
          end_date: string | null
          event_type: string
          financial_summary: NonNullable<Json>
          for_you_if: string | null
          id: string
          image_url: string | null
          location: string | null
          max_dogs: number | null
          price_member: number
          price_public: number
          professional_id: string | null
          professional_ids: string[]
          project_id: string | null
          referent_id: string | null
          requires_validation: boolean
          start_date: string | null
          status: string
          title: string
          to_bring: string | null
          updated_at: string
          visibility: string
          waitlist_enabled: boolean
          with_your_dog: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          before_coming?: string | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          capacity?: number | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          dog_policy?: string
          end_date?: string | null
          event_type?: string
          financial_summary?: NonNullable<Json>
          for_you_if?: string | null
          id?: string
          image_url?: string | null
          location?: string | null
          max_dogs?: number | null
          price_member?: number
          price_public?: number
          professional_id?: string | null
          professional_ids?: string[]
          project_id?: string | null
          referent_id?: string | null
          requires_validation?: boolean
          start_date?: string | null
          status?: string
          title: string
          to_bring?: string | null
          updated_at?: string
          visibility?: string
          waitlist_enabled?: boolean
          with_your_dog?: string | null
        }
        Update: {
          address?: string | null
          before_coming?: string | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          capacity?: number | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          dog_policy?: string
          end_date?: string | null
          event_type?: string
          financial_summary?: NonNullable<Json>
          for_you_if?: string | null
          id?: string
          image_url?: string | null
          location?: string | null
          max_dogs?: number | null
          price_member?: number
          price_public?: number
          professional_id?: string | null
          professional_ids?: string[]
          project_id?: string | null
          referent_id?: string | null
          requires_validation?: boolean
          start_date?: string | null
          status?: string
          title?: string
          to_bring?: string | null
          updated_at?: string
          visibility?: string
          waitlist_enabled?: boolean
          with_your_dog?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_referent_id_fkey"
            columns: ["referent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_referent_id_fkey"
            columns: ["referent_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_entries: {
        Row: {
          activity_id: string | null
          amount: number
          category: string
          created_at: string
          created_by: string | null
          description: string | null
          direction: string
          entry_date: string
          external_ref: string | null
          external_source: string | null
          id: string
          internal_note: string | null
          membership_id: string | null
          payment_method: string | null
          person_id: string | null
          project_id: string | null
          receipt_url: string | null
          reimbursement_id: string | null
          reservation_id: string | null
          status: string
          task_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activity_id?: string | null
          amount: number
          category: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          direction: string
          entry_date?: string
          external_ref?: string | null
          external_source?: string | null
          id?: string
          internal_note?: string | null
          membership_id?: string | null
          payment_method?: string | null
          person_id?: string | null
          project_id?: string | null
          receipt_url?: string | null
          reimbursement_id?: string | null
          reservation_id?: string | null
          status?: string
          task_id?: string | null
          updated_at?: string
        }
        Update: {
          activity_id?: string | null
          amount?: number
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          direction?: string
          entry_date?: string
          external_ref?: string | null
          external_source?: string | null
          id?: string
          internal_note?: string | null
          membership_id?: string | null
          payment_method?: string | null
          person_id?: string | null
          project_id?: string | null
          receipt_url?: string | null
          reimbursement_id?: string | null
          reservation_id?: string | null
          status?: string
          task_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "finance_entries_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "finance_entries_membership_id_fkey"
            columns: ["membership_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "finance_entries_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "finance_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "finance_entries_reimbursement_id_fkey"
            columns: ["reimbursement_id"]
            isOneToOne: false
            referencedRelation: "reimbursements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "finance_entries_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "terrain_reservations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "finance_entries_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      form_responses: {
        Row: {
          answers: NonNullable<Json>
          candidate_person_id: string | null
          consent_given: boolean
          created_at: string
          form_id: string
          id: string
          match_status: string
          respondent_email: string | null
          respondent_name: string | null
          respondent_user_id: string | null
          reviewed_at: string | null
          reviewed_by: string | null
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          candidate_person_id?: string | null
          consent_given?: boolean
          created_at?: string
          form_id: string
          id?: string
          match_status?: string
          respondent_email?: string | null
          respondent_name?: string | null
          respondent_user_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
        }
        Update: {
          answers?: NonNullable<Json>
          candidate_person_id?: string | null
          consent_given?: boolean
          created_at?: string
          form_id?: string
          id?: string
          match_status?: string
          respondent_email?: string | null
          respondent_name?: string | null
          respondent_user_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "form_responses_candidate_person_id_fkey"
            columns: ["candidate_person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "form_responses_form_id_fkey"
            columns: ["form_id"]
            isOneToOne: false
            referencedRelation: "forms"
            referencedColumns: ["id"]
          },
        ]
      }
      formation_registrations: {
        Row: {
          created_at: string
          formation_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          formation_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          formation_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "formation_registrations_formation_id_fkey"
            columns: ["formation_id"]
            isOneToOne: false
            referencedRelation: "formations"
            referencedColumns: ["id"]
          },
        ]
      }
      formations: {
        Row: {
          capacity: number | null
          created_at: string
          created_by: string | null
          date: string | null
          description: string | null
          duration_minutes: number | null
          format: string
          id: string
          live_link: string | null
          location: string | null
          project_id: string | null
          referent_id: string | null
          speaker_name: string | null
          start_time: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          capacity?: number | null
          created_at?: string
          created_by?: string | null
          date?: string | null
          description?: string | null
          duration_minutes?: number | null
          format?: string
          id?: string
          live_link?: string | null
          location?: string | null
          project_id?: string | null
          referent_id?: string | null
          speaker_name?: string | null
          start_time?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          capacity?: number | null
          created_at?: string
          created_by?: string | null
          date?: string | null
          description?: string | null
          duration_minutes?: number | null
          format?: string
          id?: string
          live_link?: string | null
          location?: string | null
          project_id?: string | null
          referent_id?: string | null
          speaker_name?: string | null
          start_time?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "formations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "formations_referent_id_fkey"
            columns: ["referent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "formations_referent_id_fkey"
            columns: ["referent_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      forms: {
        Row: {
          audience: string
          consent_required: boolean
          contact: string | null
          context_id: string | null
          context_type: string | null
          created_at: string
          created_by: string | null
          data_usage: string
          external_url: string | null
          fields: NonNullable<Json>
          id: string
          kind: string
          purpose: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audience?: string
          consent_required?: boolean
          contact?: string | null
          context_id?: string | null
          context_type?: string | null
          created_at?: string
          created_by?: string | null
          data_usage: string
          external_url?: string | null
          fields?: NonNullable<Json>
          id?: string
          kind?: string
          purpose: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          audience?: string
          consent_required?: boolean
          contact?: string | null
          context_id?: string | null
          context_type?: string | null
          created_at?: string
          created_by?: string | null
          data_usage?: string
          external_url?: string | null
          fields?: NonNullable<Json>
          id?: string
          kind?: string
          purpose?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      governance_records: {
        Row: {
          created_at: string
          created_by: string | null
          decisions: string | null
          follow_up: string | null
          id: string
          kind: string
          meeting_at: string | null
          meeting_date: string
          summary: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          decisions?: string | null
          follow_up?: string | null
          id?: string
          kind?: string
          meeting_at?: string | null
          meeting_date?: string
          summary?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          decisions?: string | null
          follow_up?: string | null
          id?: string
          kind?: string
          meeting_at?: string | null
          meeting_date?: string
          summary?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      help_guides: {
        Row: {
          author_id: string | null
          content: string
          created_at: string
          id: string
          module: string
          review_comment: string | null
          reviewed_by: string | null
          role_scopes: string[]
          status: string
          summary: string | null
          title: string
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          content?: string
          created_at?: string
          id?: string
          module?: string
          review_comment?: string | null
          reviewed_by?: string | null
          role_scopes?: string[]
          status?: string
          summary?: string | null
          title: string
          updated_at?: string
          visibility?: string
        }
        Update: {
          author_id?: string | null
          content?: string
          created_at?: string
          id?: string
          module?: string
          review_comment?: string | null
          reviewed_by?: string | null
          role_scopes?: string[]
          status?: string
          summary?: string | null
          title?: string
          updated_at?: string
          visibility?: string
        }
        Relationships: []
      }
      help_requests: {
        Row: {
          created_at: string
          entity_id: string | null
          entity_type: string | null
          handled_by: string | null
          id: string
          message: string
          response: string | null
          skills: string[]
          status: string
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          handled_by?: string | null
          id?: string
          message: string
          response?: string | null
          skills?: string[]
          status?: string
          type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          handled_by?: string | null
          id?: string
          message?: string
          response?: string | null
          skills?: string[]
          status?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "help_requests_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "help_requests_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      household_children: {
        Row: {
          birth_date: string | null
          birth_year: number | null
          created_at: string
          first_name: string
          household_id: string
          id: string
          last_name: string | null
          relation: string
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          birth_year?: number | null
          created_at?: string
          first_name: string
          household_id: string
          id?: string
          last_name?: string | null
          relation?: string
        }
        Update: {
          birth_date?: string | null
          birth_year?: number | null
          created_at?: string
          first_name?: string
          household_id?: string
          id?: string
          last_name?: string | null
          relation?: string
        }
        Relationships: [
          {
            foreignKeyName: "household_children_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      household_members: {
        Row: {
          created_at: string
          household_id: string
          id: string
          person_id: string | null
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          household_id: string
          id?: string
          person_id?: string | null
          role?: string
          user_id: string
        }
        Update: {
          created_at?: string
          household_id?: string
          id?: string
          person_id?: string | null
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "household_members_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "household_members_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "household_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "household_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      households: {
        Row: {
          children_count: number | null
          children_presence: string
          created_at: string
          created_by: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          children_count?: number | null
          children_presence?: string
          created_at?: string
          created_by?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          children_count?: number | null
          children_presence?: string
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      in_app_notifications: {
        Row: {
          created_at: string
          entity_id: string | null
          entity_type: string | null
          id: string
          is_read: boolean
          kind: string
          link_url: string | null
          message: string | null
          read_at: string | null
          recipient_id: string
          sender_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          is_read?: boolean
          kind?: string
          link_url?: string | null
          message?: string | null
          read_at?: string | null
          recipient_id: string
          sender_id?: string | null
          title: string
        }
        Update: {
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          is_read?: boolean
          kind?: string
          link_url?: string | null
          message?: string | null
          read_at?: string | null
          recipient_id?: string
          sender_id?: string | null
          title?: string
        }
        Relationships: []
      }
      integration_events: {
        Row: {
          candidates: Json | null
          created_at: string
          created_by: string | null
          entity_id: string | null
          entity_type: string | null
          external_id: string | null
          id: string
          message: string | null
          outcome: string
          payload: Json | null
          resolved_at: string | null
          resolved_by: string | null
          source: string
        }
        ComputedFields: never
        Insert: {
          candidates?: Json | null
          created_at?: string
          created_by?: string | null
          entity_id?: string | null
          entity_type?: string | null
          external_id?: string | null
          id?: string
          message?: string | null
          outcome: string
          payload?: Json | null
          resolved_at?: string | null
          resolved_by?: string | null
          source: string
        }
        Update: {
          candidates?: Json | null
          created_at?: string
          created_by?: string | null
          entity_id?: string | null
          entity_type?: string | null
          external_id?: string | null
          id?: string
          message?: string | null
          outcome?: string
          payload?: Json | null
          resolved_at?: string | null
          resolved_by?: string | null
          source?: string
        }
        Relationships: []
      }
      inventory: {
        Row: {
          alert_threshold: number
          archive_reason: string | null
          archived_at: string | null
          category: string | null
          condition: string | null
          created_at: string
          description: string | null
          document_url: string | null
          id: string
          location: string | null
          name: string
          quantity: number
          referent_person_id: string | null
          type: string | null
          unit_price: number | null
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          alert_threshold?: number
          archive_reason?: string | null
          archived_at?: string | null
          category?: string | null
          condition?: string | null
          created_at?: string
          description?: string | null
          document_url?: string | null
          id?: string
          location?: string | null
          name: string
          quantity?: number
          referent_person_id?: string | null
          type?: string | null
          unit_price?: number | null
          updated_at?: string
          visibility?: string
        }
        Update: {
          alert_threshold?: number
          archive_reason?: string | null
          archived_at?: string | null
          category?: string | null
          condition?: string | null
          created_at?: string
          description?: string | null
          document_url?: string | null
          id?: string
          location?: string | null
          name?: string
          quantity?: number
          referent_person_id?: string | null
          type?: string | null
          unit_price?: number | null
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_referent_person_id_fkey"
            columns: ["referent_person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_movements: {
        Row: {
          actor_id: string | null
          created_at: string
          id: string
          inventory_id: string
          quantity_change: number
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          id?: string
          inventory_id: string
          quantity_change: number
          reason?: string | null
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          id?: string
          inventory_id?: string
          quantity_change?: number
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_movements_inventory_id_fkey"
            columns: ["inventory_id"]
            isOneToOne: false
            referencedRelation: "inventory"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_reservations: {
        Row: {
          activity_id: string | null
          created_at: string
          created_by: string | null
          decided_at: string | null
          decided_by: string | null
          end_date: string | null
          event_id: string | null
          id: string
          inventory_id: string
          notes: string | null
          project_id: string | null
          quantity: number
          start_date: string
          status: string
          task_id: string | null
        }
        ComputedFields: never
        Insert: {
          activity_id?: string | null
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          end_date?: string | null
          event_id?: string | null
          id?: string
          inventory_id: string
          notes?: string | null
          project_id?: string | null
          quantity: number
          start_date?: string
          status?: string
          task_id?: string | null
        }
        Update: {
          activity_id?: string | null
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          end_date?: string | null
          event_id?: string | null
          id?: string
          inventory_id?: string
          notes?: string | null
          project_id?: string | null
          quantity?: number
          start_date?: string
          status?: string
          task_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_reservations_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_reservations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_reservations_inventory_id_fkey"
            columns: ["inventory_id"]
            isOneToOne: false
            referencedRelation: "inventory"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_reservations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_reservations_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      job_sheets: {
        Row: {
          archived_at: string | null
          created_at: string
          daily_actions: string | null
          id: string
          member_id: string
          modules: string[]
          notes: string | null
          responsibilities: string | null
          role_title: string
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          daily_actions?: string | null
          id?: string
          member_id: string
          modules?: string[]
          notes?: string | null
          responsibilities?: string | null
          role_title: string
          updated_at?: string
          visibility?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          daily_actions?: string | null
          id?: string
          member_id?: string
          modules?: string[]
          notes?: string | null
          responsibilities?: string | null
          role_title?: string
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_sheets_member_id_profiles_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_sheets_member_id_profiles_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      loyalty_cards: {
        Row: {
          created_at: string
          id: string
          member_id: string
          qr_code: string
          total_stamps: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          member_id: string
          qr_code?: string
          total_stamps?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          member_id?: string
          qr_code?: string
          total_stamps?: number
          updated_at?: string
        }
        Relationships: []
      }
      loyalty_rules: {
        Row: {
          activity_id: string | null
          code: string | null
          created_at: string
          description: string | null
          eligible_membership_types: string[]
          event_id: string | null
          id: string
          is_active: boolean
          label: string | null
          match_code: string | null
          priority: number
          reward_label: string | null
          scope: string
          stamps_given: number
          tier_threshold: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activity_id?: string | null
          code?: string | null
          created_at?: string
          description?: string | null
          eligible_membership_types?: string[]
          event_id?: string | null
          id?: string
          is_active?: boolean
          label?: string | null
          match_code?: string | null
          priority?: number
          reward_label?: string | null
          scope?: string
          stamps_given?: number
          tier_threshold?: number | null
          updated_at?: string
        }
        Update: {
          activity_id?: string | null
          code?: string | null
          created_at?: string
          description?: string | null
          eligible_membership_types?: string[]
          event_id?: string | null
          id?: string
          is_active?: boolean
          label?: string | null
          match_code?: string | null
          priority?: number
          reward_label?: string | null
          scope?: string
          stamps_given?: number
          tier_threshold?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_rules_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loyalty_rules_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      loyalty_stamps: {
        Row: {
          activity_id: string | null
          awarded_by: string | null
          card_id: string
          created_at: string
          event_id: string | null
          id: string
          manual_key: string | null
          note: string | null
          notified_bureau_id: string | null
          professional_id: string | null
          reason: string | null
          stamps: number
        }
        ComputedFields: never
        Insert: {
          activity_id?: string | null
          awarded_by?: string | null
          card_id: string
          created_at?: string
          event_id?: string | null
          id?: string
          manual_key?: string | null
          note?: string | null
          notified_bureau_id?: string | null
          professional_id?: string | null
          reason?: string | null
          stamps?: number
        }
        Update: {
          activity_id?: string | null
          awarded_by?: string | null
          card_id?: string
          created_at?: string
          event_id?: string | null
          id?: string
          manual_key?: string | null
          note?: string | null
          notified_bureau_id?: string | null
          professional_id?: string | null
          reason?: string | null
          stamps?: number
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_stamps_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loyalty_stamps_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "loyalty_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      mairies: {
        Row: {
          city: string | null
          contact_person: string | null
          created_at: string
          email: string | null
          id: string
          notes: string | null
          organization: string
          phone: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          id?: string
          notes?: string | null
          organization: string
          phone?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          city?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          id?: string
          notes?: string | null
          organization?: string
          phone?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      member_functions: {
        Row: {
          active: boolean
          created_at: string
          end_date: string | null
          function_type: string
          id: string
          person_id: string | null
          scope_id: string | null
          scope_type: string
          start_date: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          end_date?: string | null
          function_type: string
          id?: string
          person_id?: string | null
          scope_id?: string | null
          scope_type?: string
          start_date?: string | null
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          end_date?: string | null
          function_type?: string
          id?: string
          person_id?: string | null
          scope_id?: string | null
          scope_type?: string
          start_date?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_functions_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
        ]
      }
      member_imports: {
        Row: {
          created_at: string
          created_count: number
          errors: NonNullable<Json>
          file_name: string
          id: string
          imported_by: string | null
          skipped_count: number
          updated_count: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_count?: number
          errors?: NonNullable<Json>
          file_name: string
          id?: string
          imported_by?: string | null
          skipped_count?: number
          updated_count?: number
        }
        Update: {
          created_at?: string
          created_count?: number
          errors?: NonNullable<Json>
          file_name?: string
          id?: string
          imported_by?: string | null
          skipped_count?: number
          updated_count?: number
        }
        Relationships: []
      }
      memberships: {
        Row: {
          created_at: string
          end_date: string | null
          external_id: string | null
          id: string
          membership_type: string
          notes: string | null
          person_id: string | null
          source: string
          start_date: string | null
          status: string
          updated_at: string
          user_id: string
          validated_at: string | null
          validated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_date?: string | null
          external_id?: string | null
          id?: string
          membership_type?: string
          notes?: string | null
          person_id?: string | null
          source?: string
          start_date?: string | null
          status?: string
          updated_at?: string
          user_id: string
          validated_at?: string | null
          validated_by?: string | null
        }
        Update: {
          created_at?: string
          end_date?: string | null
          external_id?: string | null
          id?: string
          membership_type?: string
          notes?: string | null
          person_id?: string | null
          source?: string
          start_date?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          validated_at?: string | null
          validated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "memberships_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
        ]
      }
      mindmap_config: {
        Row: {
          created_at: string
          edges: NonNullable<Json>
          id: string
          nodes: NonNullable<Json>
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          edges?: NonNullable<Json>
          id?: string
          nodes?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          edges?: NonNullable<Json>
          id?: string
          nodes?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mindmap_config_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mindmap_config_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      participation_dogs: {
        Row: {
          created_at: string
          dog_id: string
          id: string
          participation_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dog_id: string
          id?: string
          participation_id: string
        }
        Update: {
          created_at?: string
          dog_id?: string
          id?: string
          participation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "participation_dogs_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participation_dogs_participation_id_fkey"
            columns: ["participation_id"]
            isOneToOne: false
            referencedRelation: "participations"
            referencedColumns: ["id"]
          },
        ]
      }
      participation_members: {
        Row: {
          created_at: string
          household_child_id: string | null
          id: string
          participation_id: string
          person_id: string | null
          role: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          household_child_id?: string | null
          id?: string
          participation_id: string
          person_id?: string | null
          role?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          household_child_id?: string | null
          id?: string
          participation_id?: string
          person_id?: string | null
          role?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "participation_members_household_child_id_fkey"
            columns: ["household_child_id"]
            isOneToOne: false
            referencedRelation: "household_children"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participation_members_participation_id_fkey"
            columns: ["participation_id"]
            isOneToOne: false
            referencedRelation: "participations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participation_members_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participation_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participation_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      participations: {
        Row: {
          activity_id: string | null
          created_at: string
          event_id: string | null
          household_id: string | null
          id: string
          notes: string | null
          registered_at: string
          registration_status: string
          role: string
          updated_at: string
          user_id: string
          validated_at: string | null
          validated_by: string | null
        }
        ComputedFields: never
        Insert: {
          activity_id?: string | null
          created_at?: string
          event_id?: string | null
          household_id?: string | null
          id?: string
          notes?: string | null
          registered_at?: string
          registration_status?: string
          role?: string
          updated_at?: string
          user_id: string
          validated_at?: string | null
          validated_by?: string | null
        }
        Update: {
          activity_id?: string | null
          created_at?: string
          event_id?: string | null
          household_id?: string | null
          id?: string
          notes?: string | null
          registered_at?: string
          registration_status?: string
          role?: string
          updated_at?: string
          user_id?: string
          validated_at?: string | null
          validated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "participations_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participations_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      partners: {
        Row: {
          active: boolean
          advantages: string | null
          contact: string | null
          created_at: string
          id: string
          name: string
          promo_codes: NonNullable<Json>
          type: string
          updated_at: string
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          advantages?: string | null
          contact?: string | null
          created_at?: string
          id?: string
          name: string
          promo_codes?: NonNullable<Json>
          type?: string
          updated_at?: string
          website_url?: string | null
        }
        Update: {
          active?: boolean
          advantages?: string | null
          contact?: string | null
          created_at?: string
          id?: string
          name?: string
          promo_codes?: NonNullable<Json>
          type?: string
          updated_at?: string
          website_url?: string | null
        }
        Relationships: []
      }
      pass_access: {
        Row: {
          personal_pass_at: string | null
          updated_at: string
          user_id: string
          validator_at: string | null
        }
        ComputedFields: never
        Insert: {
          personal_pass_at?: string | null
          updated_at?: string
          user_id: string
          validator_at?: string | null
        }
        Update: {
          personal_pass_at?: string | null
          updated_at?: string
          user_id?: string
          validator_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pass_access_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pass_access_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      people: {
        Row: {
          city: string | null
          contact_type: string | null
          created_at: string
          created_by: string | null
          department: string | null
          display_name: string | null
          email: string | null
          first_name: string | null
          id: string
          last_name: string | null
          notes: string | null
          organization: string | null
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          contact_type?: string | null
          created_at?: string
          created_by?: string | null
          department?: string | null
          display_name?: string | null
          email?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          notes?: string | null
          organization?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          city?: string | null
          contact_type?: string | null
          created_at?: string
          created_by?: string | null
          department?: string | null
          display_name?: string | null
          email?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          notes?: string | null
          organization?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      permissions: {
        Row: {
          action: string
          code: string
          description: string | null
          id: string
          module: string
          name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          code: string
          description?: string | null
          id?: string
          module: string
          name: string
        }
        Update: {
          action?: string
          code?: string
          description?: string | null
          id?: string
          module?: string
          name?: string
        }
        Relationships: []
      }
      pro_details: {
        Row: {
          can_grant_stamps: boolean
          company_name: string
          contract_url: string | null
          created_at: string
          description: string | null
          id: string
          partnership_percentage: number
          pro_review_note: string | null
          pro_status: string
          professional_category: string | null
          profile_id: string
          siret: string | null
          social_links: NonNullable<Json>
          updated_at: string
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          can_grant_stamps?: boolean
          company_name: string
          contract_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          partnership_percentage?: number
          pro_review_note?: string | null
          pro_status?: string
          professional_category?: string | null
          profile_id: string
          siret?: string | null
          social_links?: NonNullable<Json>
          updated_at?: string
          website_url?: string | null
        }
        Update: {
          can_grant_stamps?: boolean
          company_name?: string
          contract_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          partnership_percentage?: number
          pro_review_note?: string | null
          pro_status?: string
          professional_category?: string | null
          profile_id?: string
          siret?: string | null
          social_links?: NonNullable<Json>
          updated_at?: string
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pro_details_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pro_details_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      professional_categories: {
        Row: {
          code: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      professional_collaborations: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          happened_on: string | null
          id: string
          is_public: boolean
          professional_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          happened_on?: string | null
          id?: string
          is_public?: boolean
          professional_id: string
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          happened_on?: string | null
          id?: string
          is_public?: boolean
          professional_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "professional_collaborations_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "professional_collaborations_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      professional_internal_details: {
        Row: {
          admin_info: NonNullable<Json>
          contract_url: string | null
          created_at: string
          id: string
          internal_notes: string | null
          partnership_data: NonNullable<Json>
          partnership_percentage: number
          profile_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_info?: NonNullable<Json>
          contract_url?: string | null
          created_at?: string
          id?: string
          internal_notes?: string | null
          partnership_data?: NonNullable<Json>
          partnership_percentage?: number
          profile_id: string
          updated_at?: string
        }
        Update: {
          admin_info?: NonNullable<Json>
          contract_url?: string | null
          created_at?: string
          id?: string
          internal_notes?: string | null
          partnership_data?: NonNullable<Json>
          partnership_percentage?: number
          profile_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "professional_internal_details_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "professional_internal_details_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      professional_proposals: {
        Row: {
          created_at: string
          description: string | null
          id: string
          referent_id: string | null
          review_comment: string | null
          reviewed_by: string | null
          status: string
          submitted_by: string
          title: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          referent_id?: string | null
          review_comment?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_by: string
          title: string
          type?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          referent_id?: string | null
          review_comment?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_by?: string
          title?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "professional_proposals_referent_id_fkey"
            columns: ["referent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "professional_proposals_referent_id_fkey"
            columns: ["referent_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      professional_public_profile: {
        Row: {
          created_at: string
          description: string | null
          display_name: string
          google_business_url: string | null
          id: string
          logo_url: string | null
          profile_id: string
          public_address: string | null
          public_city: string | null
          public_email: string | null
          public_listing: boolean
          public_phone: string | null
          review_comment: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          sector: string | null
          slug: string
          social_links: NonNullable<Json>
          specialties: string[]
          status: string
          updated_at: string
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          display_name: string
          google_business_url?: string | null
          id?: string
          logo_url?: string | null
          profile_id: string
          public_address?: string | null
          public_city?: string | null
          public_email?: string | null
          public_listing?: boolean
          public_phone?: string | null
          review_comment?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sector?: string | null
          slug: string
          social_links?: NonNullable<Json>
          specialties?: string[]
          status?: string
          updated_at?: string
          website_url?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          display_name?: string
          google_business_url?: string | null
          id?: string
          logo_url?: string | null
          profile_id?: string
          public_address?: string | null
          public_city?: string | null
          public_email?: string | null
          public_listing?: boolean
          public_phone?: string | null
          review_comment?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sector?: string | null
          slug?: string
          social_links?: NonNullable<Json>
          specialties?: string[]
          status?: string
          updated_at?: string
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "professional_public_profile_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "professional_public_profile_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      professional_services: {
        Row: {
          active: boolean
          category: string | null
          category_id: string | null
          created_at: string
          description: string | null
          id: string
          professional_id: string
          title: string
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string | null
          category_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          professional_id: string
          title: string
          updated_at?: string
          visibility?: string
        }
        Update: {
          active?: boolean
          category?: string | null
          category_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          professional_id?: string
          title?: string
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "professional_services_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "professional_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          access_level: string
          account_choice_at: string | null
          availability: string[]
          availability_visibility: string
          avatar_path: string | null
          bio: string | null
          bio_visibility: string
          city: string | null
          collaboration_modes: string[]
          contact_preference: string
          contribution_types: string[]
          created_at: string
          deleted_at: string | null
          department: string | null
          display_name: string | null
          email: string | null
          first_name: string | null
          hide_sensitive_dogs: boolean
          id: string
          involvement_level: string | null
          last_name: string | null
          location_visibility: string
          membership_date: string | null
          membership_status: string
          membership_type: string
          person_id: string | null
          phone: string | null
          public_visibility: boolean
          representative_contact_consent: boolean
          skills: string[]
          skills_visibility: string
          statutory_category: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_level?: string
          account_choice_at?: string | null
          availability?: string[]
          availability_visibility?: string
          avatar_path?: string | null
          bio?: string | null
          bio_visibility?: string
          city?: string | null
          collaboration_modes?: string[]
          contact_preference?: string
          contribution_types?: string[]
          created_at?: string
          deleted_at?: string | null
          department?: string | null
          display_name?: string | null
          email?: string | null
          first_name?: string | null
          hide_sensitive_dogs?: boolean
          id: string
          involvement_level?: string | null
          last_name?: string | null
          location_visibility?: string
          membership_date?: string | null
          membership_status?: string
          membership_type?: string
          person_id?: string | null
          phone?: string | null
          public_visibility?: boolean
          representative_contact_consent?: boolean
          skills?: string[]
          skills_visibility?: string
          statutory_category?: string
          updated_at?: string
        }
        Update: {
          access_level?: string
          account_choice_at?: string | null
          availability?: string[]
          availability_visibility?: string
          avatar_path?: string | null
          bio?: string | null
          bio_visibility?: string
          city?: string | null
          collaboration_modes?: string[]
          contact_preference?: string
          contribution_types?: string[]
          created_at?: string
          deleted_at?: string | null
          department?: string | null
          display_name?: string | null
          email?: string | null
          first_name?: string | null
          hide_sensitive_dogs?: boolean
          id?: string
          involvement_level?: string | null
          last_name?: string | null
          location_visibility?: string
          membership_date?: string | null
          membership_status?: string
          membership_type?: string
          person_id?: string | null
          phone?: string | null
          public_visibility?: boolean
          representative_contact_consent?: boolean
          skills?: string[]
          skills_visibility?: string
          statutory_category?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
        ]
      }
      project_categories: {
        Row: {
          code: string
          color: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          code: string
          color?: string | null
          id?: string
          name: string
        }
        Update: {
          code?: string
          color?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      project_contacts: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          person_id: string
          project_id: string
          role_label: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          person_id: string
          project_id: string
          role_label?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          person_id?: string
          project_id?: string
          role_label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_contacts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_contacts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_contacts_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_contacts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_members: {
        Row: {
          id: string
          joined_at: string
          participation_status: string
          person_id: string | null
          project_id: string
          project_role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          joined_at?: string
          participation_status?: string
          person_id?: string | null
          project_id: string
          project_role?: string
          user_id: string
        }
        Update: {
          id?: string
          joined_at?: string
          participation_status?: string
          person_id?: string | null
          project_id?: string
          project_role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_members_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_members_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_milestones: {
        Row: {
          created_at: string
          created_by: string | null
          deliverable: string | null
          description: string | null
          done_at: string | null
          due_date: string | null
          id: string
          position: number
          project_id: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          deliverable?: string | null
          description?: string | null
          done_at?: string | null
          due_date?: string | null
          id?: string
          position?: number
          project_id: string
          status?: string
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deliverable?: string | null
          description?: string | null
          done_at?: string | null
          due_date?: string | null
          id?: string
          position?: number
          project_id?: string
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_milestones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_teams: {
        Row: {
          created_at: string
          id: string
          member_id: string
          project_id: string
          role_in_project: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          member_id: string
          project_id: string
          role_in_project?: string
        }
        Update: {
          created_at?: string
          id?: string
          member_id?: string
          project_id?: string
          role_in_project?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_teams_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_templates: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          payload: NonNullable<Json>
          source_project_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          payload: NonNullable<Json>
          source_project_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          payload?: NonNullable<Json>
          source_project_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      project_themes: {
        Row: {
          color: string | null
          created_at: string
          created_by: string | null
          id: string
          name: string
          project_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          project_id: string
        }
        Update: {
          color?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_themes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          address: string | null
          archived_at: string | null
          budget_alerted_at: string | null
          budget_amount: number | null
          category_id: string | null
          contact_email: string | null
          created_at: string
          created_by: string | null
          current_needs: string | null
          deadline: string | null
          description: string | null
          done_steps: string | null
          for_whom: string | null
          how_to_contribute: string | null
          id: string
          mindmap_node_id: string | null
          next_steps: string | null
          objective: string | null
          owner_id: string | null
          parent_project_id: string | null
          priority: string
          progress_percent: number
          rex_advice: string | null
          rex_improvements: string | null
          rex_successes: string | null
          slug: string | null
          start_date: string | null
          status: string
          title: string
          updated_at: string
          visibility: string
          why: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          archived_at?: string | null
          budget_alerted_at?: string | null
          budget_amount?: number | null
          category_id?: string | null
          contact_email?: string | null
          created_at?: string
          created_by?: string | null
          current_needs?: string | null
          deadline?: string | null
          description?: string | null
          done_steps?: string | null
          for_whom?: string | null
          how_to_contribute?: string | null
          id?: string
          mindmap_node_id?: string | null
          next_steps?: string | null
          objective?: string | null
          owner_id?: string | null
          parent_project_id?: string | null
          priority?: string
          progress_percent?: number
          rex_advice?: string | null
          rex_improvements?: string | null
          rex_successes?: string | null
          slug?: string | null
          start_date?: string | null
          status?: string
          title: string
          updated_at?: string
          visibility?: string
          why?: string | null
        }
        Update: {
          address?: string | null
          archived_at?: string | null
          budget_alerted_at?: string | null
          budget_amount?: number | null
          category_id?: string | null
          contact_email?: string | null
          created_at?: string
          created_by?: string | null
          current_needs?: string | null
          deadline?: string | null
          description?: string | null
          done_steps?: string | null
          for_whom?: string | null
          how_to_contribute?: string | null
          id?: string
          mindmap_node_id?: string | null
          next_steps?: string | null
          objective?: string | null
          owner_id?: string | null
          parent_project_id?: string | null
          priority?: string
          progress_percent?: number
          rex_advice?: string | null
          rex_improvements?: string | null
          rex_successes?: string | null
          slug?: string | null
          start_date?: string | null
          status?: string
          title?: string
          updated_at?: string
          visibility?: string
          why?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "project_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_parent_project_id_fkey"
            columns: ["parent_project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      public_shares: {
        Row: {
          created_at: string
          created_by: string | null
          entity_id: string
          entity_type: string
          expires_at: string | null
          id: string
          label: string | null
          revoked: boolean
          token: string
          view_count: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          entity_id: string
          entity_type: string
          expires_at?: string | null
          id?: string
          label?: string | null
          revoked?: boolean
          token: string
          view_count?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          entity_id?: string
          entity_type?: string
          expires_at?: string | null
          id?: string
          label?: string | null
          revoked?: boolean
          token?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "public_shares_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_shares_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      reimbursements: {
        Row: {
          amount: number
          created_at: string
          id: string
          label: string
          person_id: string
          processed_by: string | null
          receipt_url: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          id?: string
          label: string
          person_id: string
          processed_by?: string | null
          receipt_url?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          label?: string
          person_id?: string
          processed_by?: string | null
          receipt_url?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      role_permissions: {
        Row: {
          permission_id: string
          requires_professional: boolean
          role_id: string
        }
        ComputedFields: never
        Insert: {
          permission_id: string
          requires_professional?: boolean
          role_id: string
        }
        Update: {
          permission_id?: string
          requires_professional?: boolean
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_id_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "role_permissions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          code: string
          created_at: string
          description: string | null
          id: string
          is_system_role: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          id?: string
          is_system_role?: boolean
          name: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          is_system_role?: boolean
          name?: string
        }
        Relationships: []
      }
      social_links: {
        Row: {
          created_at: string
          id: string
          is_visible: boolean
          platform: string
          professional_id: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_visible?: boolean
          platform: string
          professional_id: string
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          is_visible?: boolean
          platform?: string
          professional_id?: string
          url?: string
        }
        Relationships: []
      }
      task_assignees: {
        Row: {
          created_at: string
          id: string
          role_in_task: string
          task_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role_in_task?: string
          task_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role_in_task?: string
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_assignees_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_dependencies: {
        Row: {
          created_at: string
          depends_on_task_id: string
          id: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          depends_on_task_id: string
          id?: string
          task_id: string
        }
        Update: {
          created_at?: string
          depends_on_task_id?: string
          id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_dependencies_depends_on_task_id_fkey"
            columns: ["depends_on_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_dependencies_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_history: {
        Row: {
          action: string
          created_at: string
          id: string
          new_value: Json | null
          old_value: Json | null
          task_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          task_id: string
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          task_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "task_history_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_submissions: {
        Row: {
          comment: string | null
          id: string
          proof_type: string | null
          proof_url: string | null
          submitted_at: string
          submitted_by: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          id?: string
          proof_type?: string | null
          proof_url?: string | null
          submitted_at?: string
          submitted_by: string
          task_id: string
        }
        Update: {
          comment?: string | null
          id?: string
          proof_type?: string | null
          proof_url?: string | null
          submitted_at?: string
          submitted_by?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_submissions_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_validation: {
        Row: {
          comment: string | null
          id: string
          status: string
          task_id: string
          validated_at: string
          validated_by: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          id?: string
          status: string
          task_id: string
          validated_at?: string
          validated_by: string
        }
        Update: {
          comment?: string | null
          id?: string
          status?: string
          task_id?: string
          validated_at?: string
          validated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_validation_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          activity_id: string | null
          assigned_user_id: string | null
          completed_at: string | null
          contribution_id: string | null
          created_at: string
          created_by: string | null
          deadline: string | null
          description: string | null
          event_id: string | null
          formation_id: string | null
          guide_id: string | null
          id: string
          is_volunteer_task: boolean
          milestone_id: string | null
          needs_help: boolean
          parent_task_id: string | null
          priority: string
          project_id: string | null
          rejection_reason: string | null
          started_at: string | null
          status: string
          submitted_at: string | null
          team_label: string | null
          terrain_reservation_id: string | null
          theme_id: string | null
          title: string
          updated_at: string
          validated_at: string | null
          validated_by: string | null
          visibility: string
        }
        ComputedFields: never
        Insert: {
          activity_id?: string | null
          assigned_user_id?: string | null
          completed_at?: string | null
          contribution_id?: string | null
          created_at?: string
          created_by?: string | null
          deadline?: string | null
          description?: string | null
          event_id?: string | null
          formation_id?: string | null
          guide_id?: string | null
          id?: string
          is_volunteer_task?: boolean
          milestone_id?: string | null
          needs_help?: boolean
          parent_task_id?: string | null
          priority?: string
          project_id?: string | null
          rejection_reason?: string | null
          started_at?: string | null
          status?: string
          submitted_at?: string | null
          team_label?: string | null
          terrain_reservation_id?: string | null
          theme_id?: string | null
          title: string
          updated_at?: string
          validated_at?: string | null
          validated_by?: string | null
          visibility?: string
        }
        Update: {
          activity_id?: string | null
          assigned_user_id?: string | null
          completed_at?: string | null
          contribution_id?: string | null
          created_at?: string
          created_by?: string | null
          deadline?: string | null
          description?: string | null
          event_id?: string | null
          formation_id?: string | null
          guide_id?: string | null
          id?: string
          is_volunteer_task?: boolean
          milestone_id?: string | null
          needs_help?: boolean
          parent_task_id?: string | null
          priority?: string
          project_id?: string | null
          rejection_reason?: string | null
          started_at?: string | null
          status?: string
          submitted_at?: string | null
          team_label?: string | null
          terrain_reservation_id?: string | null
          theme_id?: string | null
          title?: string
          updated_at?: string
          validated_at?: string | null
          validated_by?: string | null
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_contribution_id_fkey"
            columns: ["contribution_id"]
            isOneToOne: false
            referencedRelation: "contributions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_formation_id_fkey"
            columns: ["formation_id"]
            isOneToOne: false
            referencedRelation: "formations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_guide_id_fkey"
            columns: ["guide_id"]
            isOneToOne: false
            referencedRelation: "help_guides"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_milestone_id_fkey"
            columns: ["milestone_id"]
            isOneToOne: false
            referencedRelation: "project_milestones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_parent_task_id_fkey"
            columns: ["parent_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_terrain_reservation_id_fkey"
            columns: ["terrain_reservation_id"]
            isOneToOne: false
            referencedRelation: "terrain_reservations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "project_themes"
            referencedColumns: ["id"]
          },
        ]
      }
      team_advices: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          recommendations: NonNullable<Json>
          situation: string
          summary: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          recommendations?: NonNullable<Json>
          situation: string
          summary?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          recommendations?: NonNullable<Json>
          situation?: string
          summary?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "team_advices_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_advices_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      terrain_reservation_dogs: {
        Row: {
          created_at: string
          dog_id: string
          referent_professional_id: string | null
          reservation_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dog_id: string
          referent_professional_id?: string | null
          reservation_id: string
        }
        Update: {
          created_at?: string
          dog_id?: string
          referent_professional_id?: string | null
          reservation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "terrain_reservation_dogs_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "terrain_reservation_dogs_referent_professional_id_fkey"
            columns: ["referent_professional_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "terrain_reservation_dogs_referent_professional_id_fkey"
            columns: ["referent_professional_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "terrain_reservation_dogs_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "terrain_reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      terrain_reservation_people: {
        Row: {
          created_at: string
          person_id: string
          reservation_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          person_id: string
          reservation_id: string
        }
        Update: {
          created_at?: string
          person_id?: string
          reservation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "terrain_reservation_people_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "terrain_reservation_people_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "terrain_reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      terrain_reservation_professionals: {
        Row: {
          created_at: string
          professional_id: string
          reservation_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          professional_id: string
          reservation_id: string
        }
        Update: {
          created_at?: string
          professional_id?: string
          reservation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "terrain_reservation_professionals_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "terrain_reservation_professionals_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "public_professionals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "terrain_reservation_professionals_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "terrain_reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      terrain_reservations: {
        Row: {
          access_mode: string
          activity_id: string | null
          created_at: string
          date: string
          decision_note: string | null
          end_time: string
          equipment_granted: string | null
          equipment_requested: string | null
          event_id: string | null
          id: string
          professional_id: string
          project_id: string | null
          purpose: string | null
          rental_terms: string | null
          requested_by: string | null
          resource_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          start_time: string
          status: string
          task_id: string | null
          updated_at: string
          usage_type: string
          work_category: string
        }
        ComputedFields: never
        Insert: {
          access_mode?: string
          activity_id?: string | null
          created_at?: string
          date: string
          decision_note?: string | null
          end_time: string
          equipment_granted?: string | null
          equipment_requested?: string | null
          event_id?: string | null
          id?: string
          professional_id: string
          project_id?: string | null
          purpose?: string | null
          rental_terms?: string | null
          requested_by?: string | null
          resource_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          start_time: string
          status?: string
          task_id?: string | null
          updated_at?: string
          usage_type?: string
          work_category?: string
        }
        Update: {
          access_mode?: string
          activity_id?: string | null
          created_at?: string
          date?: string
          decision_note?: string | null
          end_time?: string
          equipment_granted?: string | null
          equipment_requested?: string | null
          event_id?: string | null
          id?: string
          professional_id?: string
          project_id?: string | null
          purpose?: string | null
          rental_terms?: string | null
          requested_by?: string | null
          resource_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          start_time?: string
          status?: string
          task_id?: string | null
          updated_at?: string
          usage_type?: string
          work_category?: string
        }
        Relationships: [
          {
            foreignKeyName: "terrain_reservations_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "terrain_reservations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "terrain_reservations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "terrain_reservations_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "terrain_resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "terrain_reservations_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      terrain_resources: {
        Row: {
          created_at: string
          description: string | null
          id: string
          location: string | null
          name: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          location?: string | null
          name: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          location?: string | null
          name?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_permission_overrides: {
        Row: {
          assigned_by: string | null
          created_at: string
          effect: string
          id: string
          permission_id: string
          reason: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_by?: string | null
          created_at?: string
          effect?: string
          id?: string
          permission_id: string
          reason?: string | null
          user_id: string
        }
        Update: {
          assigned_by?: string | null
          created_at?: string
          effect?: string
          id?: string
          permission_id?: string
          reason?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_permission_overrides_permission_id_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          calm_mode: boolean
          comfortable_spacing: boolean
          compact_density: boolean
          created_at: string
          default_view: string
          focus_mode: boolean
          font_family: string
          high_contrast: boolean
          letter_spacing: string
          line_spacing: string
          notification_sound: boolean
          notify_email: boolean
          notify_in_app: boolean
          notify_reminders: boolean
          paragraph_spacing: string
          reading_width: string
          reduced_motion: boolean
          show_association_updates: boolean
          show_recognition: boolean
          signature: string
          text_scale: number
          text_size: string
          theme: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          calm_mode?: boolean
          comfortable_spacing?: boolean
          compact_density?: boolean
          created_at?: string
          default_view?: string
          focus_mode?: boolean
          font_family?: string
          high_contrast?: boolean
          letter_spacing?: string
          line_spacing?: string
          notification_sound?: boolean
          notify_email?: boolean
          notify_in_app?: boolean
          notify_reminders?: boolean
          paragraph_spacing?: string
          reading_width?: string
          reduced_motion?: boolean
          show_association_updates?: boolean
          show_recognition?: boolean
          signature?: string
          text_scale?: number
          text_size?: string
          theme?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          calm_mode?: boolean
          comfortable_spacing?: boolean
          compact_density?: boolean
          created_at?: string
          default_view?: string
          focus_mode?: boolean
          font_family?: string
          high_contrast?: boolean
          letter_spacing?: string
          line_spacing?: string
          notification_sound?: boolean
          notify_email?: boolean
          notify_in_app?: boolean
          notify_reminders?: boolean
          paragraph_spacing?: string
          reading_width?: string
          reduced_motion?: boolean
          show_association_updates?: boolean
          show_recognition?: boolean
          signature?: string
          text_scale?: number
          text_size?: string
          theme?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          assigned_by: string | null
          created_at: string
          id: string
          role_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_by?: string | null
          created_at?: string
          id?: string
          role_id: string
          user_id: string
        }
        Update: {
          assigned_by?: string | null
          created_at?: string
          id?: string
          role_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      public_professionals: {
        Row: {
          bio: string | null
          city: string | null
          company_name: string | null
          department: string | null
          description: string | null
          display_name: string | null
          first_name: string | null
          id: string | null
          professional_category: string | null
          social_links: Json | null
          website_url: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      account_deletion_blockers: { Args: { _user_id: string }; Returns: Json }
      add_task_rex: {
        Args: { _field: string; _note: string; _task_id: string }
        Returns: undefined
      }
      adjust_inventory_stock: {
        Args: { _change: number; _inventory_id: string; _reason?: string }
        Returns: number
      }
      apply_loyalty_rules: {
        Args: { _activity_id: string; _event_id: string; _user_id: string }
        Returns: number
      }
      award_manual_stamp: {
        Args: {
          _activity_id: string
          _bureau_id: string
          _event_id: string
          _member_id: string
          _reason: string
        }
        Returns: Json
      }
      bureau_close_account: {
        Args: { _confirm: string; _profile_id: string; _reason: string }
        Returns: Json
      }
      bureau_console_summary: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      bureau_dog_full: { Args: { _user_id: string }; Returns: boolean }
      bureau_dogs: { Args: Record<PropertyKey, never>; Returns: Json }
      bureau_has_permission: {
        Args: { _code: string; _user_id: string }
        Returns: boolean
      }
      bureau_set_dog_referent: {
        Args: { _dog_id: string; _on: boolean; _professional_id: string }
        Returns: undefined
      }
      bureau_statistics: { Args: { _from: string; _to: string }; Returns: Json }
      calendar_feed_items: {
        Args: { _token: string }
        Returns: {
          cancelled: boolean
          end_at: string
          link: string
          location: string
          start_at: string
          title: string
          uid: string
          updated_at: string
        }[]
      }
      can_add_context_resource: {
        Args: { _id: string; _type: string; _user_id: string }
        Returns: boolean
      }
      can_assign_task: {
        Args: { _task_id: string; _user_id: string }
        Returns: boolean
      }
      can_edit_dog_indicators: {
        Args: { _dog_id: string; _user_id: string }
        Returns: boolean
      }
      can_manage_bureau_objective: {
        Args: { _function: string }
        Returns: boolean
      }
      can_manage_dog: {
        Args: { _dog_id: string; _user_id: string }
        Returns: boolean
      }
      can_manage_inventory_context: {
        Args: {
          _activity_id: string
          _event_id: string
          _project_id: string
          _task_id: string
          _user_id: string
        }
        Returns: boolean
      }
      can_manage_terrain_reservation: {
        Args: { _rid: string; _user_id: string }
        Returns: boolean
      }
      can_read_library_file: { Args: { _path: string }; Returns: boolean }
      can_receive_stamps: { Args: { _user_id: string }; Returns: boolean }
      can_request_terrain: {
        Args: { _activity_id: string; _project_id: string; _user_id: string }
        Returns: boolean
      }
      can_see_inventory: {
        Args: { _user_id: string; _visibility: string }
        Returns: boolean
      }
      can_share_entity: {
        Args: { _entity_id: string; _entity_type: string; _user_id: string }
        Returns: boolean
      }
      can_validate_registration: {
        Args: { _activity_id: string; _event_id: string; _user_id: string }
        Returns: boolean
      }
      can_validate_task: {
        Args: { _task_id: string; _user: string }
        Returns: boolean
      }
      can_view_activity: {
        Args: { _activity_id: string; _user_id: string }
        Returns: boolean
      }
      can_view_avatar: { Args: { _owner: string }; Returns: boolean }
      can_view_comment_target: {
        Args: { _id: string; _type: string; _user_id: string }
        Returns: boolean
      }
      can_view_document: {
        Args: { _doc_id: string; _user_id: string }
        Returns: boolean
      }
      can_view_dog_operational: {
        Args: { _dog_id: string; _user_id: string }
        Returns: boolean
      }
      can_view_event: {
        Args: { _event_id: string; _user_id: string }
        Returns: boolean
      }
      can_view_participation: {
        Args: { _pid: string; _user_id: string }
        Returns: boolean
      }
      can_view_project: {
        Args: { _project_id: string; _user_id: string }
        Returns: boolean
      }
      can_view_representative_contacts: {
        Args: { _member: string; _viewer: string }
        Returns: boolean
      }
      can_view_terrain_reservation: {
        Args: { _rid: string; _user_id: string }
        Returns: boolean
      }
      can_work_on_communication: {
        Args: { _project_id: string; _user_id: string }
        Returns: boolean
      }
      cancel_activity_or_event: {
        Args: { _activity_id: string; _event_id: string; _reason: string }
        Returns: Json
      }
      check_project_budget: { Args: { _project: string }; Returns: undefined }
      choose_account_type: {
        Args: {
          _activity?: string
          _company?: string
          _description?: string
          _siret?: string
          _type: string
        }
        Returns: Json
      }
      claim_bureau_bootstrap: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      comment_target_visible_to: {
        Args: { _id: string; _type: string; _user_id: string }
        Returns: boolean
      }
      confirm_bureau_objective: { Args: { _id: string }; Returns: undefined }
      create_delegation: {
        Args: {
          _code: string
          _delegate: string
          _ends_at: string
          _reason: string
          _scope_id: string
          _scope_type: string
        }
        Returns: string
      }
      create_project_from_template: {
        Args: { _start_date?: string; _template_id: string; _title: string }
        Returns: string
      }
      current_person_id: { Args: { _user_id: string }; Returns: string }
      decide_membership: {
        Args: { _decision: string; _profile_id: string; _reason?: string }
        Returns: Json
      }
      decide_professional_quality: {
        Args: { _note?: string; _profile_id: string; _status: string }
        Returns: undefined
      }
      delete_inventory_item: {
        Args: { _inventory_id: string }
        Returns: undefined
      }
      directory_pro_details: {
        Args: Record<PropertyKey, never>
        Returns: {
          company_name: string
          professional_category: string
          profile_id: string
          website_url: string
        }[]
      }
      directory_profiles: {
        Args: { _as_member?: boolean; _ids?: string[] }
        Returns: {
          availability: string[]
          avatar_path: string
          bio: string
          city: string
          collaboration_modes: string[]
          contribution_types: string[]
          department: string
          display_name: string
          first_name: string
          id: string
          last_name: string
          membership_status: string
          membership_type: string
          public_visibility: boolean
          skills: string[]
        }[]
      }
      dog_section_visible: {
        Args: { _dog_id: string; _section: string; _user_id: string }
        Returns: boolean
      }
      duplicate_project: {
        Args: { _project_id: string; _start_date?: string; _title: string }
        Returns: string
      }
      entity_peek: { Args: { _id: string; _type: string }; Returns: Json }
      formation_registration_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          formation_id: string
          total: number
        }[]
      }
      get_pro_dogs: { Args: Record<PropertyKey, never>; Returns: Json }
      get_public_home: { Args: Record<PropertyKey, never>; Returns: Json }
      get_public_pro_page: { Args: { _slug: string }; Returns: Json }
      global_search: {
        Args: { _kind?: string; _since?: string; _term: string }
        Returns: {
          id: string
          kind: string
          link: string
          occurred_at: string
          subtitle: string
          title: string
        }[]
      }
      has_calendar_feed: { Args: Record<PropertyKey, never>; Returns: boolean }
      has_permission: {
        Args: { _permission_code: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: { _role_code: string; _user_id: string }
        Returns: boolean
      }
      has_scoped_permission: {
        Args: {
          _code: string
          _scope_id: string
          _scope_type: string
          _user_id: string
        }
        Returns: boolean
      }
      import_helloasso_membership: {
        Args: {
          _amount: number
          _email: string
          _end: string
          _ext_id: string
          _first: string
          _last: string
          _start: string
          _type?: string
        }
        Returns: Json
      }
      instantiate_project_snapshot: {
        Args: { _payload: Json; _start: string; _title: string }
        Returns: string
      }
      inventory_availability: {
        Args: { _end?: string; _start?: string }
        Returns: {
          available: number
          inventory_id: string
          reserved: number
          stock: number
        }[]
      }
      inventory_purchase_prices: {
        Args: Record<PropertyKey, never>
        Returns: {
          inventory_id: string
          unit_price: number
        }[]
      }
      inventory_reserved_quantity: {
        Args: {
          _end: string
          _exclude?: string
          _inventory_id: string
          _start: string
        }
        Returns: number
      }
      is_active_member: { Args: { _user_id: string }; Returns: boolean }
      is_bureau: { Args: { _user_id: string }; Returns: boolean }
      is_dog_keeper: {
        Args: { _dog_id: string; _user_id: string }
        Returns: boolean
      }
      is_household_admin: {
        Args: { _household_id: string; _user_id: string }
        Returns: boolean
      }
      is_household_member: {
        Args: { _household_id: string; _user_id: string }
        Returns: boolean
      }
      is_pass_validator: { Args: { _user_id: string }; Returns: boolean }
      is_professional: { Args: { _user_id: string }; Returns: boolean }
      is_project_coordinator: {
        Args: { _project_id: string; _user_id: string }
        Returns: boolean
      }
      is_project_member: {
        Args: { _project_id: string; _user_id: string }
        Returns: boolean
      }
      is_task_assignee: {
        Args: { _task_id: string; _user_id: string }
        Returns: boolean
      }
      is_validated_professional: {
        Args: { _user_id: string }
        Returns: boolean
      }
      library_parent_visible: {
        Args: { _id: string; _type: string }
        Returns: boolean
      }
      linked_mairies: {
        Args: { _id: string; _type: string }
        Returns: {
          city: string
          link_id: string
          mairie_id: string
          name: string
        }[]
      }
      list_bureau_members: { Args: Record<PropertyKey, never>; Returns: Json }
      list_particuliers: { Args: Record<PropertyKey, never>; Returns: Json }
      list_public_activities: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      list_public_blog_posts: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      list_public_pros: { Args: Record<PropertyKey, never>; Returns: Json }
      list_stamp_activities: {
        Args: Record<PropertyKey, never>
        Returns: {
          date: string
          id: string
          title: string
        }[]
      }
      moderate_comment: {
        Args: { _action: string; _comment_id: string; _note?: string }
        Returns: undefined
      }
      my_account_deletion_check: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      my_bureau_objective_functions: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      my_pass_access: { Args: Record<PropertyKey, never>; Returns: Json }
      my_permission_codes: {
        Args: Record<PropertyKey, never>
        Returns: {
          code: string
        }[]
      }
      notify_bureau_members: {
        Args: {
          _entity_id: string
          _entity_type: string
          _kind: string
          _link: string
          _message: string
          _sender: string
          _title: string
        }
        Returns: undefined
      }
      notify_member: {
        Args: {
          _entity_id: string
          _entity_type: string
          _kind: string
          _link: string
          _message: string
          _recipient: string
          _sender: string
          _title: string
          _window?: string
        }
        Returns: undefined
      }
      notify_once: {
        Args: {
          _entity_id: string
          _entity_type: string
          _kind: string
          _link: string
          _message: string
          _recipient: string
          _title: string
        }
        Returns: undefined
      }
      notify_registration_validators: {
        Args: { _pid: string }
        Returns: undefined
      }
      occupied_spots: {
        Args: { _activity_id: string; _event_id: string }
        Returns: number
      }
      person_id_of: { Args: { _user_id: string }; Returns: string }
      picker_people: {
        Args: Record<PropertyKey, never>
        Returns: {
          company: string
          id: string
          name: string
          qualities: string[]
        }[]
      }
      pro_dog_perm: {
        Args: { _dog_id: string; _section: string; _user_id: string }
        Returns: boolean
      }
      pro_slug_for: { Args: { _profile_id: string }; Returns: string }
      profile_contacts: {
        Args: { _ids: string[] }
        Returns: {
          email: string
          id: string
          phone: string
        }[]
      }
      profile_details: {
        Args: { _ids: string[] }
        Returns: {
          availability: string[]
          availability_visibility: string
          bio: string
          bio_visibility: string
          city: string
          collaboration_modes: string[]
          contribution_types: string[]
          department: string
          id: string
          location_visibility: string
          skills: string[]
          skills_visibility: string
        }[]
      }
      project_budget_summary: {
        Args: { _project: string }
        Returns: {
          budget: number
          can_see_entries: boolean
          can_set_budget: boolean
          entries: number
          expenses: number
          receipts: number
          revenues: number
        }[]
      }
      project_contacts_list: {
        Args: { _project_id: string }
        Returns: {
          contact_type: string
          link_id: string
          name: string
          organization: string
          person_id: string
          role_label: string
        }[]
      }
      project_snapshot: { Args: { _project_id: string }; Returns: Json }
      promote_waitlist: {
        Args: { _activity_id: string; _event_id: string }
        Returns: number
      }
      publish_communication: { Args: { _id: string }; Returns: string }
      recompute_loyalty_all: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      recompute_loyalty_for_member: {
        Args: { _user_id: string }
        Returns: number
      }
      recompute_project_progress: { Args: { _pid: string }; Returns: undefined }
      register_participation: {
        Args: {
          _activity_id: string
          _child_ids: string[]
          _dog_ids: string[]
          _event_id: string
          _household_id: string
          _notes: string
          _user_ids: string[]
        }
        Returns: Json
      }
      registrations_to_validate: {
        Args: Record<PropertyKey, never>
        Returns: {
          activity_id: string
          dogs_count: number
          event_id: string
          id: string
          member_name: string
          notes: string
          people_count: number
          registered_at: string
          registration_status: string
          target_date: string
          target_title: string
          user_id: string
        }[]
      }
      report_comment: {
        Args: { _comment_id: string; _reason: string }
        Returns: undefined
      }
      request_account_deletion: { Args: { _confirm: string }; Returns: Json }
      request_profile_change: {
        Args: { _message: string; _profile_id: string }
        Returns: undefined
      }
      resolve_member_from_qr: { Args: { _scanned_code: string }; Returns: Json }
      retire_inventory_item: {
        Args: { _inventory_id: string; _reason?: string }
        Returns: undefined
      }
      revoke_calendar_feed: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      revoke_delegation: { Args: { _id: string }; Returns: undefined }
      revoke_dog_access: { Args: { _access_id: string }; Returns: undefined }
      rotate_calendar_feed: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      run_daily_reminders: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      run_weekly_bureau_digest: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      save_project_template: {
        Args: { _description?: string; _name: string; _project_id: string }
        Returns: string
      }
      set_pass_validator: { Args: { _active: boolean }; Returns: Json }
      set_personal_pass: { Args: { _active: boolean }; Returns: Json }
      share_dog_access: {
        Args: {
          _activities: boolean
          _context: string
          _dog_id: string
          _expires_at: string
          _goals: boolean
          _identity: boolean
          _info: boolean
          _observations: boolean
          _professional_id: string
        }
        Returns: string
      }
      share_dog_access_many: {
        Args: {
          _activities: boolean
          _context: string
          _dog_id: string
          _expires_at: string
          _goals: boolean
          _identity: boolean
          _info: boolean
          _observations: boolean
          _professional_ids: string[]
        }
        Returns: Json
      }
      spots_info: {
        Args: { _activity_id: string; _event_id: string }
        Returns: Json
      }
      submit_form_response: {
        Args: {
          _answers: Json
          _consent: boolean
          _email: string
          _form_id: string
          _name: string
        }
        Returns: string
      }
      submit_offline_stamp_mediation: {
        Args: {
          _bureau_id: string
          _local_id: string
          _member_id: string
          _offline_day: string
          _reason: string
        }
        Returns: Json
      }
      task_validator: {
        Args: {
          _assigned: string
          _created_by: string
          _project_id: string
          _user: string
        }
        Returns: boolean
      }
      terrain_busy_slots: {
        Args: { _from: string; _to: string }
        Returns: {
          date: string
          end_time: string
          resource_id: string
          start_time: string
        }[]
      }
      update_dog_access: {
        Args: {
          _access_id: string
          _activities: boolean
          _expires_at: string
          _goals: boolean
          _identity: boolean
          _info: boolean
          _observations: boolean
        }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const

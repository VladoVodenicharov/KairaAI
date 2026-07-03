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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      ai_visibility: {
        Row: {
          audit_id: string | null
          business_id: string
          confidence: string | null
          data_source: string
          engine_scores: Json
          id: string
          last_generated_at: string | null
          last_probed_at: string | null
          last_run_id: string | null
          next_refresh_at: string | null
          priorities: Json
          score: number
          summary: string | null
          updated_at: string
        }
        Insert: {
          audit_id?: string | null
          business_id: string
          confidence?: string | null
          data_source?: string
          engine_scores?: Json
          id?: string
          last_generated_at?: string | null
          last_probed_at?: string | null
          last_run_id?: string | null
          next_refresh_at?: string | null
          priorities?: Json
          score?: number
          summary?: string | null
          updated_at?: string
        }
        Update: {
          audit_id?: string | null
          business_id?: string
          confidence?: string | null
          data_source?: string
          engine_scores?: Json
          id?: string
          last_generated_at?: string | null
          last_probed_at?: string | null
          last_run_id?: string | null
          next_refresh_at?: string | null
          priorities?: Json
          score?: number
          summary?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_visibility_audit_id_fkey"
            columns: ["audit_id"]
            isOneToOne: false
            referencedRelation: "business_audits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_visibility_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: true
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_visibility_last_run_id_fkey"
            columns: ["last_run_id"]
            isOneToOne: false
            referencedRelation: "ai_visibility_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_visibility_prompts: {
        Row: {
          business_id: string
          created_at: string
          id: string
          intent_category: string | null
          position: number
          prompt: string
          run_id: string
        }
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          intent_category?: string | null
          position?: number
          prompt: string
          run_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          intent_category?: string | null
          position?: number
          prompt?: string
          run_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_visibility_prompts_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_visibility_prompts_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "ai_visibility_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_visibility_responses: {
        Row: {
          business_id: string
          citations: Json
          classification: string | null
          competitors_found: string[]
          created_at: string
          engine: string
          error: string | null
          id: string
          latency_ms: number | null
          prompt_id: string
          raw_answer: string | null
          run_id: string
        }
        Insert: {
          business_id: string
          citations?: Json
          classification?: string | null
          competitors_found?: string[]
          created_at?: string
          engine: string
          error?: string | null
          id?: string
          latency_ms?: number | null
          prompt_id: string
          raw_answer?: string | null
          run_id: string
        }
        Update: {
          business_id?: string
          citations?: Json
          classification?: string | null
          competitors_found?: string[]
          created_at?: string
          engine?: string
          error?: string | null
          id?: string
          latency_ms?: number | null
          prompt_id?: string
          raw_answer?: string | null
          run_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_visibility_responses_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_visibility_responses_prompt_id_fkey"
            columns: ["prompt_id"]
            isOneToOne: false
            referencedRelation: "ai_visibility_prompts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_visibility_responses_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "ai_visibility_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_visibility_runs: {
        Row: {
          audit_id: string | null
          business_id: string
          confidence: string | null
          created_at: string
          engines_completed: string[]
          engines_requested: string[]
          error: string | null
          finished_at: string | null
          id: string
          score: number | null
          started_at: string
          status: string
          user_id: string
        }
        Insert: {
          audit_id?: string | null
          business_id: string
          confidence?: string | null
          created_at?: string
          engines_completed?: string[]
          engines_requested?: string[]
          error?: string | null
          finished_at?: string | null
          id?: string
          score?: number | null
          started_at?: string
          status?: string
          user_id: string
        }
        Update: {
          audit_id?: string | null
          business_id?: string
          confidence?: string | null
          created_at?: string
          engines_completed?: string[]
          engines_requested?: string[]
          error?: string | null
          finished_at?: string | null
          id?: string
          score?: number | null
          started_at?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_visibility_runs_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_audit_runs: {
        Row: {
          audit_id: string | null
          business_id: string
          created_at: string
          error: string | null
          finished_at: string | null
          id: string
          started_at: string
          status: string
          updated_at: string
        }
        Insert: {
          audit_id?: string | null
          business_id: string
          created_at?: string
          error?: string | null
          finished_at?: string | null
          id?: string
          started_at?: string
          status?: string
          updated_at?: string
        }
        Update: {
          audit_id?: string | null
          business_id?: string
          created_at?: string
          error?: string | null
          finished_at?: string | null
          id?: string
          started_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_audit_runs_audit_id_fkey"
            columns: ["audit_id"]
            isOneToOne: false
            referencedRelation: "business_audits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_audit_runs_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_audits: {
        Row: {
          business_id: string
          categories: Json
          confidence: string | null
          created_at: string
          generated_at: string
          growth_potential_score: number | null
          growth_projection: Json
          id: string
          inputs_snapshot: Json | null
          opportunities: Json
          overall_score: number | null
          priority_actions: Json
          recommended_next_step: Json | null
          status: string
          strengths: Json
          summary: string | null
          updated_at: string
          user_id: string
          version: number
        }
        Insert: {
          business_id: string
          categories?: Json
          confidence?: string | null
          created_at?: string
          generated_at?: string
          growth_potential_score?: number | null
          growth_projection?: Json
          id?: string
          inputs_snapshot?: Json | null
          opportunities?: Json
          overall_score?: number | null
          priority_actions?: Json
          recommended_next_step?: Json | null
          status?: string
          strengths?: Json
          summary?: string | null
          updated_at?: string
          user_id: string
          version?: number
        }
        Update: {
          business_id?: string
          categories?: Json
          confidence?: string | null
          created_at?: string
          generated_at?: string
          growth_potential_score?: number | null
          growth_projection?: Json
          id?: string
          inputs_snapshot?: Json | null
          opportunities?: Json
          overall_score?: number | null
          priority_actions?: Json
          recommended_next_step?: Json | null
          status?: string
          strengths?: Json
          summary?: string | null
          updated_at?: string
          user_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "business_audits_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      businesses: {
        Row: {
          acquisition_channels: string[]
          ai_preferences: Json
          ai_search_opportunities: string | null
          audience_personas: Json
          brand_colors: Json
          brand_mission: string | null
          brand_personality: string[]
          brand_positioning: string | null
          brand_values: string[]
          brand_vision: string | null
          budget: string | null
          business_stage: string | null
          business_type: string | null
          channels: string[]
          communication_style: string | null
          company_size: string | null
          competitor_profiles: Json
          competitors: string[] | null
          country: string | null
          created_at: string
          current_challenges: string[] | null
          existing_content: string | null
          goals: string[]
          growth_stage: string | null
          id: string
          industry: string | null
          integrations: Json
          logo_url: string | null
          marketing_maturity: string | null
          name: string
          objectives: string[]
          onboarded_at: string | null
          primary_language: string | null
          priority_markets: string[]
          products: Json
          products_services: string | null
          profile_updated_at: string
          quarterly_goals: Json
          seo_maturity: string | null
          target_audience: string | null
          team_size: string | null
          time_zone: string | null
          tone_of_voice: string | null
          updated_at: string
          user_id: string
          website: string | null
          website_quality: string | null
        }
        Insert: {
          acquisition_channels?: string[]
          ai_preferences?: Json
          ai_search_opportunities?: string | null
          audience_personas?: Json
          brand_colors?: Json
          brand_mission?: string | null
          brand_personality?: string[]
          brand_positioning?: string | null
          brand_values?: string[]
          brand_vision?: string | null
          budget?: string | null
          business_stage?: string | null
          business_type?: string | null
          channels?: string[]
          communication_style?: string | null
          company_size?: string | null
          competitor_profiles?: Json
          competitors?: string[] | null
          country?: string | null
          created_at?: string
          current_challenges?: string[] | null
          existing_content?: string | null
          goals?: string[]
          growth_stage?: string | null
          id?: string
          industry?: string | null
          integrations?: Json
          logo_url?: string | null
          marketing_maturity?: string | null
          name: string
          objectives?: string[]
          onboarded_at?: string | null
          primary_language?: string | null
          priority_markets?: string[]
          products?: Json
          products_services?: string | null
          profile_updated_at?: string
          quarterly_goals?: Json
          seo_maturity?: string | null
          target_audience?: string | null
          team_size?: string | null
          time_zone?: string | null
          tone_of_voice?: string | null
          updated_at?: string
          user_id: string
          website?: string | null
          website_quality?: string | null
        }
        Update: {
          acquisition_channels?: string[]
          ai_preferences?: Json
          ai_search_opportunities?: string | null
          audience_personas?: Json
          brand_colors?: Json
          brand_mission?: string | null
          brand_personality?: string[]
          brand_positioning?: string | null
          brand_values?: string[]
          brand_vision?: string | null
          budget?: string | null
          business_stage?: string | null
          business_type?: string | null
          channels?: string[]
          communication_style?: string | null
          company_size?: string | null
          competitor_profiles?: Json
          competitors?: string[] | null
          country?: string | null
          created_at?: string
          current_challenges?: string[] | null
          existing_content?: string | null
          goals?: string[]
          growth_stage?: string | null
          id?: string
          industry?: string | null
          integrations?: Json
          logo_url?: string | null
          marketing_maturity?: string | null
          name?: string
          objectives?: string[]
          onboarded_at?: string | null
          primary_language?: string | null
          priority_markets?: string[]
          products?: Json
          products_services?: string | null
          profile_updated_at?: string
          quarterly_goals?: Json
          seo_maturity?: string | null
          target_audience?: string | null
          team_size?: string | null
          time_zone?: string | null
          tone_of_voice?: string | null
          updated_at?: string
          user_id?: string
          website?: string | null
          website_quality?: string | null
        }
        Relationships: []
      }
      campaigns: {
        Row: {
          advisor: Json | null
          audit_id: string | null
          business_id: string
          business_impact: string | null
          channel_mix: string[]
          completed_at: string | null
          created_at: string
          expected_outcome: string | null
          goal: string | null
          id: string
          initiative_id: string | null
          key_message: string | null
          last_evaluated_at: string | null
          narrative: string | null
          objective_id: string | null
          performance_summary: Json | null
          phase: string | null
          pillar_id: string | null
          positioning: string | null
          primary_channel: string | null
          quarter: number | null
          started_at: string | null
          status: string
          target_channels: string[] | null
          title: string
          updated_at: string
        }
        Insert: {
          advisor?: Json | null
          audit_id?: string | null
          business_id: string
          business_impact?: string | null
          channel_mix?: string[]
          completed_at?: string | null
          created_at?: string
          expected_outcome?: string | null
          goal?: string | null
          id?: string
          initiative_id?: string | null
          key_message?: string | null
          last_evaluated_at?: string | null
          narrative?: string | null
          objective_id?: string | null
          performance_summary?: Json | null
          phase?: string | null
          pillar_id?: string | null
          positioning?: string | null
          primary_channel?: string | null
          quarter?: number | null
          started_at?: string | null
          status?: string
          target_channels?: string[] | null
          title: string
          updated_at?: string
        }
        Update: {
          advisor?: Json | null
          audit_id?: string | null
          business_id?: string
          business_impact?: string | null
          channel_mix?: string[]
          completed_at?: string | null
          created_at?: string
          expected_outcome?: string | null
          goal?: string | null
          id?: string
          initiative_id?: string | null
          key_message?: string | null
          last_evaluated_at?: string | null
          narrative?: string | null
          objective_id?: string | null
          performance_summary?: Json | null
          phase?: string | null
          pillar_id?: string | null
          positioning?: string | null
          primary_channel?: string | null
          quarter?: number | null
          started_at?: string | null
          status?: string
          target_channels?: string[] | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaigns_audit_id_fkey"
            columns: ["audit_id"]
            isOneToOne: false
            referencedRelation: "business_audits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaigns_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaigns_initiative_id_fkey"
            columns: ["initiative_id"]
            isOneToOne: false
            referencedRelation: "strategy_initiatives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaigns_objective_id_fkey"
            columns: ["objective_id"]
            isOneToOne: false
            referencedRelation: "strategy_objectives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaigns_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "strategy_pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_channel_strategies: {
        Row: {
          audit_id: string | null
          business_id: string
          created_at: string
          id: string
          is_active: boolean
          last_generated_at: string
          strategy_id: string | null
          summary: string | null
          updated_at: string
          version: number
        }
        Insert: {
          audit_id?: string | null
          business_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          last_generated_at?: string
          strategy_id?: string | null
          summary?: string | null
          updated_at?: string
          version?: number
        }
        Update: {
          audit_id?: string | null
          business_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          last_generated_at?: string
          strategy_id?: string | null
          summary?: string | null
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "marketing_channel_strategies_audit_id_fkey"
            columns: ["audit_id"]
            isOneToOne: false
            referencedRelation: "business_audits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_channel_strategies_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_channel_strategies_strategy_id_fkey"
            columns: ["strategy_id"]
            isOneToOne: false
            referencedRelation: "strategies"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_channels: {
        Row: {
          business_id: string
          business_impact: string | null
          cadence: Json
          channel: string
          content_types: string[]
          created_at: string
          display_name: string | null
          effort_pct: number
          id: string
          impact_level: string | null
          objective: string | null
          order: number
          priority: number
          rationale: string | null
          status: string
          strategy_id: string
          time_to_results: string | null
          updated_at: string
        }
        Insert: {
          business_id: string
          business_impact?: string | null
          cadence?: Json
          channel: string
          content_types?: string[]
          created_at?: string
          display_name?: string | null
          effort_pct?: number
          id?: string
          impact_level?: string | null
          objective?: string | null
          order?: number
          priority?: number
          rationale?: string | null
          status?: string
          strategy_id: string
          time_to_results?: string | null
          updated_at?: string
        }
        Update: {
          business_id?: string
          business_impact?: string | null
          cadence?: Json
          channel?: string
          content_types?: string[]
          created_at?: string
          display_name?: string | null
          effort_pct?: number
          id?: string
          impact_level?: string | null
          objective?: string | null
          order?: number
          priority?: number
          rationale?: string | null
          status?: string
          strategy_id?: string
          time_to_results?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_channels_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_channels_strategy_id_fkey"
            columns: ["strategy_id"]
            isOneToOne: false
            referencedRelation: "marketing_channel_strategies"
            referencedColumns: ["id"]
          },
        ]
      }
      mission_suggestions: {
        Row: {
          accepted_task_id: string | null
          advisor: Json | null
          audit_id: string | null
          business_id: string
          campaign_id: string | null
          channel: string | null
          content_format: string | null
          created_at: string
          description: string | null
          estimated_time: string | null
          id: string
          impact: number
          kind: string
          order: number
          source_task_id: string | null
          status: string
          task_kind: string
          title: string
          why: string | null
        }
        Insert: {
          accepted_task_id?: string | null
          advisor?: Json | null
          audit_id?: string | null
          business_id: string
          campaign_id?: string | null
          channel?: string | null
          content_format?: string | null
          created_at?: string
          description?: string | null
          estimated_time?: string | null
          id?: string
          impact?: number
          kind: string
          order?: number
          source_task_id?: string | null
          status?: string
          task_kind?: string
          title: string
          why?: string | null
        }
        Update: {
          accepted_task_id?: string | null
          advisor?: Json | null
          audit_id?: string | null
          business_id?: string
          campaign_id?: string | null
          channel?: string | null
          content_format?: string | null
          created_at?: string
          description?: string | null
          estimated_time?: string | null
          id?: string
          impact?: number
          kind?: string
          order?: number
          source_task_id?: string | null
          status?: string
          task_kind?: string
          title?: string
          why?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mission_suggestions_accepted_task_id_fkey"
            columns: ["accepted_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mission_suggestions_audit_id_fkey"
            columns: ["audit_id"]
            isOneToOne: false
            referencedRelation: "business_audits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mission_suggestions_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mission_suggestions_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mission_suggestions_source_task_id_fkey"
            columns: ["source_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_cadence: {
        Row: {
          business_id: string
          channel: string
          created_at: string
          id: string
          order: number
          rationale: string | null
          recommended_max: number
          recommended_min: number
          unit: string
          updated_at: string
        }
        Insert: {
          business_id: string
          channel: string
          created_at?: string
          id?: string
          order?: number
          rationale?: string | null
          recommended_max?: number
          recommended_min?: number
          unit?: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          channel?: string
          created_at?: string
          id?: string
          order?: number
          rationale?: string | null
          recommended_max?: number
          recommended_min?: number
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_cadence_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
        }
        Relationships: []
      }
      publishing_plan_items: {
        Row: {
          business_id: string
          campaign_id: string | null
          channel: string
          created_at: string
          format: string | null
          id: string
          notes: string | null
          order: number
          scheduled_for: string | null
          status: string
          task_id: string | null
          title: string
          updated_at: string
        }
        Insert: {
          business_id: string
          campaign_id?: string | null
          channel: string
          created_at?: string
          format?: string | null
          id?: string
          notes?: string | null
          order?: number
          scheduled_for?: string | null
          status?: string
          task_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          campaign_id?: string | null
          channel?: string
          created_at?: string
          format?: string | null
          id?: string
          notes?: string | null
          order?: number
          scheduled_for?: string | null
          status?: string
          task_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "publishing_plan_items_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publishing_plan_items_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publishing_plan_items_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      resources: {
        Row: {
          business_id: string
          content: string
          created_at: string
          id: string
          kit_mode: string
          task_id: string | null
          title: string | null
          type: string
        }
        Insert: {
          business_id: string
          content: string
          created_at?: string
          id?: string
          kit_mode?: string
          task_id?: string | null
          title?: string | null
          type: string
        }
        Update: {
          business_id?: string
          content?: string
          created_at?: string
          id?: string
          kit_mode?: string
          task_id?: string | null
          title?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "resources_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resources_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      strategies: {
        Row: {
          audit_id: string | null
          business_id: string
          created_at: string
          current_stage: string | null
          estimated_timeline: string | null
          goal_headline: string
          goal_metric: string | null
          id: string
          is_active: boolean
          last_reassessed_at: string | null
          strategy_summary: string | null
          updated_at: string
        }
        Insert: {
          audit_id?: string | null
          business_id: string
          created_at?: string
          current_stage?: string | null
          estimated_timeline?: string | null
          goal_headline: string
          goal_metric?: string | null
          id?: string
          is_active?: boolean
          last_reassessed_at?: string | null
          strategy_summary?: string | null
          updated_at?: string
        }
        Update: {
          audit_id?: string | null
          business_id?: string
          created_at?: string
          current_stage?: string | null
          estimated_timeline?: string | null
          goal_headline?: string
          goal_metric?: string | null
          id?: string
          is_active?: boolean
          last_reassessed_at?: string | null
          strategy_summary?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "strategies_audit_id_fkey"
            columns: ["audit_id"]
            isOneToOne: false
            referencedRelation: "business_audits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "strategies_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      strategy_initiatives: {
        Row: {
          advisor: Json | null
          business_id: string
          created_at: string
          description: string | null
          id: string
          objective_id: string
          order: number
          title: string
          updated_at: string
        }
        Insert: {
          advisor?: Json | null
          business_id: string
          created_at?: string
          description?: string | null
          id?: string
          objective_id: string
          order?: number
          title: string
          updated_at?: string
        }
        Update: {
          advisor?: Json | null
          business_id?: string
          created_at?: string
          description?: string | null
          id?: string
          objective_id?: string
          order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "strategy_initiatives_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "strategy_initiatives_objective_id_fkey"
            columns: ["objective_id"]
            isOneToOne: false
            referencedRelation: "strategy_objectives"
            referencedColumns: ["id"]
          },
        ]
      }
      strategy_items: {
        Row: {
          business_id: string
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          month: number
          order: number
          start_date: string | null
          title: string
        }
        Insert: {
          business_id: string
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          month: number
          order?: number
          start_date?: string | null
          title: string
        }
        Update: {
          business_id?: string
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          month?: number
          order?: number
          start_date?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "strategy_items_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      strategy_objectives: {
        Row: {
          advisor: Json | null
          business_id: string
          created_at: string
          id: string
          order: number
          outcome: string | null
          pillar_id: string
          quarter: number | null
          title: string
          updated_at: string
        }
        Insert: {
          advisor?: Json | null
          business_id: string
          created_at?: string
          id?: string
          order?: number
          outcome?: string | null
          pillar_id: string
          quarter?: number | null
          title: string
          updated_at?: string
        }
        Update: {
          advisor?: Json | null
          business_id?: string
          created_at?: string
          id?: string
          order?: number
          outcome?: string | null
          pillar_id?: string
          quarter?: number | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "strategy_objectives_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "strategy_objectives_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "strategy_pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      strategy_pillars: {
        Row: {
          advisor: Json | null
          business_id: string
          created_at: string
          current_maturity: number
          expected_impact: string | null
          id: string
          name: string
          order: number
          priority: number
          strategy_id: string
          updated_at: string
          why_it_matters: string | null
        }
        Insert: {
          advisor?: Json | null
          business_id: string
          created_at?: string
          current_maturity?: number
          expected_impact?: string | null
          id?: string
          name: string
          order?: number
          priority?: number
          strategy_id: string
          updated_at?: string
          why_it_matters?: string | null
        }
        Update: {
          advisor?: Json | null
          business_id?: string
          created_at?: string
          current_maturity?: number
          expected_impact?: string | null
          id?: string
          name?: string
          order?: number
          priority?: number
          strategy_id?: string
          updated_at?: string
          why_it_matters?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "strategy_pillars_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "strategy_pillars_strategy_id_fkey"
            columns: ["strategy_id"]
            isOneToOne: false
            referencedRelation: "strategies"
            referencedColumns: ["id"]
          },
        ]
      }
      strategy_quarters: {
        Row: {
          business_id: string
          created_at: string
          estimated_impact: string | null
          expected_outcomes: string[]
          id: string
          key_initiatives: string[]
          narrative: string | null
          order: number
          quarter: number
          strategy_id: string
          success_metrics: Json
          theme: string
          updated_at: string
        }
        Insert: {
          business_id: string
          created_at?: string
          estimated_impact?: string | null
          expected_outcomes?: string[]
          id?: string
          key_initiatives?: string[]
          narrative?: string | null
          order?: number
          quarter: number
          strategy_id: string
          success_metrics?: Json
          theme: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          estimated_impact?: string | null
          expected_outcomes?: string[]
          id?: string
          key_initiatives?: string[]
          narrative?: string | null
          order?: number
          quarter?: number
          strategy_id?: string
          success_metrics?: Json
          theme?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "strategy_quarters_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "strategy_quarters_strategy_id_fkey"
            columns: ["strategy_id"]
            isOneToOne: false
            referencedRelation: "strategies"
            referencedColumns: ["id"]
          },
        ]
      }
      task_guides: {
        Row: {
          business_id: string
          content: Json
          created_at: string
          id: string
          task_id: string
          updated_at: string
        }
        Insert: {
          business_id: string
          content: Json
          created_at?: string
          id?: string
          task_id: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          content?: Json
          created_at?: string
          id?: string
          task_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_guides_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_guides_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: true
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_research: {
        Row: {
          business_id: string
          content: Json
          created_at: string
          id: string
          task_id: string
          updated_at: string
        }
        Insert: {
          business_id: string
          content: Json
          created_at?: string
          id?: string
          task_id: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          content?: Json
          created_at?: string
          id?: string
          task_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_research_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_research_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: true
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          advisor: Json | null
          audit_opportunity_id: string | null
          business_id: string
          campaign_id: string | null
          campaign_phase: string | null
          category: string
          channel: string | null
          checklist: Json
          completed_at: string | null
          content_format: string | null
          created_at: string
          description: string | null
          difficulty: string | null
          due_date: string | null
          effort: string | null
          estimated_time: string | null
          id: string
          impact: number
          initiative_id: string | null
          parent_task_id: string | null
          pillar_id: string | null
          priority: number
          quarter: number | null
          resource_type: string | null
          source: Json | null
          source_suggestion_id: string | null
          start_date: string | null
          status: string
          task_kind: string
          title: string
          why: string | null
        }
        Insert: {
          advisor?: Json | null
          audit_opportunity_id?: string | null
          business_id: string
          campaign_id?: string | null
          campaign_phase?: string | null
          category?: string
          channel?: string | null
          checklist?: Json
          completed_at?: string | null
          content_format?: string | null
          created_at?: string
          description?: string | null
          difficulty?: string | null
          due_date?: string | null
          effort?: string | null
          estimated_time?: string | null
          id?: string
          impact?: number
          initiative_id?: string | null
          parent_task_id?: string | null
          pillar_id?: string | null
          priority?: number
          quarter?: number | null
          resource_type?: string | null
          source?: Json | null
          source_suggestion_id?: string | null
          start_date?: string | null
          status?: string
          task_kind?: string
          title: string
          why?: string | null
        }
        Update: {
          advisor?: Json | null
          audit_opportunity_id?: string | null
          business_id?: string
          campaign_id?: string | null
          campaign_phase?: string | null
          category?: string
          channel?: string | null
          checklist?: Json
          completed_at?: string | null
          content_format?: string | null
          created_at?: string
          description?: string | null
          difficulty?: string | null
          due_date?: string | null
          effort?: string | null
          estimated_time?: string | null
          id?: string
          impact?: number
          initiative_id?: string | null
          parent_task_id?: string | null
          pillar_id?: string | null
          priority?: number
          quarter?: number | null
          resource_type?: string | null
          source?: Json | null
          source_suggestion_id?: string | null
          start_date?: string | null
          status?: string
          task_kind?: string
          title?: string
          why?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tasks_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_initiative_id_fkey"
            columns: ["initiative_id"]
            isOneToOne: false
            referencedRelation: "strategy_initiatives"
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
            foreignKeyName: "tasks_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "strategy_pillars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_source_suggestion_id_fkey"
            columns: ["source_suggestion_id"]
            isOneToOne: false
            referencedRelation: "mission_suggestions"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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

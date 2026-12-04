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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      attendance: {
        Row: {
          entry_type: string
          is_keeper: boolean
          joined_at: string
          match_id: string
          member_id: string
        }
        Insert: {
          entry_type: string
          is_keeper?: boolean
          joined_at?: string
          match_id: string
          member_id: string
        }
        Update: {
          entry_type?: string
          is_keeper?: boolean
          joined_at?: string
          match_id?: string
          member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      fee_charges: {
        Row: {
          amount: number
          fee_id: string
          id: string
          member_id: string
          method: string
          status: string
          updated_at: string
        }
        Insert: {
          amount: number
          fee_id: string
          id?: string
          member_id: string
          method?: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          fee_id?: string
          id?: string
          member_id?: string
          method?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fee_charges_fee_id_fkey"
            columns: ["fee_id"]
            isOneToOne: false
            referencedRelation: "monthly_fees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fee_charges_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      group_fund: {
        Row: {
          created_at: string
          group_id: string
          id: string
          target: number
          title: string
        }
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          target: number
          title: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          target?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_fund_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_fund_entries: {
        Row: {
          amount: number
          created_at: string
          description: string
          fund_id: string
          id: string
          kind: string
          member_id: string | null
          status: string
        }
        Insert: {
          amount: number
          created_at?: string
          description?: string
          fund_id: string
          id?: string
          kind: string
          member_id?: string | null
          status?: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string
          fund_id?: string
          id?: string
          kind?: string
          member_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_fund_entries_fund_id_fkey"
            columns: ["fund_id"]
            isOneToOne: false
            referencedRelation: "group_fund"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_fund_entries_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      group_roles: {
        Row: {
          group_id: string
          role: string
          user_id: string
        }
        Insert: {
          group_id: string
          role: string
          user_id: string
        }
        Update: {
          group_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_roles_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          id: string
          invite_code: string
          is_demo: boolean
          name: string
          pix_key: string
        }
        Insert: {
          id?: string
          invite_code?: string
          is_demo?: boolean
          name: string
          pix_key?: string
        }
        Update: {
          id?: string
          invite_code?: string
          is_demo?: boolean
          name?: string
          pix_key?: string
        }
        Relationships: []
      }
      match_stats: {
        Row: {
          assists: number
          goals: number
          match_id: string
          member_id: string
        }
        Insert: {
          assists?: number
          goals?: number
          match_id: string
          member_id: string
        }
        Update: {
          assists?: number
          goals?: number
          match_id?: string
          member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_stats_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_stats_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          address: string
          general_open: boolean
          group_id: string
          id: string
          keeper_limit: number
          line_limit: number
          priority_until: string
          starts_at: string
          status: string
          venue: string
          venue_phone: string
        }
        Insert: {
          address?: string
          general_open?: boolean
          group_id: string
          id?: string
          keeper_limit?: number
          line_limit?: number
          priority_until: string
          starts_at: string
          status?: string
          venue: string
          venue_phone?: string
        }
        Update: {
          address?: string
          general_open?: boolean
          group_id?: string
          id?: string
          keeper_limit?: number
          line_limit?: number
          priority_until?: string
          starts_at?: string
          status?: string
          venue?: string
          venue_phone?: string
        }
        Relationships: [
          {
            foreignKeyName: "matches_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      members: {
        Row: {
          group_id: string
          id: string
          initial_level: number
          nickname: string
          player_type: string
          playing_position: string
          user_id: string | null
        }
        Insert: {
          group_id: string
          id?: string
          initial_level?: number
          nickname: string
          player_type?: string
          playing_position: string
          user_id?: string | null
        }
        Update: {
          group_id?: string
          id?: string
          initial_level?: number
          nickname?: string
          player_type?: string
          playing_position?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      monthly_fees: {
        Row: {
          created_at: string
          description: string
          group_id: string
          id: string
          kind: string
          match_id: string | null
          month: string
          total_amount: number
        }
        Insert: {
          created_at?: string
          description?: string
          group_id: string
          id?: string
          kind: string
          match_id?: string | null
          month?: string
          total_amount: number
        }
        Update: {
          created_at?: string
          description?: string
          group_id?: string
          id?: string
          kind?: string
          match_id?: string | null
          month?: string
          total_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "monthly_fees_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monthly_fees_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          display_name: string
          id: string
        }
        Insert: {
          display_name?: string
          id: string
        }
        Update: {
          display_name?: string
          id?: string
        }
        Relationships: []
      }
      ratings: {
        Row: {
          match_id: string
          rater_id: string
          score: number
          target_id: string
        }
        Insert: {
          match_id: string
          rater_id: string
          score: number
          target_id: string
        }
        Update: {
          match_id?: string
          rater_id?: string
          score?: number
          target_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ratings_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ratings_rater_id_fkey"
            columns: ["rater_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ratings_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      team_draws: {
        Row: {
          created_at: string
          match_id: string
          mode: string
          teams: Json
        }
        Insert: {
          created_at?: string
          match_id: string
          mode: string
          teams: Json
        }
        Update: {
          created_at?: string
          match_id?: string
          mode?: string
          teams?: Json
        }
        Relationships: [
          {
            foreignKeyName: "team_draws_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: true
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      presence: {
        Row: {
          entry_type: string | null
          is_keeper: boolean | null
          joined_at: string | null
          match_id: string | null
          member_id: string | null
          status: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      confirm_fee_payment: { Args: { p_charge: string }; Returns: undefined }
      confirm_fund_entry: { Args: { p_entry: string }; Returns: undefined }
      confirm_presence: {
        Args: { p_game: string; p_going: boolean }
        Returns: string
      }
      contribute_fund: {
        Args: { p_amount: number; p_fund: string }
        Returns: undefined
      }
      create_fund: {
        Args: { p_group: string; p_target: number; p_title: string }
        Returns: string
      }
      create_group: {
        Args: {
          p_level: number
          p_name: string
          p_nickname: string
          p_position: string
        }
        Returns: string
      }
      create_match: {
        Args: {
          p_address: string
          p_group: string
          p_keepers: number
          p_line: number
          p_phone: string
          p_priority: string
          p_starts: string
          p_venue: string
        }
        Returns: string
      }
      create_match_fee: {
        Args: { p_amount: number; p_match: string }
        Returns: string
      }
      create_monthly_fee: {
        Args: { p_group: string; p_month: string; p_total: number }
        Returns: string
      }
      fund_expense: {
        Args: { p_amount: number; p_description: string; p_fund: string }
        Returns: undefined
      }
      is_group_admin: { Args: { g: string }; Returns: boolean }
      is_group_member: { Args: { g: string }; Returns: boolean }
      join_group: {
        Args: {
          p_code: string
          p_level: number
          p_nickname: string
          p_position: string
        }
        Returns: string
      }
      match_action: {
        Args: { p_action: string; p_game: string }
        Returns: undefined
      }
      rate_player: {
        Args: { p_game: string; p_score: number; p_target: string }
        Returns: undefined
      }
      report_fee_payment: {
        Args: { p_charge: string; p_method: string }
        Returns: undefined
      }
      save_draw: {
        Args: { p_game: string; p_mode: string; p_teams: Json }
        Returns: undefined
      }
      save_match: {
        Args: {
          p_address: string
          p_group: string
          p_keepers: number
          p_line: number
          p_match: string
          p_phone: string
          p_priority: string
          p_starts: string
          p_venue: string
        }
        Returns: string
      }
      save_member: {
        Args: {
          p_level: number
          p_member: string
          p_nickname: string
          p_position: string
          p_type: string
        }
        Returns: undefined
      }
      save_stats: {
        Args: {
          p_assists: number
          p_game: string
          p_goals: number
          p_member: string
        }
        Returns: undefined
      }
      set_pix_key: {
        Args: { p_group: string; p_key: string }
        Returns: undefined
      }
      workspace: { Args: { g: string }; Returns: Json }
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

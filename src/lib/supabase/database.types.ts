// Hand-written in the shape `supabase gen types typescript` produces, from supabase/migrations.
// Regenerate once the project exists:
//   npx supabase gen types typescript --project-id <ref> > src/lib/supabase/database.types.ts
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; display_name: string; school_label: string; created_at: string; updated_at: string }
        Insert: { id: string; display_name?: string; school_label?: string; created_at?: string; updated_at?: string }
        Update: { id?: string; display_name?: string; school_label?: string; created_at?: string; updated_at?: string }
        Relationships: []
      }
      akshara_orders: {
        Row: { id: string; teacher_id: string | null; slug: string; name: string; steps: Json; created_at: string; updated_at: string }
        Insert: { id?: string; teacher_id?: string | null; slug: string; name: string; steps: Json; created_at?: string; updated_at?: string }
        Update: { id?: string; teacher_id?: string | null; slug?: string; name?: string; steps?: Json; created_at?: string; updated_at?: string }
        Relationships: []
      }
      classes: {
        Row: { client_ref: string | null; id: string; teacher_id: string; name: string; grade: number; created_at: string; updated_at: string }
        Insert: { client_ref?: string | null; id?: string; teacher_id: string; name: string; grade: number; created_at?: string; updated_at?: string }
        Update: { client_ref?: string | null; id?: string; teacher_id?: string; name?: string; grade?: number; created_at?: string; updated_at?: string }
        Relationships: []
      }
      reading_groups: {
        Row: { client_ref: string | null; id: string; teacher_id: string; class_id: string; name: string; order_id: string | null; order_step: number; learned_parts: string[]; created_at: string; updated_at: string }
        Insert: { client_ref?: string | null; id?: string; teacher_id: string; class_id: string; name: string; order_id?: string | null; order_step?: number; learned_parts?: string[]; created_at?: string; updated_at?: string }
        Update: { client_ref?: string | null; id?: string; teacher_id?: string; class_id?: string; name?: string; order_id?: string | null; order_step?: number; learned_parts?: string[]; created_at?: string; updated_at?: string }
        Relationships: []
      }
      children: {
        Row: { id: string; teacher_id: string; class_id: string; group_id: string | null; code_name: string; created_at: string; updated_at: string }
        Insert: { id?: string; teacher_id: string; class_id: string; group_id?: string | null; code_name: string; created_at?: string; updated_at?: string }
        Update: { id?: string; teacher_id?: string; class_id?: string; group_id?: string | null; code_name?: string; created_at?: string; updated_at?: string }
        Relationships: []
      }
      stories: {
        Row: { client_ref: string | null; id: string; teacher_id: string; group_id: string | null; title: string; theme: string; sentences: string[]; questions: string[]; status: Database["public"]["Enums"]["story_status"]; measures: Json; provider: string; approved_at: string | null; created_at: string; updated_at: string }
        Insert: { client_ref?: string | null; id?: string; teacher_id: string; group_id?: string | null; title: string; theme?: string; sentences: string[]; questions?: string[]; status?: Database["public"]["Enums"]["story_status"]; measures?: Json; provider?: string; approved_at?: string | null; created_at?: string; updated_at?: string }
        Update: { client_ref?: string | null; id?: string; teacher_id?: string; group_id?: string | null; title?: string; theme?: string; sentences?: string[]; questions?: string[]; status?: Database["public"]["Enums"]["story_status"]; measures?: Json; provider?: string; approved_at?: string | null; created_at?: string; updated_at?: string }
        Relationships: []
      }
      story_audio: {
        Row: { story_id: string; teacher_id: string; sentence_index: number; storage_path: string; created_at: string }
        Insert: { story_id: string; teacher_id: string; sentence_index: number; storage_path: string; created_at?: string }
        Update: { story_id?: string; teacher_id?: string; sentence_index?: number; storage_path?: string; created_at?: string }
        Relationships: []
      }
      marks: {
        Row: { question_index: number | null; id: string; client_id: string; teacher_id: string; story_id: string; child_id: string; result: Database["public"]["Enums"]["mark_result"]; marked_at: string }
        Insert: { question_index?: number | null; id?: string; client_id: string; teacher_id: string; story_id: string; child_id: string; result: Database["public"]["Enums"]["mark_result"]; marked_at?: string }
        Update: { question_index?: number | null; id?: string; client_id?: string; teacher_id?: string; story_id?: string; child_id?: string; result?: Database["public"]["Enums"]["mark_result"]; marked_at?: string }
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      delete_my_data: { Args: Record<PropertyKey, never>; Returns: undefined }
      take_ai_quota: { Args: { kind: string }; Returns: boolean }
    }
    Enums: {
      mark_result: "right" | "partly" | "notyet"
      story_status: "draft" | "approved"
    }
    CompositeTypes: { [_ in never]: never }
  }
}

type Tables = Database["public"]["Tables"]
export type TableRow<T extends keyof Tables> = Tables[T]["Row"]
export type TableInsert<T extends keyof Tables> = Tables[T]["Insert"]
export type MarkResult = Database["public"]["Enums"]["mark_result"]

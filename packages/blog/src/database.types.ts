export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      article_revisions: {
        Row: {
          article_id: string
          author_id: string
          body: NonNullable<Json>
          category_id: string | null
          created_at: string
          created_by: string | null
          excerpt: string
          featured_alt: string | null
          featured_captions_id: string | null
          featured_media_id: string | null
          featured_poster_id: string | null
          featured_transcript: string | null
          id: string
          number: number
          published_at: string | null
          reading_minutes: number
          related_article_ids: string[]
          schema_version: number
          search: unknown
          search_text: string
          seo_description: string | null
          seo_title: string | null
          slug: string | null
          social_media_id: string | null
          subtitle: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          author_id: string
          body?: NonNullable<Json>
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          excerpt?: string
          featured_alt?: string | null
          featured_captions_id?: string | null
          featured_media_id?: string | null
          featured_poster_id?: string | null
          featured_transcript?: string | null
          id?: string
          number: number
          published_at?: string | null
          reading_minutes?: number
          related_article_ids?: string[]
          schema_version?: number
          search?: never
          search_text?: string
          seo_description?: string | null
          seo_title?: string | null
          slug?: string | null
          social_media_id?: string | null
          subtitle?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          article_id?: string
          author_id?: string
          body?: NonNullable<Json>
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          excerpt?: string
          featured_alt?: string | null
          featured_captions_id?: string | null
          featured_media_id?: string | null
          featured_poster_id?: string | null
          featured_transcript?: string | null
          id?: string
          number?: number
          published_at?: string | null
          reading_minutes?: number
          related_article_ids?: string[]
          schema_version?: number
          search?: never
          search_text?: string
          seo_description?: string | null
          seo_title?: string | null
          slug?: string | null
          social_media_id?: string | null
          subtitle?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "article_revisions_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_revisions_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "public_articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_revisions_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "authors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_revisions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_revisions_featured_captions_id_fkey"
            columns: ["featured_captions_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_revisions_featured_media_id_fkey"
            columns: ["featured_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_revisions_featured_poster_id_fkey"
            columns: ["featured_poster_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_revisions_social_media_id_fkey"
            columns: ["social_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      article_slug_redirects: {
        Row: {
          article_id: string
          created_at: string
          from_slug: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          created_at?: string
          from_slug: string
        }
        Update: {
          article_id?: string
          created_at?: string
          from_slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "article_slug_redirects_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_slug_redirects_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "public_articles"
            referencedColumns: ["id"]
          },
        ]
      }
      articles: {
        Row: {
          created_at: string
          id: string
          lock_version: number
          publish_at: string | null
          published_revision_id: string | null
          slug: string | null
          status: string
          updated_at: string
          working_revision_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          lock_version?: number
          publish_at?: string | null
          published_revision_id?: string | null
          slug?: string | null
          status?: string
          updated_at?: string
          working_revision_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          lock_version?: number
          publish_at?: string | null
          published_revision_id?: string | null
          slug?: string | null
          status?: string
          updated_at?: string
          working_revision_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "articles_published_revision_id_fkey"
            columns: ["published_revision_id"]
            isOneToOne: false
            referencedRelation: "article_revisions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_published_revision_id_fkey"
            columns: ["published_revision_id"]
            isOneToOne: false
            referencedRelation: "public_articles"
            referencedColumns: ["revision_id"]
          },
          {
            foreignKeyName: "articles_working_revision_id_fkey"
            columns: ["working_revision_id"]
            isOneToOne: false
            referencedRelation: "article_revisions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_working_revision_id_fkey"
            columns: ["working_revision_id"]
            isOneToOne: false
            referencedRelation: "public_articles"
            referencedColumns: ["revision_id"]
          },
        ]
      }
      audit_events: {
        Row: {
          actor: string | null
          created_at: string
          details: NonNullable<Json>
          event: string
          id: number
          object_id: string | null
          object_type: string
        }
        ComputedFields: never
        Insert: {
          actor?: string | null
          created_at?: string
          details?: NonNullable<Json>
          event: string
          id?: never
          object_id?: string | null
          object_type: string
        }
        Update: {
          actor?: string | null
          created_at?: string
          details?: NonNullable<Json>
          event?: string
          id?: never
          object_id?: string | null
          object_type?: string
        }
        Relationships: []
      }
      authors: {
        Row: {
          active: boolean
          avatar_media_id: string | null
          bio: string
          id: string
          links: NonNullable<Json>
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          avatar_media_id?: string | null
          bio?: string
          id?: string
          links?: NonNullable<Json>
          name: string
          slug: string
        }
        Update: {
          active?: boolean
          avatar_media_id?: string | null
          bio?: string
          id?: string
          links?: NonNullable<Json>
          name?: string
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "authors_avatar_media_id_fkey"
            columns: ["avatar_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_settings: {
        Row: {
          default_social_media_id: string | null
          featured_article_id: string | null
          id: boolean
        }
        ComputedFields: never
        Insert: {
          default_social_media_id?: string | null
          featured_article_id?: string | null
          id?: boolean
        }
        Update: {
          default_social_media_id?: string | null
          featured_article_id?: string | null
          id?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "blog_settings_default_social_media_id_fkey"
            columns: ["default_social_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blog_settings_featured_article_id_fkey"
            columns: ["featured_article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blog_settings_featured_article_id_fkey"
            columns: ["featured_article_id"]
            isOneToOne: false
            referencedRelation: "public_articles"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          active: boolean
          description: string
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          description?: string
          id?: string
          name: string
          slug: string
        }
        Update: {
          active?: boolean
          description?: string
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      media_assets: {
        Row: {
          byte_size: number
          created_at: string
          duration_seconds: number | null
          height: number | null
          id: string
          kind: string
          mime_type: string
          object_key: string
          original_name: string | null
          public_at: string | null
          status: string
          uploaded_by: string | null
          width: number | null
        }
        ComputedFields: never
        Insert: {
          byte_size: number
          created_at?: string
          duration_seconds?: number | null
          height?: number | null
          id?: string
          kind: string
          mime_type: string
          object_key: string
          original_name?: string | null
          public_at?: string | null
          status?: string
          uploaded_by?: string | null
          width?: number | null
        }
        Update: {
          byte_size?: number
          created_at?: string
          duration_seconds?: number | null
          height?: number | null
          id?: string
          kind?: string
          mime_type?: string
          object_key?: string
          original_name?: string | null
          public_at?: string | null
          status?: string
          uploaded_by?: string | null
          width?: number | null
        }
        Relationships: []
      }
      revision_media: {
        Row: {
          media_id: string
          revision_id: string
        }
        ComputedFields: never
        Insert: {
          media_id: string
          revision_id: string
        }
        Update: {
          media_id?: string
          revision_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "revision_media_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "revision_media_revision_id_fkey"
            columns: ["revision_id"]
            isOneToOne: false
            referencedRelation: "article_revisions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "revision_media_revision_id_fkey"
            columns: ["revision_id"]
            isOneToOne: false
            referencedRelation: "public_articles"
            referencedColumns: ["revision_id"]
          },
        ]
      }
      revision_tags: {
        Row: {
          revision_id: string
          tag_id: string
        }
        ComputedFields: never
        Insert: {
          revision_id: string
          tag_id: string
        }
        Update: {
          revision_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "revision_tags_revision_id_fkey"
            columns: ["revision_id"]
            isOneToOne: false
            referencedRelation: "article_revisions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "revision_tags_revision_id_fkey"
            columns: ["revision_id"]
            isOneToOne: false
            referencedRelation: "public_articles"
            referencedColumns: ["revision_id"]
          },
          {
            foreignKeyName: "revision_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      staff: {
        Row: {
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          role?: string
          user_id: string
        }
        Update: {
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      tags: {
        Row: {
          active: boolean
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          id?: string
          name: string
          slug: string
        }
        Update: {
          active?: boolean
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
    }
    Views: {
      public_articles: {
        Row: {
          author_id: string | null
          body: Json | null
          category_id: string | null
          excerpt: string | null
          featured_alt: string | null
          featured_captions_id: string | null
          featured_media_id: string | null
          featured_poster_id: string | null
          featured_transcript: string | null
          id: string | null
          published_at: string | null
          reading_minutes: number | null
          related_article_ids: string[] | null
          revision_id: string | null
          schema_version: number | null
          seo_description: string | null
          seo_title: string | null
          slug: string | null
          social_media_id: string | null
          subtitle: string | null
          title: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "article_revisions_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "authors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_revisions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_revisions_featured_captions_id_fkey"
            columns: ["featured_captions_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_revisions_featured_media_id_fkey"
            columns: ["featured_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_revisions_featured_poster_id_fkey"
            columns: ["featured_poster_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_revisions_social_media_id_fkey"
            columns: ["social_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      archive_article: {
        Args: { p_article: string; p_expected_version: number }
        Returns: number
      }
      audit: {
        Args: {
          details?: Json
          event: string
          object_id: string
          object_type: string
        }
        Returns: undefined
      }
      body_is_safe: { Args: { body: Json }; Returns: boolean }
      body_media_ids: { Args: { body: Json }; Returns: string[] }
      copy_revision: {
        Args: { p_article: string; p_source: string }
        Returns: string
      }
      create_article: {
        Args: { p_author: string; p_title: string }
        Returns: string
      }
      duplicate_article: { Args: { p_article: string }; Returns: string }
      featured_article_id: { Args: Record<PropertyKey, never>; Returns: string }
      is_site_media: { Args: { p_media: string }; Returns: boolean }
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      lock_article: {
        Args: { p_article: string; p_expected_version: number }
        Returns: {
          created_at: string
          id: string
          lock_version: number
          publish_at: string | null
          published_revision_id: string | null
          slug: string | null
          status: string
          updated_at: string
          working_revision_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "articles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      merge_category: {
        Args: { p_from: string; p_into: string }
        Returns: undefined
      }
      merge_tag: {
        Args: { p_from: string; p_into: string }
        Returns: undefined
      }
      orphaned_public_media: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          object_key: string
        }[]
      }
      ping: { Args: Record<PropertyKey, never>; Returns: string }
      publish_article: {
        Args: {
          p_article: string
          p_expected_version: number
          p_publish_at?: string
        }
        Returns: number
      }
      related_articles: {
        Args: { p_article: string; p_limit?: number }
        Returns: {
          author_id: string | null
          body: Json | null
          category_id: string | null
          excerpt: string | null
          featured_alt: string | null
          featured_captions_id: string | null
          featured_media_id: string | null
          featured_poster_id: string | null
          featured_transcript: string | null
          id: string | null
          published_at: string | null
          reading_minutes: number | null
          related_article_ids: string[] | null
          revision_id: string | null
          schema_version: number | null
          seo_description: string | null
          seo_title: string | null
          slug: string | null
          social_media_id: string | null
          subtitle: string | null
          title: string | null
          updated_at: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "public_articles"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      require_staff: { Args: Record<PropertyKey, never>; Returns: undefined }
      resolve_slug: {
        Args: { p_slug: string }
        Returns: {
          slug: string
        }[]
      }
      restore_revision: {
        Args: {
          p_article: string
          p_expected_version: number
          p_revision: string
        }
        Returns: number
      }
      save_revision: {
        Args: { p_article: string; p_changes: Json; p_expected_version: number }
        Returns: number
      }
      search_articles: {
        Args: {
          p_category?: string
          p_limit?: number
          p_offset?: number
          p_query?: string
          p_tag?: string
        }
        Returns: {
          author_id: string
          category_id: string
          excerpt: string
          featured_alt: string
          featured_media_id: string
          featured_poster_id: string
          id: string
          published_at: string
          reading_minutes: number
          slug: string
          title: string
          total_count: number
          updated_at: string
        }[]
      }
      touch_article: { Args: { p_article: string }; Returns: number }
      unarchive_article: {
        Args: { p_article: string; p_expected_version: number }
        Returns: number
      }
      unpublish_article: {
        Args: { p_article: string; p_expected_version: number }
        Returns: number
      }
      withdraw_article: {
        Args: {
          p_article: string
          p_event: string
          p_expected_version: number
          p_status: string
        }
        Returns: number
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
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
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
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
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
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const

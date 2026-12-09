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
      delivery_conversas: {
        Row: {
          location_id: string
          mensagens: NonNullable<Json>
          telefone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          location_id: string
          mensagens?: NonNullable<Json>
          telefone: string
          updated_at?: string
        }
        Update: {
          location_id?: string
          mensagens?: NonNullable<Json>
          telefone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_conversas_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_menu: {
        Row: {
          acomp_extra: number | null
          acomp_inclusos: number | null
          acomp_opcoes: string[] | null
          ativo: boolean
          created_at: string
          descricao: string | null
          foto_url: string | null
          grupos: Json | null
          id: string
          location_id: string
          nome: string
          ordem: number
          secao: string
          tamanhos: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          acomp_extra?: number | null
          acomp_inclusos?: number | null
          acomp_opcoes?: string[] | null
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          foto_url?: string | null
          grupos?: Json | null
          id?: string
          location_id: string
          nome: string
          ordem?: number
          secao: string
          tamanhos: NonNullable<Json>
        }
        Update: {
          acomp_extra?: number | null
          acomp_inclusos?: number | null
          acomp_opcoes?: string[] | null
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          foto_url?: string | null
          grupos?: Json | null
          id?: string
          location_id?: string
          nome?: string
          ordem?: number
          secao?: string
          tamanhos?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "delivery_menu_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_orders: {
        Row: {
          cliente_nome: string
          cliente_telefone: string
          created_at: string
          endereco: string
          id: string
          itens: NonNullable<Json>
          location_id: string
          numero: number
          observacao: string | null
          pagamento: string
          status: string
          taxa_entrega: number
          total: number
          troco_para: number | null
          updated_at: string
          whatsapp_chat: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_nome: string
          cliente_telefone: string
          created_at?: string
          endereco: string
          id?: string
          itens: NonNullable<Json>
          location_id: string
          numero?: never
          observacao?: string | null
          pagamento: string
          status?: string
          taxa_entrega?: number
          total: number
          troco_para?: number | null
          updated_at?: string
          whatsapp_chat?: string | null
        }
        Update: {
          cliente_nome?: string
          cliente_telefone?: string
          created_at?: string
          endereco?: string
          id?: string
          itens?: NonNullable<Json>
          location_id?: string
          numero?: never
          observacao?: string | null
          pagamento?: string
          status?: string
          taxa_entrega?: number
          total?: number
          troco_para?: number | null
          updated_at?: string
          whatsapp_chat?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "delivery_orders_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_consumptions: {
        Row: {
          amount: number
          consumed_at: string
          created_at: string
          created_by: string
          description: string | null
          employee_id: string
          id: string
          location_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          consumed_at?: string
          created_at?: string
          created_by: string
          description?: string | null
          employee_id: string
          id?: string
          location_id: string
        }
        Update: {
          amount?: number
          consumed_at?: string
          created_at?: string
          created_by?: string
          description?: string | null
          employee_id?: string
          id?: string
          location_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_consumptions_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_consumptions_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      employees: {
        Row: {
          active: boolean
          created_at: string
          id: string
          location_id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          location_id: string
          name: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          location_id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "employees_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      locations: {
        Row: {
          active: boolean
          address: string | null
          ask_operator_name: boolean
          brand_name: string | null
          casquinha_price: number
          created_at: string
          delivery_agent_name: string | null
          delivery_cor: string | null
          delivery_enabled: boolean
          delivery_fee: number
          delivery_info: string | null
          delivery_whatsapp: string | null
          employee_consumption_hidden: boolean
          finance_enabled: boolean
          garcom_enabled: boolean
          id: string
          logo_url: string | null
          pdv_tema: string | null
          name: string
          pay_by_item: boolean
          pix_chave: string | null
          pix_cidade: string | null
          pix_nome: string | null
          scale_mode: string
          shift_change_hour: number
          shift_totals_hidden: boolean
          single_operator: boolean
          table_count: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          address?: string | null
          ask_operator_name?: boolean
          brand_name?: string | null
          casquinha_price?: number
          created_at?: string
          delivery_agent_name?: string | null
          delivery_cor?: string | null
          delivery_enabled?: boolean
          delivery_fee?: number
          delivery_info?: string | null
          delivery_whatsapp?: string | null
          employee_consumption_hidden?: boolean
          finance_enabled?: boolean
          garcom_enabled?: boolean
          id?: string
          logo_url?: string | null
          pdv_tema?: string | null
          name: string
          pay_by_item?: boolean
          pix_chave?: string | null
          pix_cidade?: string | null
          pix_nome?: string | null
          scale_mode?: string
          shift_change_hour?: number
          shift_totals_hidden?: boolean
          single_operator?: boolean
          table_count?: number
        }
        Update: {
          active?: boolean
          address?: string | null
          ask_operator_name?: boolean
          brand_name?: string | null
          casquinha_price?: number
          created_at?: string
          delivery_agent_name?: string | null
          delivery_cor?: string | null
          delivery_enabled?: boolean
          delivery_fee?: number
          delivery_info?: string | null
          delivery_whatsapp?: string | null
          employee_consumption_hidden?: boolean
          finance_enabled?: boolean
          garcom_enabled?: boolean
          id?: string
          logo_url?: string | null
          pdv_tema?: string | null
          name?: string
          pay_by_item?: boolean
          pix_chave?: string | null
          pix_cidade?: string | null
          pix_nome?: string | null
          scale_mode?: string
          shift_change_hour?: number
          shift_totals_hidden?: boolean
          single_operator?: boolean
          table_count?: number
        }
        Relationships: []
      }
      mesa_pedidos: {
        Row: {
          cancelado: boolean
          created_at: string
          fechado_em: string | null
          garcom: string | null
          id: string
          impresso: boolean
          itens: NonNullable<Json>
          location_id: string
          mesa: string
          numero: number
          sale_id: string | null
          total: number
        }
        ComputedFields: never
        Insert: {
          cancelado?: boolean
          created_at?: string
          fechado_em?: string | null
          garcom?: string | null
          id?: string
          impresso?: boolean
          itens: NonNullable<Json>
          location_id: string
          mesa: string
          numero?: never
          sale_id?: string | null
          total: number
        }
        Update: {
          cancelado?: boolean
          created_at?: string
          fechado_em?: string | null
          garcom?: string | null
          id?: string
          impresso?: boolean
          itens?: NonNullable<Json>
          location_id?: string
          mesa?: string
          numero?: never
          sale_id?: string | null
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "mesa_pedidos_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mesa_pedidos_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      product_price_history: {
        Row: {
          changed_at: string
          changed_by: string | null
          id: string
          new_price: number
          old_price: number
          product_id: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          new_price: number
          old_price: number
          product_id: string
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          new_price?: number
          old_price?: number
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_price_history_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product_sales_summary"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "product_price_history_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          active: boolean
          category: string | null
          created_by: string | null
          id: string
          location_id: string | null
          name: string
          price_per_gram: number
          product_type: string
          sort_order: number
          unit_price: number | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string | null
          created_by?: string | null
          id?: string
          location_id?: string | null
          name: string
          price_per_gram: number
          product_type?: string
          sort_order?: number
          unit_price?: number | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          active?: boolean
          category?: string | null
          created_by?: string | null
          id?: string
          location_id?: string | null
          name?: string
          price_per_gram?: number
          product_type?: string
          sort_order?: number
          unit_price?: number | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      purchases: {
        Row: {
          amount: number
          category: string
          created_at: string
          created_by: string | null
          id: string
          item: string
          location_id: string
          purchase_date: string
          quantity: number | null
          supplier: string | null
          unit: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          category: string
          created_at?: string
          created_by?: string | null
          id?: string
          item: string
          location_id: string
          purchase_date?: string
          quantity?: number | null
          supplier?: string | null
          unit?: string | null
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          created_by?: string | null
          id?: string
          item?: string
          location_id?: string
          purchase_date?: string
          quantity?: number | null
          supplier?: string | null
          unit?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchases_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      sales: {
        Row: {
          amount: number
          amount_received: number | null
          cancelled_at: string | null
          cancelled_by: string | null
          change_returned: number | null
          combined_items: Json | null
          combined_order_name: string | null
          created_at: string
          created_offline: boolean
          has_casquinha: boolean
          id: string
          is_combined: boolean | null
          location_id: string
          payment_method: string
          payment_split: Json | null
          price_per_gram: number
          product_id: string | null
          quantity: number
          shift_id: string
          status: string
          sync_reconciled: boolean
          synced_at: string | null
          weight_grams: number | null
          weight_source: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          amount_received?: number | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          change_returned?: number | null
          combined_items?: Json | null
          combined_order_name?: string | null
          created_at?: string
          created_offline?: boolean
          has_casquinha?: boolean
          id: string
          is_combined?: boolean | null
          location_id: string
          payment_method: string
          payment_split?: Json | null
          price_per_gram: number
          product_id?: string | null
          quantity?: number
          shift_id: string
          status?: string
          sync_reconciled?: boolean
          synced_at?: string | null
          weight_grams?: number | null
          weight_source: string
        }
        Update: {
          amount?: number
          amount_received?: number | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          change_returned?: number | null
          combined_items?: Json | null
          combined_order_name?: string | null
          created_at?: string
          created_offline?: boolean
          has_casquinha?: boolean
          id?: string
          is_combined?: boolean | null
          location_id?: string
          payment_method?: string
          payment_split?: Json | null
          price_per_gram?: number
          product_id?: string | null
          quantity?: number
          shift_id?: string
          status?: string
          sync_reconciled?: boolean
          synced_at?: string | null
          weight_grams?: number | null
          weight_source?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product_sales_summary"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "sales_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_shift_id_fkey"
            columns: ["shift_id"]
            isOneToOne: false
            referencedRelation: "shift_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_shift_id_fkey"
            columns: ["shift_id"]
            isOneToOne: false
            referencedRelation: "shifts"
            referencedColumns: ["id"]
          },
        ]
      }
      shifts: {
        Row: {
          closed_at: string | null
          closed_by: string | null
          id: string
          location_id: string
          opened_at: string
          opened_by: string
          operator_name: string | null
          sale_count: number
          shift_number: number
          status: string
          total_card: number
          total_cash: number
          total_pix: number
          total_sales: number
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          closed_by?: string | null
          id?: string
          location_id: string
          opened_at?: string
          opened_by: string
          operator_name?: string | null
          sale_count?: number
          shift_number: number
          status?: string
          total_card?: number
          total_cash?: number
          total_pix?: number
          total_sales?: number
        }
        Update: {
          closed_at?: string | null
          closed_by?: string | null
          id?: string
          location_id?: string
          opened_at?: string
          opened_by?: string
          operator_name?: string | null
          sale_count?: number
          shift_number?: number
          status?: string
          total_card?: number
          total_cash?: number
          total_pix?: number
          total_sales?: number
        }
        Relationships: [
          {
            foreignKeyName: "shifts_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_locations: {
        Row: {
          created_at: string
          location_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          location_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          location_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_locations_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          location_id: string | null
          role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id: string
          location_id?: string | null
          role: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          location_id?: string | null
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_profiles_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      daily_summary: {
        Row: {
          avg_ticket: number | null
          location_id: string | null
          sale_date: string | null
          total_amount: number | null
          total_card: number | null
          total_cash: number | null
          total_pix: number | null
          total_sales: number | null
          total_shifts: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "sales_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      product_sales_summary: {
        Row: {
          location_id: string | null
          product_id: string | null
          product_name: string | null
          product_type: string | null
          total_amount: number | null
          total_quantity: number | null
          total_sales: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "products_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      shift_summary: {
        Row: {
          avg_ticket: number | null
          closed_at: string | null
          duration_minutes: number | null
          id: string | null
          location_id: string | null
          opened_at: string | null
          opened_by: string | null
          shift_number: number | null
          status: string | null
          total_amount: number | null
          total_card: number | null
          total_cash: number | null
          total_pix: number | null
          total_sales: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "shifts_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      can_cancel_sale: { Args: { p_sale_id: string }; Returns: boolean }
      close_my_shift: { Args: { p_shift_id: string }; Returns: undefined }
      fn_calcular_itens: {
        Args: { p_itens: Json; p_loja: string }
        Returns: Json
      }
      fn_cardapio_loja: {
        Args: { loc: string }
        Returns: {
          cor: string
          info: string
          logo_url: string
          nome: string
          taxa: number
          whatsapp: string
        }[]
      }
      fn_fechar_mesa: {
        Args: { p_mesa: string; p_pagamento: string }
        Returns: string
      }
      fn_is_admin_of_location: { Args: { loc_id: string }; Returns: boolean }
      fn_lancar_mesa: {
        Args: { p_garcom?: string; p_itens: Json; p_mesa: string }
        Returns: {
          cancelado: boolean
          created_at: string
          fechado_em: string | null
          garcom: string | null
          id: string
          impresso: boolean
          itens: NonNullable<Json>
          location_id: string
          mesa: string
          numero: number
          sale_id: string | null
          total: number
        }
        SetofOptions: {
          from: "*"
          to: "mesa_pedidos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      fn_lancar_mesa_caixa: {
        Args: { p_itens: Json; p_mesa: string }
        Returns: {
          cancelado: boolean
          created_at: string
          fechado_em: string | null
          garcom: string | null
          id: string
          impresso: boolean
          itens: NonNullable<Json>
          location_id: string
          mesa: string
          numero: number
          sale_id: string | null
          total: number
        }
        SetofOptions: {
          from: "*"
          to: "mesa_pedidos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      fn_pedido_site: {
        Args: {
          p_endereco: string
          p_itens: Json
          p_loja: string
          p_nome: string
          p_obs?: string
          p_pagamento: string
          p_retirada?: boolean
          p_telefone: string
          p_troco?: number
        }
        Returns: Json
      }
      fn_preco_item: {
        Args: { p_item: string; p_opcoes: string[]; p_tamanho: string }
        Returns: number
      }
      get_my_location_id: { Args: Record<PropertyKey, never>; Returns: string }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_owner: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_owner_of_location: { Args: { loc_id: string }; Returns: boolean }
      recalc_shift_totals_for: {
        Args: { p_shift_id: string }
        Returns: undefined
      }
      switch_active_location: {
        Args: { p_location_id: string }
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

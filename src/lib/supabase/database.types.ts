export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "access_grants": {
                  Row: {
                    "course_id": string | null,"created_at": string,"expires_at": string | null,"id": string,"level_id": string | null,"module_id": string | null,"payment_id": string | null,"revoked_at": string | null,"starts_at": string,"subscription_id": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id"?: string | null,"created_at"?: string,"expires_at"?: string | null,"id"?: string,"level_id"?: string | null,"module_id"?: string | null,"payment_id"?: string | null,"revoked_at"?: string | null,"starts_at"?: string,"subscription_id"?: string | null,"user_id": string
                  }
                  Update: {
                    "course_id"?: string | null,"created_at"?: string,"expires_at"?: string | null,"id"?: string,"level_id"?: string | null,"module_id"?: string | null,"payment_id"?: string | null,"revoked_at"?: string | null,"starts_at"?: string,"subscription_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "access_grants_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "access_grants_level_id_fkey"
      columns: ["level_id"]
isOneToOne: false
      referencedRelation: "levels"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "access_grants_module_id_fkey"
      columns: ["module_id"]
isOneToOne: false
      referencedRelation: "modules"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "access_grants_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "access_grants_subscription_id_fkey"
      columns: ["subscription_id"]
isOneToOne: true
      referencedRelation: "subscriptions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "access_grants_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"app_errors": {
                  Row: {
                    "digest": string | null,"fingerprint": string,"first_seen_at": string,"kind": string,"last_seen_at": string,"message": string,"occurrences": number,"resolved_at": string | null,"route": string
                  }
                  ComputedFields: never
                  Insert: {
                    "digest"?: string | null,"fingerprint": string,"first_seen_at"?: string,"kind": string,"last_seen_at"?: string,"message": string,"occurrences"?: number,"resolved_at"?: string | null,"route": string
                  }
                  Update: {
                    "digest"?: string | null,"fingerprint"?: string,"first_seen_at"?: string,"kind"?: string,"last_seen_at"?: string,"message"?: string,"occurrences"?: number,"resolved_at"?: string | null,"route"?: string
                  }
                  Relationships: [
                    
                  ]
                },"certificates": {
                  Row: {
                    "code": string,"course_id": string | null,"id": string,"issued_at": string,"issued_by": string | null,"level_id": string | null,"revoked_at": string | null,"storage_path": string | null,"student_name": string,"title": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "code"?: string,"course_id"?: string | null,"id"?: string,"issued_at"?: string,"issued_by"?: string | null,"level_id"?: string | null,"revoked_at"?: string | null,"storage_path"?: string | null,"student_name": string,"title": string,"user_id"?: string | null
                  }
                  Update: {
                    "code"?: string,"course_id"?: string | null,"id"?: string,"issued_at"?: string,"issued_by"?: string | null,"level_id"?: string | null,"revoked_at"?: string | null,"storage_path"?: string | null,"student_name"?: string,"title"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "certificates_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "certificates_issued_by_fkey"
      columns: ["issued_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "certificates_level_id_fkey"
      columns: ["level_id"]
isOneToOne: false
      referencedRelation: "levels"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "certificates_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"contact_requests": {
                  Row: {
                    "course_id": string | null,"created_at": string,"email": string,"handled_at": string | null,"id": string,"message": string,"name": string,"phone": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id"?: string | null,"created_at"?: string,"email": string,"handled_at"?: string | null,"id"?: string,"message": string,"name": string,"phone"?: string | null
                  }
                  Update: {
                    "course_id"?: string | null,"created_at"?: string,"email"?: string,"handled_at"?: string | null,"id"?: string,"message"?: string,"name"?: string,"phone"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "contact_requests_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    }
                  ]
                },"courses": {
                  Row: {
                    "cover_path": string | null,"created_at": string,"currency": string,"description": string,"id": string,"monthly_price_cents": number | null,"position": number,"price_cents": number | null,"published": boolean,"slug": string,"summary": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cover_path"?: string | null,"created_at"?: string,"currency"?: string,"description"?: string,"id"?: string,"monthly_price_cents"?: number | null,"position"?: number,"price_cents"?: number | null,"published"?: boolean,"slug": string,"summary"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "cover_path"?: string | null,"created_at"?: string,"currency"?: string,"description"?: string,"id"?: string,"monthly_price_cents"?: number | null,"position"?: number,"price_cents"?: number | null,"published"?: boolean,"slug"?: string,"summary"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"lesson_contents": {
                  Row: {
                    "body": string,"lesson_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string,"lesson_id": string,"updated_at"?: string
                  }
                  Update: {
                    "body"?: string,"lesson_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lesson_contents_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: true
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    }
                  ]
                },"lesson_guides": {
                  Row: {
                    "created_at": string,"id": string,"lesson_id": string,"position": number,"storage_path": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"lesson_id": string,"position"?: number,"storage_path": string,"title": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"lesson_id"?: string,"position"?: number,"storage_path"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lesson_guides_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    }
                  ]
                },"lesson_progress": {
                  Row: {
                    "completed_at": string,"lesson_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string,"lesson_id": string,"user_id": string
                  }
                  Update: {
                    "completed_at"?: string,"lesson_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lesson_progress_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lesson_progress_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"lesson_videos": {
                  Row: {
                    "created_at": string,"duration_seconds": number | null,"external_url": string | null,"id": string,"lesson_id": string,"position": number,"source": Database["public"]['Enums']["video_source"],"storage_path": string | null,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"duration_seconds"?: number | null,"external_url"?: string | null,"id"?: string,"lesson_id": string,"position"?: number,"source"?: Database["public"]['Enums']["video_source"],"storage_path"?: string | null,"title": string
                  }
                  Update: {
                    "created_at"?: string,"duration_seconds"?: number | null,"external_url"?: string | null,"id"?: string,"lesson_id"?: string,"position"?: number,"source"?: Database["public"]['Enums']["video_source"],"storage_path"?: string | null,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lesson_videos_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    }
                  ]
                },"lessons": {
                  Row: {
                    "created_at": string,"id": string,"module_id": string,"position": number,"published": boolean,"summary": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"module_id": string,"position"?: number,"published"?: boolean,"summary"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"module_id"?: string,"position"?: number,"published"?: boolean,"summary"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lessons_module_id_fkey"
      columns: ["module_id"]
isOneToOne: false
      referencedRelation: "modules"
      referencedColumns: ["id"]
    }
                  ]
                },"levels": {
                  Row: {
                    "course_id": string,"created_at": string,"currency": string,"id": string,"monthly_price_cents": number | null,"position": number,"price_cents": number | null,"published": boolean,"summary": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"created_at"?: string,"currency"?: string,"id"?: string,"monthly_price_cents"?: number | null,"position"?: number,"price_cents"?: number | null,"published"?: boolean,"summary"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "course_id"?: string,"created_at"?: string,"currency"?: string,"id"?: string,"monthly_price_cents"?: number | null,"position"?: number,"price_cents"?: number | null,"published"?: boolean,"summary"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "levels_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    }
                  ]
                },"modules": {
                  Row: {
                    "created_at": string,"currency": string,"id": string,"level_id": string,"monthly_price_cents": number | null,"position": number,"price_cents": number | null,"published": boolean,"summary": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"currency"?: string,"id"?: string,"level_id": string,"monthly_price_cents"?: number | null,"position"?: number,"price_cents"?: number | null,"published"?: boolean,"summary"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"currency"?: string,"id"?: string,"level_id"?: string,"monthly_price_cents"?: number | null,"position"?: number,"price_cents"?: number | null,"published"?: boolean,"summary"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "modules_level_id_fkey"
      columns: ["level_id"]
isOneToOne: false
      referencedRelation: "levels"
      referencedColumns: ["id"]
    }
                  ]
                },"order_items": {
                  Row: {
                    "id": string,"name": string,"order_id": string,"product_id": string | null,"quantity": number,"unit_price_cents": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"name": string,"order_id": string,"product_id"?: string | null,"quantity": number,"unit_price_cents": number
                  }
                  Update: {
                    "id"?: string,"name"?: string,"order_id"?: string,"product_id"?: string | null,"quantity"?: number,"unit_price_cents"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "created_at": string,"currency": string,"customer_email": string,"id": string,"shipping": Json | null,"status": Database["public"]['Enums']["order_status"],"total_cents": number,"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"currency"?: string,"customer_email": string,"id"?: string,"shipping"?: Json | null,"status"?: Database["public"]['Enums']["order_status"],"total_cents": number,"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"currency"?: string,"customer_email"?: string,"id"?: string,"shipping"?: Json | null,"status"?: Database["public"]['Enums']["order_status"],"total_cents"?: number,"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount_cents": number,"course_id": string | null,"created_at": string,"currency": string,"customer_email": string,"description": string,"id": string,"level_id": string | null,"module_id": string | null,"order_id": string | null,"paid_at": string | null,"status": Database["public"]['Enums']["payment_status"],"stripe_checkout_session_id": string | null,"stripe_invoice_id": string | null,"stripe_payment_intent_id": string | null,"subscription_id": string | null,"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"course_id"?: string | null,"created_at"?: string,"currency"?: string,"customer_email": string,"description": string,"id"?: string,"level_id"?: string | null,"module_id"?: string | null,"order_id"?: string | null,"paid_at"?: string | null,"status"?: Database["public"]['Enums']["payment_status"],"stripe_checkout_session_id"?: string | null,"stripe_invoice_id"?: string | null,"stripe_payment_intent_id"?: string | null,"subscription_id"?: string | null,"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "amount_cents"?: number,"course_id"?: string | null,"created_at"?: string,"currency"?: string,"customer_email"?: string,"description"?: string,"id"?: string,"level_id"?: string | null,"module_id"?: string | null,"order_id"?: string | null,"paid_at"?: string | null,"status"?: Database["public"]['Enums']["payment_status"],"stripe_checkout_session_id"?: string | null,"stripe_invoice_id"?: string | null,"stripe_payment_intent_id"?: string | null,"subscription_id"?: string | null,"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_level_id_fkey"
      columns: ["level_id"]
isOneToOne: false
      referencedRelation: "levels"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_module_id_fkey"
      columns: ["module_id"]
isOneToOne: false
      referencedRelation: "modules"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_subscription_id_fkey"
      columns: ["subscription_id"]
isOneToOne: false
      referencedRelation: "subscriptions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"practice_submissions": {
                  Row: {
                    "created_at": string,"feedback": string,"id": string,"note": string,"practice_id": string,"reviewed_at": string | null,"reviewed_by": string | null,"score": number | null,"status": Database["public"]['Enums']["submission_status"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"feedback"?: string,"id"?: string,"note"?: string,"practice_id": string,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"score"?: number | null,"status"?: Database["public"]['Enums']["submission_status"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"feedback"?: string,"id"?: string,"note"?: string,"practice_id"?: string,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"score"?: number | null,"status"?: Database["public"]['Enums']["submission_status"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "practice_submissions_practice_id_fkey"
      columns: ["practice_id"]
isOneToOne: false
      referencedRelation: "practices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "practice_submissions_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "practice_submissions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"practices": {
                  Row: {
                    "created_at": string,"id": string,"instructions": string,"level_id": string,"position": number,"published": boolean,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"instructions"?: string,"level_id": string,"position"?: number,"published"?: boolean,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"instructions"?: string,"level_id"?: string,"position"?: number,"published"?: boolean,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "practices_level_id_fkey"
      columns: ["level_id"]
isOneToOne: false
      referencedRelation: "levels"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "created_at": string,"currency": string,"description": string,"id": string,"image_path": string | null,"name": string,"position": number,"price_cents": number | null,"published": boolean,"slug": string,"stock": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"currency"?: string,"description"?: string,"id"?: string,"image_path"?: string | null,"name": string,"position"?: number,"price_cents"?: number | null,"published"?: boolean,"slug": string,"stock"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"currency"?: string,"description"?: string,"id"?: string,"image_path"?: string | null,"name"?: string,"position"?: number,"price_cents"?: number | null,"published"?: boolean,"slug"?: string,"stock"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"email": string,"full_name": string,"id": string,"phone": string | null,"role": Database["public"]['Enums']["user_role"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"full_name"?: string,"id": string,"phone"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"phone"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"stripe_events": {
                  Row: {
                    "id": string,"received_at": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"received_at"?: string,"type": string
                  }
                  Update: {
                    "id"?: string,"received_at"?: string,"type"?: string
                  }
                  Relationships: [
                    
                  ]
                },"submission_files": {
                  Row: {
                    "created_at": string,"id": string,"storage_path": string,"submission_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"storage_path": string,"submission_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"storage_path"?: string,"submission_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "submission_files_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "practice_submissions"
      referencedColumns: ["id"]
    }
                  ]
                },"subscriptions": {
                  Row: {
                    "amount_cents": number,"cancel_at": string | null,"course_id": string | null,"created_at": string,"currency": string,"current_period_end": string | null,"customer_email": string,"description": string,"id": string,"level_id": string | null,"module_id": string | null,"status": Database["public"]['Enums']["subscription_status"],"stripe_checkout_session_id": string | null,"stripe_customer_id": string | null,"stripe_subscription_id": string | null,"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"cancel_at"?: string | null,"course_id"?: string | null,"created_at"?: string,"currency"?: string,"current_period_end"?: string | null,"customer_email": string,"description": string,"id"?: string,"level_id"?: string | null,"module_id"?: string | null,"status"?: Database["public"]['Enums']["subscription_status"],"stripe_checkout_session_id"?: string | null,"stripe_customer_id"?: string | null,"stripe_subscription_id"?: string | null,"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "amount_cents"?: number,"cancel_at"?: string | null,"course_id"?: string | null,"created_at"?: string,"currency"?: string,"current_period_end"?: string | null,"customer_email"?: string,"description"?: string,"id"?: string,"level_id"?: string | null,"module_id"?: string | null,"status"?: Database["public"]['Enums']["subscription_status"],"stripe_checkout_session_id"?: string | null,"stripe_customer_id"?: string | null,"stripe_subscription_id"?: string | null,"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscriptions_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subscriptions_level_id_fkey"
      columns: ["level_id"]
isOneToOne: false
      referencedRelation: "levels"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subscriptions_module_id_fkey"
      columns: ["module_id"]
isOneToOne: false
      referencedRelation: "modules"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subscriptions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"support_messages": {
                  Row: {
                    "author_id": string | null,"body": string,"created_at": string,"from_support": boolean,"id": string,"internal": boolean,"ticket_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body": string,"created_at"?: string,"from_support"?: boolean,"id"?: string,"internal"?: boolean,"ticket_id": string
                  }
                  Update: {
                    "author_id"?: string | null,"body"?: string,"created_at"?: string,"from_support"?: boolean,"id"?: string,"internal"?: boolean,"ticket_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "support_messages_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "support_messages_ticket_id_fkey"
      columns: ["ticket_id"]
isOneToOne: false
      referencedRelation: "support_tickets"
      referencedColumns: ["id"]
    }
                  ]
                },"support_tickets": {
                  Row: {
                    "category": Database["public"]['Enums']["ticket_category"],"contact_email": string,"contact_name": string,"created_at": string,"description": string,"id": string,"number": number,"priority": Database["public"]['Enums']["ticket_priority"],"reporter_id": string | null,"search": string | null,"status": Database["public"]['Enums']["ticket_status"],"subject": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: Database["public"]['Enums']["ticket_category"],"contact_email"?: string,"contact_name"?: string,"created_at"?: string,"description": string,"id"?: string,"number"?: never,"priority"?: Database["public"]['Enums']["ticket_priority"],"reporter_id"?: string | null,"search"?: never,"status"?: Database["public"]['Enums']["ticket_status"],"subject": string,"updated_at"?: string
                  }
                  Update: {
                    "category"?: Database["public"]['Enums']["ticket_category"],"contact_email"?: string,"contact_name"?: string,"created_at"?: string,"description"?: string,"id"?: string,"number"?: never,"priority"?: Database["public"]['Enums']["ticket_priority"],"reporter_id"?: string | null,"search"?: never,"status"?: Database["public"]['Enums']["ticket_status"],"subject"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "support_tickets_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accessible_modules":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"can_access_lesson":
{ Args: { "p_lesson": string }; Returns: boolean
                           },
"can_access_module":
{ Args: { "p_module": string }; Returns: boolean
                           },
"certificate_candidates":
{ Args: { "p_user"?: string }; Returns: {
              "course_id": string,"email": string,"level_id": string,"student_name": string,"title": string,"user_id": string
            }[]
                           },
"content_impact":
{ Args: { "p_id": string,"p_kind": Database["public"]['Enums']["content_kind"] }; Returns: {
              "lessons": number,"outer_students": number,"students": number,"submissions": number
            }[]
                           },
"create_contact_request":
{ Args: { "p_course"?: string,"p_email": string,"p_message": string,"p_name": string,"p_origin"?: string,"p_phone"?: string }; Returns: boolean
                           },
"create_content":
{ Args: { "p_kind": Database["public"]['Enums']["content_kind"],"p_parent"?: string,"p_title": string }; Returns: string
                           },
"create_order":
{ Args: { "p_items": Json,"p_user": string }; Returns: {
              "order_id": string,"payment_id": string
            }[]
                           },
"delete_content":
{ Args: { "p_id": string,"p_kind": Database["public"]['Enums']["content_kind"] }; Returns: Json
                           },
"fail_payment":
{ Args: { "p_payment": string }; Returns: undefined
                           },
"fail_subscription":
{ Args: { "p_subscription": string }; Returns: undefined
                           },
"level_status":
{ Args: { "p_level": string,"p_user"?: string }; Returns: {
              "approved": boolean,"completed": boolean
            }[]
                           },
"move_content":
{ Args: { "p_id": string,"p_kind": Database["public"]['Enums']["content_kind"],"p_step": number }; Returns: undefined
                           },
"record_app_error":
{ Args: { "p_digest"?: string,"p_fingerprint": string,"p_kind": string,"p_message": string,"p_route": string }; Returns: undefined
                           },
"refund_payment":
{ Args: { "p_intent": string }; Returns: undefined
                           },
"register_support_attempt":
{ Args: { "p_ok": boolean,"p_session": string,"p_user": string }; Returns: string
                           },
"search_certificates":
{ Args: { "p_query": string }; Returns: {
              "code": string,
"course_id": string | null,
"id": string,
"issued_at": string,
"issued_by": string | null,
"level_id": string | null,
"revoked_at": string | null,
"storage_path": string | null,
"student_name": string,
"title": string,
"user_id": string | null
            }[]
                          SetofOptions: {
        from: "*"
        to: "certificates"
        isOneToOne: false
        isSetofReturn: true
      } },
"search_content":
{ Args: { "p_query": string }; Returns: {
              "context": string,"id": string,"kind": Database["public"]['Enums']["content_kind"],"published": boolean,"title": string
            }[]
                           },
"search_orders":
{ Args: { "p_query": string }; Returns: {
              "created_at": string,
"currency": string,
"customer_email": string,
"id": string,
"shipping": Json | null,
"status": Database["public"]['Enums']["order_status"],
"total_cents": number,
"updated_at": string,
"user_id": string | null
            }[]
                          SetofOptions: {
        from: "*"
        to: "orders"
        isOneToOne: false
        isSetofReturn: true
      } },
"search_products":
{ Args: { "p_query": string }; Returns: {
              "created_at": string,
"currency": string,
"description": string,
"id": string,
"image_path": string | null,
"name": string,
"position": number,
"price_cents": number | null,
"published": boolean,
"slug": string,
"stock": number,
"updated_at": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "products"
        isOneToOne: false
        isSetofReturn: true
      } },
"search_profiles":
{ Args: { "p_query": string }; Returns: {
              "created_at": string,"email": string,"full_name": string,"has_access": boolean,"id": string,"phone": string,"role": Database["public"]['Enums']["user_role"]
            }[]
                           },
"search_submissions":
{ Args: { "p_query": string }; Returns: {
              "created_at": string,
"feedback": string,
"id": string,
"note": string,
"practice_id": string,
"reviewed_at": string | null,
"reviewed_by": string | null,
"score": number | null,
"status": Database["public"]['Enums']["submission_status"],
"user_id": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "practice_submissions"
        isOneToOne: false
        isSetofReturn: true
      } },
"set_user_role":
{ Args: { "p_role": Database["public"]['Enums']["user_role"],"p_user": string }; Returns: undefined
                           },
"settle_invoice":
{ Args: { "p_amount": number,"p_intent": string,"p_invoice": string,"p_period_end": string,"p_subscription": string }; Returns: undefined
                           },
"settle_payment":
{ Args: { "p_amount": number,"p_intent": string,"p_payment": string,"p_shipping"?: Json }; Returns: undefined
                           },
"submit_practice":
{ Args: { "p_note": string,"p_paths": (string)[],"p_practice": string }; Returns: string
                           },
"support_unlocked":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"sync_subscription":
{ Args: { "p_cancel_at": string,"p_customer": string,"p_period_end": string,"p_status": Database["public"]['Enums']["subscription_status"],"p_stripe_subscription": string,"p_subscription": string }; Returns: undefined
                           }
          }
          Enums: {
            "content_kind": "course"|"level"|"module"|"lesson"|"video"|"guide"|"practice"|"product","order_status": "pending"|"paid"|"fulfilled"|"cancelled"|"refunded","payment_status": "pending"|"paid"|"failed"|"refunded","submission_status": "submitted"|"approved"|"rejected","subscription_status": "pending"|"active"|"past_due"|"cancelled","ticket_category": "account"|"classes"|"practices"|"payments"|"shop"|"other","ticket_priority": "low"|"normal"|"high","ticket_status": "open"|"in_progress"|"resolved","user_role": "client"|"admin"|"support","video_source": "storage"|"external"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "content_kind": ["course", "level", "module", "lesson", "video", "guide", "practice", "product"],"order_status": ["pending", "paid", "fulfilled", "cancelled", "refunded"],"payment_status": ["pending", "paid", "failed", "refunded"],"submission_status": ["submitted", "approved", "rejected"],"subscription_status": ["pending", "active", "past_due", "cancelled"],"ticket_category": ["account", "classes", "practices", "payments", "shop", "other"],"ticket_priority": ["low", "normal", "high"],"ticket_status": ["open", "in_progress", "resolved"],"user_role": ["client", "admin", "support"],"video_source": ["storage", "external"]
          }
        }
} as const

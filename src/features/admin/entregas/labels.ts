import type { Database } from "@/lib/supabase/database.types";

export const STATUS: Record<Database["public"]["Enums"]["submission_status"], { label: string; tone: "oro" | "negro" | "lacre" }> = {
  submitted: { label: "Por valorar", tone: "negro" },
  approved: { label: "Aprobada", tone: "oro" },
  rejected: { label: "No aprobada", tone: "lacre" },
};

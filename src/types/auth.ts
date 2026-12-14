export type UserRole = "administrator" | "pastor" | "secretary";

export interface UserProfile {
  id: string;
  church_id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  avatar_url?: string | null;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  administrator: "Administrator",
  pastor: "Pastor",
  secretary: "Secretary",
};
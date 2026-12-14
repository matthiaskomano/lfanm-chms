export type BranchStatus = "active" | "inactive";

export interface ChurchBranch {
  id: string;
  name: string;
  branch_name: string | null;
  branch_code: string;
  location: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  country: string | null;
  logo_url: string | null;
  status: BranchStatus;
  is_headquarters: boolean;
  pastor_name: string | null;
  secretary_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface BranchStaffProfile {
  id: string;
  full_name: string | null;
  email: string | null;
  role: "administrator" | "pastor" | "secretary";
  church_id: string | null;
}

export interface BranchWithStats extends ChurchBranch {
  member_count: number;
  staff: BranchStaffProfile[];
}
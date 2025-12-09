export enum AssetStatus {
  Good = 'جيد',
  Maintenance = 'تحت الصيانة',
  Broken = 'معطل',
  Lost = 'مفقود',
  Archived = 'مؤرشف'
}

export interface Asset {
  id: string; // Unique ID (UUID or generated)
  assetCode: string; // User entered ID (e.g., Tag Number)
  name: string;
  department: string;
  location: string;
  status: AssetStatus;
  purchaseDate: string;
  serialNumber: string;
  notes: string;
  image?: string; // Base64
  lastChecked?: string; // ISO Date
  checkedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  username: string;
  name: string;
}

export interface DashboardStats {
  total: number;
  checked: number;
  maintenance: number;
  broken: number;
  totalValue?: number; // Optional
}

export type SortOption = 'date_desc' | 'date_asc' | 'name_asc' | 'status';

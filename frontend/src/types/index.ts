export interface User {
  id: number;
  firstName: string;
  lastName: string;
  role: 'admin' | 'member';
  requiresPasswordReset?: boolean;
}

export interface LoginResponse {
  access_token?: string;
  user?: User;
  requiresPasswordSetup?: boolean;
  userId?: number;
}

export interface LoginCredentials {
  firstName: string;
  lastName: string;
  password?: string;
}

export interface SetPasswordData {
  password: string;
}

export interface Project {
  id: number;
  name: string;
  paheko_id?: number;
  year: number;
  status: 'active' | 'archived';
  forecastStartDate?: string; // Date de début pour les budgets prévisionnels
}

export interface BudgetSnapshot {
  id: number;
  projectId: number;
  name: string;
  createdBy: User;
  createdById: number;
  createdAt: string;
  snapshotData: string; // JSON des budgets prévisionnels
  isDefault: boolean;
}

export interface Category {
  id: number;
  code: string;
  label: string;
  type: 'expense' | 'revenue';
}

export interface Transaction {
  id: number;
  date: string;
  balance: number;
  income: number;
  expense: number;
  category: string;
  project?: Project;
  projectId?: number;
  label?: string;
  pole?: string;
  reference?: string;
  comment?: string;
  kind: 'planned' | 'forecast';
  completed: boolean;
  createdBy?: User;
  createdById?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateTransactionDto {
  date: string;
  balance?: number;
  income?: number;
  expense?: number;
  category: string;
  projectId?: number;
  label?: string;
  pole?: string;
  reference?: string;
  comment?: string;
  completed?: boolean;
}

export interface UpdateTransactionDto {
  date?: string;
  balance?: number;
  income?: number;
  expense?: number;
  category?: string;
  projectId?: number;
  label?: string;
  reference?: string;
  comment?: string;
  completed?: boolean;
}

// ── Roles ──
export const ROLES = ['ADMIN', 'AGENT', 'CUSTOMER'] as const;
export type Role = (typeof ROLES)[number];

// ── Enums ──
export type CustomerStatus = 'PENDING' | 'ACTIVE' | 'INACTIVE';
export type ServiceRequestStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED';
export type DocumentStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type InvoiceStatus = 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE';
export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

// ── DTOs ──
export interface UserDTO {
  id: string;
  email: string;
  name: string;
  role: Role;
  avatarUrl: string | null;
  createdAt: string;
}

export interface CustomerDTO {
  id: string;
  userId: string | null;
  email: string;
  name: string;
  phone: string | null;
  status: CustomerStatus;
  createdAt: string;
}

export interface CustomerSummary extends CustomerDTO {
  totalBilled: number;
  totalPaid: number;
  totalDues: number;
}

export interface ServiceDTO {
  id: string;
  name: string;
  description: string | null;
  price: number;
}

export interface ServiceRequestDTO {
  id: string;
  customerId: string;
  serviceId: string;
  status: ServiceRequestStatus;
  notes: string | null;
  customer?: CustomerDTO;
  service?: ServiceDTO;
  documents?: DocumentDTO[];
  createdAt: string;
}

export interface DocumentDTO {
  id: string;
  customerId: string;
  serviceRequestId: string | null;
  name: string;
  docType: string;
  url: string;
  status: DocumentStatus;
  reviewedById: string | null;
  createdAt: string;
}

export interface InvoiceDTO {
  id: string;
  customerId: string;
  amount: number;
  status: InvoiceStatus;
  dueDate: string;
  paidAt: string | null;
  items: InvoiceItemDTO[];
  customer?: CustomerDTO;
  createdAt: string;
}

export interface InvoiceItemDTO {
  id: string;
  invoiceId: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface PaymentDTO {
  id: string;
  invoiceId: string;
  customerId: string;
  amount: number;
  method: string;
  transactionId: string | null;
  createdAt: string;
}

export interface TaskDTO {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  assignedToId: string;
  assignedById: string;
  assignedTo?: UserDTO;
  assignedBy?: UserDTO;
  createdAt: string;
}

export interface NotificationDTO {
  id: string;
  userId: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface AuditLogDTO {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  performedById: string;
  details: Record<string, unknown>;
  createdAt: string;
}

// ── API response wrapper ──
export interface ApiResponse<T> {
  data: T;
  error: null;
}

export interface ApiError {
  data: null;
  error: { code: string; message: string };
}

export type ApiResult<T> = ApiResponse<T> | ApiError;

// ── Auth ──
export interface LoginRequest {
  email: string;
  password: string;
}

export interface OtpSendRequest {
  email: string;
}

export interface OtpVerifyRequest {
  email: string;
  token: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  user: UserDTO;
}

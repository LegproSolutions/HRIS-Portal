export interface SalaryComponent {
  id: string;
  name: string;
  type: 'earning' | 'deduction';
  calculationType: 'fixed' | 'percentage';
  value: number;
  isActive: boolean;
  description?: string;
}

export interface PayrollRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  avatar?: string;
  department: string;
  month: string;
  year: number;
  basicSalary: number;
  allowances: number;
  deductions: number;
  netSalary: number;
  status: 'draft' | 'processed' | 'paid';
  processedOn?: string;
  paidOn?: string;
}

export interface PayslipComponent {
  name: string;
  type: 'earning' | 'deduction';
  amount: number;
}

export interface Payslip {
  id: string;
  employeeId: string;
  month: string;
  year: number;
  components: PayslipComponent[];
  grossSalary: number;
  totalDeductions: number;
  netSalary: number;
  paidOn: string;
}

export interface PerformanceGoal {
  id: string;
  employeeId: string;
  employeeName: string;
  title: string;
  description: string;
  category: string;
  targetDate: string;
  progress: number;
  status: 'not-started' | 'in-progress' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high';
  createdAt: string;
}

export interface PerformanceReview {
  id: string;
  employeeId: string;
  employeeName: string;
  reviewerId: string;
  reviewerName: string;
  reviewPeriod: string;
  overallRating: number;
  categories: ReviewCategory[];
  strengths: string[];
  improvements: string[];
  status: 'draft' | 'submitted' | 'acknowledged';
  submittedOn?: string;
}

export interface ReviewCategory {
  name: string;
  rating: number;
  comments?: string;
}

export interface Ticket {
  id: string;
  ticketNumber: string;
  employeeId: string;
  employeeName: string;
  avatar?: string;
  category: string;
  subcategory?: string;
  subject: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'in-progress' | 'pending' | 'resolved' | 'closed';
  assignedTo?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  comments?: TicketComment[];
}

export interface TicketComment {
  id: string;
  authorId: string;
  authorName: string;
  content: string;
  createdAt: string;
  isInternal: boolean;
}

export interface Asset {
  id: string;
  assetTag: string;
  name: string;
  category: string;
  brand: string;
  model: string;
  serialNumber: string;
  status: 'available' | 'assigned' | 'maintenance' | 'retired';
  condition: 'excellent' | 'good' | 'fair' | 'poor';
  purchaseDate: string;
  purchasePrice: number;
  assignedToId?: string;
  assignedToName?: string;
  assignedOn?: string;
  location: string;
  notes?: string;
}

export interface AssetAssignment {
  id: string;
  assetId: string;
  assetName: string;
  employeeId: string;
  employeeName: string;
  assignedOn: string;
  returnedOn?: string;
  status: 'active' | 'returned';
  condition: string;
  notes?: string;
}

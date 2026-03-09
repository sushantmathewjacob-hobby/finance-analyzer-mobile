export interface RawTransaction {
  id: string; // Unique ID for tracking updates
  date: string;
  description: string;
  amount: number;
  category?: string;
  sourceFile?: string;
}

export interface CategorizedTransaction extends RawTransaction {
  category: string;
  monthKey: string;
}

export interface CategorySummary {
  category: string;
  totalSpend: number;
  transactionCount: number;
  color: string;
}

export interface MonthData {
  monthKey: string;
  displayLabel: string;
  categories: CategorySummary[];
  transactions: CategorizedTransaction[];
  totalSpend: number;
}

export interface FinanceContextValue {
  months: MonthData[];
  selectedMonthKey: string | null;
  setSelectedMonthKey: (key: string) => void;
  loadFiles: (files: File[], accountType: 'card' | 'bank') => Promise<void>;
  clearData: () => void;
  updateCategory: (transactionId: string, newCategory: string, learn: boolean) => void;
  isLoading: boolean;
  error: string | null;
}

export interface ColumnMapping {
  dateColumn: string;
  descriptionColumn: string;
  amountColumn: string;
  debitColumn?: string;
  creditColumn?: string;
  categoryColumn?: string;
}

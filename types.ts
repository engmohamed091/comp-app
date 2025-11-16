
export interface ComparisonChange {
  section: string;
  changeType: 'Added' | 'Removed' | 'Modified' | 'Unchanged';
  oldContent: string[];
  newContent: string[];
}

export interface Recommendation {
  section: string;
  direct: string;
  neutral: string;
}

export interface DashboardChecklistItem {
  item: string;
  status: 'Changed' | 'Unchanged' | 'Not Found';
  details: string;
}

export interface ComparisonResult {
  summary: {
    changePercentage: number;
    addedCount: number;
    removedCount: number;
    modifiedCount: number;
    language: 'English' | 'Arabic' | string;
  };
  details: ComparisonChange[];
  recommendations: Recommendation[];
  dashboardChecklist?: DashboardChecklistItem[];
}
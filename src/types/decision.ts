export type FrameworkTab = 'pros-cons' | 'comparison' | 'swot';

export type ImpactLevel = 'High' | 'Medium' | 'Low';

export interface ProConPoint {
  id: string;
  text: string;
  impact: ImpactLevel;
  rationale: string;
  muted?: boolean;
  isUserAdded?: boolean;
}

export interface SwotQuadrants {
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  threats: string[];
}

export interface DecisionOption {
  id: string;
  name: string;
  tagline: string;
  pros: ProConPoint[];
  cons: ProConPoint[];
  swot: SwotQuadrants;
}

export interface ComparisonCell {
  optionId: string;
  score: number;
  summary: string;
}

export interface ComparisonCriterion {
  id: string;
  name: string;
  description: string;
  defaultWeight: number;
  cells: ComparisonCell[];
}

export interface FollowUpEntry {
  id: string;
  question: string;
  answer: string;
  decisiveTakeaway: string;
  createdAt: string;
}

export interface DecisionAnalysis {
  id: string;
  prompt: string;
  userOptions: string[];
  priorities: string;
  title: string;
  summary: string;
  tiebreakerQuestion: string;
  options: DecisionOption[];
  criteria: ComparisonCriterion[];
  weights: Record<string, number>;
  followUps: FollowUpEntry[];
  createdAt: string;
}

export interface AnalyzeRequestPayload {
  prompt: string;
  options?: string[];
  priorities?: string;
}

export interface FollowUpRequestPayload {
  decisionTitle: string;
  decisionPrompt: string;
  options: { id: string; name: string; tagline: string }[];
  question: string;
}

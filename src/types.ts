export type GradeLevel = 'Class 6' | 'Class 7' | 'Class 8';

export type ToolId = 'study_planner' | 'ai_tutor' | 'quiz_tester' | 'leaderboard';

export interface ToolSelectionStep {
  toolId: ToolId;
  toolLabel: string;
  why: string;
  argsSummary: string;
}

export interface AgentLoopTrace {
  goal: string;
  plan: string;
  toolsSelected: ToolSelectionStep[];
  resultSummary: string;
  checkStatus: 'passed' | 'needs_info' | 'blocked' | 'chained';
  checkNote: string;
}

export interface StudyPlanDay {
  dayNumber: number;
  dateLabel: string;
  chaptersFocus: string;
  studyMinutes: number;
  revisionMinutes: number;
  breakMinutes: number;
  activityTip: string;
}

export interface StudyPlanResult {
  status: 'complete' | 'needs_info';
  subject?: string;
  examDate?: string;
  currentDate: string;
  daysRemaining?: number;
  chapters?: string[];
  dailyMinutes?: number;
  missingFields?: string[];
  followUpQuestion?: string;
  planDays?: StudyPlanDay[];
  summaryNote?: string;
}

export interface TutorResult {
  topic: string;
  gradeLevel: GradeLevel;
  title: string;
  storyHook: string;
  simpleExplanation: string;
  realLifeExample: string;
  keyTakeaway: string;
  understoodPrompt: string;
  approachStyle: string;
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface QuizFeedbackItem {
  questionId: number;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
}

export interface QuizGradeResult {
  answers: number[];
  score: number;
  total: 3;
  feedback: QuizFeedbackItem[];
}

export interface QuizResult {
  topic: string;
  gradeLevel: GradeLevel;
  questions: QuizQuestion[];
  graded?: QuizGradeResult;
}

export interface LeaderboardEntry {
  id: string;
  nickname: string;
  topic: string;
  score: number;
  gradeLevel: GradeLevel;
  recordedAt: string;
  isDemo?: boolean;
}

export interface RankedLeaderboardEntry extends LeaderboardEntry {
  rank: number;
}

export interface LeaderboardAction {
  type: 'view' | 'recorded' | 'refused_fake';
  message: string;
  newEntry?: {
    nickname: string;
    topic: string;
    score: number;
    gradeLevel: GradeLevel;
  };
}

export interface AgentRunResponse {
  reply: string;
  primaryTool: ToolId;
  whySelected: string;
  trace: AgentLoopTrace;
  studyPlan?: StudyPlanResult;
  tutorResult?: TutorResult;
  quizResult?: QuizResult;
  leaderboardAction?: LeaderboardAction;
}

export interface ChatMessage {
  id: string;
  sender: 'student' | 'buddy';
  text: string;
  timestamp: string;
  toolUsed?: ToolId;
  whySelected?: string;
  trace?: AgentLoopTrace;
}

export interface PlannerDraft {
  subject: string;
  examDate: string;
  chaptersText: string;
  dailyMinutes: number;
}

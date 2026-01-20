
export enum AppStep {
  Home = 'Home',
  Step1 = 'Step1',
  Step2 = 'Step2',
  Step3 = 'Step3',
  Summary = 'Summary',
  ReviewList = 'ReviewList',
  ReviewDetail = 'ReviewDetail'
}

export type Difficulty = 'ENTRY' | 'INTERMEDIATE' | 'ADVANCED';

export interface Theme {
  id: string;
  name: string;
  icon: string;
}

export interface ScenarioOption {
  text: string;
  type: 'NATURAL' | 'UNDERSTANDABLE' | 'INCORRECT';
  feedback: string;
}

export interface ScenarioQuestion {
  question: string;
  chineseTranslation: string;
  options: ScenarioOption[];
}

export interface Scenario {
  id: string;
  themeId: string;
  title: string;
  icon: string;
  description: string;
  npcRole: string;
}

export interface ChatMessage {
  role: 'user' | 'npc';
  text: string;
}

export interface HistoryRecord {
  id: string; 
  timestamp: number;
  scenario: Scenario;
  history: ChatMessage[];
  analysis: any; 
  score: number;
  coins: number; // Coins earned in this specific record
}

export interface WordDefinition {
  word: string;
  phonetic: string;
  pos: string;
  meaning: string;
  example: string;
}

export interface LearningState {
  sessionId: string;
  currentScenario: Scenario | null;
  difficulty: Difficulty;
  step1Questions: ScenarioQuestion[];
  currentQuestionIndex: number;
  step2Inputs: { questionIndex: number; input: string; feedback: string }[];
  step3History: ChatMessage[];
  sessionCoins: number; // Track coins earned in current active session
}

export type ElementCategory =
  | "alkali-metal"
  | "alkaline-earth-metal"
  | "lanthanoid"
  | "actinoid"
  | "transition-metal"
  | "post-transition-metal"
  | "metalloid"
  | "other-nonmetal"
  | "noble-gas"
  | "unknown";

export type ElementBlock = "s" | "p" | "d" | "f";
export type ElementPhase = "Solid" | "Liquid" | "Gas" | "Unknown";

export interface ElementRecord {
  z: number;
  symbol: string;
  name: string;
  mass: string;
  category: ElementCategory;
  col: number;
  row: number;
  period: number;
  group: number | null;
  block: ElementBlock;
  phase: ElementPhase;
  meltK: number | null;
  boilK: number | null;
  density: string;
  en: number | null;
  ie: number | null;
  radius: number | null;
  ox: string;
  discoveredBy: string;
  year: string;
  whereDiscovered: string;
  foundIn: string;
  etymology: string;
  appearance: string;
  uses: string;
  fact: string;
  exception?: Record<string, number> | null;
  exceptionNote?: string | null;
  updatedAt?: string | null;
  updatedBy?: string | null;
}

export interface MnemonicPart {
  z: number;
  symbol: string;
  cue: string;
  englishCue?: string;
}

export interface MnemonicRecord {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  groupTag: "s-block" | "p-block" | "d-block" | "f-block" | "exceptions";
  color: string;
  hinglishPhrase: string;
  englishPhrase: string;
  tip: string;
  parts: MnemonicPart[];
  sortOrder: number;
  isSystem?: boolean;
  updatedAt?: string | null;
}

export interface SubshellFill {
  label: string;
  n: number;
  lChar: "s" | "p" | "d" | "f";
  l: number;
  cap: number;
  count: number;
}

export interface ElectronQuantumState {
  electronIndex: number;
  subshell: string;
  n: number;
  l: number;
  lChar: "s" | "p" | "d" | "f";
  orbitalIndex: number;
  ml: number;
  ms: 0.5 | -0.5;
}

export interface SseUserSummary {
  sub: string;
  name: string;
  username: string | null;
  email: string;
  image: string | null;
  discordId: string | null;
  sseRole: string;
  sseRoles: string[];
  ssePermissions: string[];
  isAdmin: boolean;
}

export interface UserProgressSummary {
  learnedZs: number[];
  bookmarkedZs: number[];
  masteredMnemonics: string[];
  weakZs: number[];
  totalXp: number;
  quizzesCompleted: number;
  bestAccuracy: number;
}

export interface AuthStateResponse {
  loggedIn: boolean;
  user: SseUserSummary | null;
  isAdmin: boolean;
  sseOAuthConfigured: boolean;
  mongoConfigured: boolean;
  accountsUrl: string;
  progress: UserProgressSummary;
}

export type QuizTopic =
  | "mixed"
  | "symbol_name"
  | "atomic_number"
  | "config"
  | "quantum"
  | "exceptions"
  | "block_group"
  | "discovery";

export type QuizScope =
  | "first30"
  | "sp_block"
  | "df_block"
  | "exceptions"
  | "all118";

export interface QuizQuestion {
  id: string;
  z: number;
  symbol: string;
  elementName: string;
  topic: QuizTopic;
  prompt: string;
  hint: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizAttemptRecord {
  id: string;
  userId: string;
  topic: QuizTopic;
  scope: QuizScope;
  totalQuestions: number;
  correctCount: number;
  accuracy: number;
  xpEarned: number;
  durationSec: number;
  wrongZs: number[];
  createdAt: string;
}

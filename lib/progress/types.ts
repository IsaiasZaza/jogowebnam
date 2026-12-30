export type StageId =
  | "1-1"
  | "1-2"
  | "1-3"
  | "2-1"
  | "2-2"
  | "2-3"
  | "3-1"
  | "3-2"
  | "3-3"
  | "4-1"
  | "4-2"
  | "4-3"
  | "5-1"
  | "5-2"
  | "5-3";

export type StageRecord = {
  cleared: boolean;
  bestScore: number;
  bestTimeMs: number;
  coins: number;
};

export type AudioSettings = {
  music: number;
  sfx: number;
};

export type SaveData = {
  unlockedWorld: number;
  unlockedStage: number;
  stages: Partial<Record<StageId, StageRecord>>;
  totalCoins: number;
  totalScore: number;
  achievements: string[];
  relics: string[];
  settings: AudioSettings;
  gameCompleted: boolean;
  giftOpened: boolean;
};

export type HudState = {
  lives: number;
  coins: number;
  score: number;
  timeMs: number;
  world: number;
  stage: number;
  bossHp?: number;
  bossMaxHp?: number;
};

export type StageResult = {
  stageId: StageId;
  score: number;
  coins: number;
  timeMs: number;
  relicCollected: boolean;
  tookDamage: boolean;
};

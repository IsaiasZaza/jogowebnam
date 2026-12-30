import type { SaveData, StageId, StageRecord, StageResult } from "./types";

const KEY = "the-last-level-save-v1";

export const DEFAULT_SAVE: SaveData = {
  unlockedWorld: 1,
  unlockedStage: 1,
  stages: {},
  totalCoins: 0,
  totalScore: 0,
  achievements: [],
  relics: [],
  settings: { music: 0.55, sfx: 0.8 },
  gameCompleted: false,
  giftOpened: false,
};

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadSave(): SaveData {
  if (!canUseStorage()) return { ...DEFAULT_SAVE, stages: {}, achievements: [], relics: [] };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      ...DEFAULT_SAVE,
      ...parsed,
      stages: parsed.stages ?? {},
      achievements: parsed.achievements ?? [],
      relics: parsed.relics ?? [],
      settings: { ...DEFAULT_SAVE.settings, ...parsed.settings },
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function writeSave(data: SaveData) {
  if (!canUseStorage()) return;
  window.localStorage.setItem(KEY, JSON.stringify(data));
}

export function isStageUnlocked(save: SaveData, world: number, stage: number) {
  if (world < save.unlockedWorld) return true;
  if (world > save.unlockedWorld) return false;
  return stage <= save.unlockedStage;
}

export function nextUnlock(world: number, stage: number) {
  if (stage < 3) return { world, stage: stage + 1 };
  if (world < 5) return { world: world + 1, stage: 1 };
  return { world: 5, stage: 3 };
}

export function applyStageResult(save: SaveData, result: StageResult): { save: SaveData; unlocked: string[] } {
  const next = structuredClone(save);
  const prev = next.stages[result.stageId];
  const record: StageRecord = {
    cleared: true,
    bestScore: Math.max(prev?.bestScore ?? 0, result.score),
    bestTimeMs: prev?.bestTimeMs ? Math.min(prev.bestTimeMs, result.timeMs) : result.timeMs,
    coins: Math.max(prev?.coins ?? 0, result.coins),
  };
  next.stages[result.stageId] = record;
  next.totalScore += result.score;
  next.totalCoins += result.coins;

  const [worldStr, stageStr] = result.stageId.split("-");
  const world = Number(worldStr);
  const stage = Number(stageStr);
  const unlock = nextUnlock(world, stage);
  if (
    unlock.world > next.unlockedWorld ||
    (unlock.world === next.unlockedWorld && unlock.stage > next.unlockedStage)
  ) {
    next.unlockedWorld = unlock.world;
    next.unlockedStage = unlock.stage;
  }

  if (result.relicCollected) {
    const relicId = `relic-${world}`;
    if (!next.relics.includes(relicId)) next.relics.push(relicId);
  }

  const unlocked: string[] = [];
  const grant = (id: string) => {
    if (!next.achievements.includes(id)) {
      next.achievements.push(id);
      unlocked.push(id);
    }
  };

  if (result.coins > 0 || next.totalCoins > 0) grant("first-coin");
  grant("first-clear");
  if (!result.tookDamage) grant("untouched");
  if (result.relicCollected) grant("secret-finder");
  if (stage === 3 && world === 1) grant("valley-clear");
  if (stage === 3 && world === 2) grant("cave-clear");
  if (stage === 3 && world === 3) grant("sky-clear");
  if (stage === 3 && world === 4) grant("castle-clear");
  if (result.stageId === "5-3") {
    grant("boss-down");
    grant("game-complete");
    next.gameCompleted = true;
  }
  if (next.relics.length >= 5) grant("relic-master");
  if (next.totalCoins >= 80) grant("coin-hoard");

  writeSave(next);
  return { save: next, unlocked };
}

export function stageKey(world: number, stage: number): StageId {
  return `${world}-${stage}` as StageId;
}

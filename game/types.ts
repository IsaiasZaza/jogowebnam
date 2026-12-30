import type { StageId } from "@/lib/progress/types";

export type RectDef = { x: number; y: number; w: number; h: number };

export type PlatformDef = RectDef & {
  kind?: "ground" | "stone" | "crystal" | "cloud" | "castle";
};

export type MoverDef = {
  x: number;
  y: number;
  w: number;
  h: number;
  axis: "x" | "y";
  distance: number;
  duration: number;
};

export type FadeDef = RectDef & { delay: number; respawn: number };

export type EnemyKind = "slime" | "beetle" | "wisp" | "knight" | "bat";

export type EnemyDef = {
  x: number;
  y: number;
  kind: EnemyKind;
  range?: number;
};

export type SpikeDef = { x: number; y: number; w: number };

export type WindDef = RectDef & { force: number };

export type LeverDef = { id: string; x: number; y: number };

export type DoorDef = RectDef & { id: string; leverId: string };

export type LevelDef = {
  id: StageId;
  world: number;
  stage: number;
  name: string;
  hint?: string;
  width: number;
  height: number;
  spawn: { x: number; y: number };
  exit: { x: number; y: number };
  platforms: PlatformDef[];
  movers?: MoverDef[];
  fades?: FadeDef[];
  coins: { x: number; y: number }[];
  enemies: EnemyDef[];
  spikes?: SpikeDef[];
  checkpoints?: { x: number; y: number }[];
  relic?: { x: number; y: number };
  winds?: WindDef[];
  levers?: LeverDef[];
  doors?: DoorDef[];
  boss?: boolean;
};

export type VirtualInput = {
  left: boolean;
  right: boolean;
  jump: boolean;
  jumpPressed: boolean;
};

export type GameBridge = {
  emitHud: (hud: import("@/lib/progress/types").HudState) => void;
  emitPause: () => void;
  emitGameOver: () => void;
  emitStageClear: (result: import("@/lib/progress/types").StageResult) => void;
  emitEnding: () => void;
  getInput: () => VirtualInput;
  consumeJumpPress: () => void;
};

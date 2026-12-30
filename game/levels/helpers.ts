import type { PlatformDef } from "../types";

export function ground(x: number, w: number, y = 476, kind: PlatformDef["kind"] = "ground"): PlatformDef {
  return { x, y, w, h: 64, kind };
}

export function plat(x: number, y: number, w: number, kind: PlatformDef["kind"] = "ground"): PlatformDef {
  return { x, y, w, h: 24, kind };
}

export function coinsLine(x: number, y: number, count: number, gap = 36) {
  return Array.from({ length: count }, (_, i) => ({ x: x + i * gap, y: y + 16 }));
}

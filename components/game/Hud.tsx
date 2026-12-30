"use client";

import type { HudState } from "@/lib/progress/types";

function formatTime(ms: number) {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function Hud({ hud, onPause }: { hud: HudState; onPause: () => void }) {
  return (
    <div className="hud">
      <div className="hud-cluster">
        <span>Vidas {hud.lives}</span>
        <span>Moedas {hud.coins}</span>
        <span>Pontos {hud.score}</span>
        <span>{formatTime(hud.timeMs)}</span>
      </div>
      {hud.bossMaxHp ? (
        <div className="boss-bar" aria-label="Vida do Guardião">
          <span style={{ width: `${((hud.bossHp ?? 0) / hud.bossMaxHp) * 100}%` }} />
        </div>
      ) : null}
      <button type="button" className="hud-pause" onClick={onPause}>
        Pausa
      </button>
    </div>
  );
}

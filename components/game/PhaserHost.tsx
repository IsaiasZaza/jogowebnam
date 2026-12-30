"use client";

import { useEffect, useRef } from "react";
import type { StageId } from "@/lib/progress/types";
import type { GameBridge } from "@/game/types";

type Props = {
  levelId: StageId;
  runId: number;
  bridge: GameBridge;
  paused: boolean;
};

export function PhaserHost({ levelId, runId, bridge, paused }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<{ destroy: (removeCanvas: boolean) => void; scene: { pause: (key: string) => void; resume: (key: string) => void } } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const parent = hostRef.current;
    if (!parent) return;

    import("@/game/createGame").then(({ createGame }) => {
      if (cancelled || !hostRef.current) return;
      gameRef.current = createGame(hostRef.current, levelId, bridge);
    });

    return () => {
      cancelled = true;
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, [levelId, runId, bridge]);

  useEffect(() => {
    const game = gameRef.current;
    if (!game) return;
    if (paused) game.scene.pause("play");
    else game.scene.resume("play");
  }, [paused]);

  return <div ref={hostRef} className="game-canvas-host" />;
}

import Phaser from "./phaser";
import type { StageId } from "@/lib/progress/types";
import { GAME_HEIGHT, GAME_WIDTH } from "./constants";
import { BootScene } from "./scenes/BootScene";
import { PlayScene } from "./scenes/PlayScene";
import type { GameBridge } from "./types";

export function createGame(parent: HTMLElement, levelId: StageId, bridge: GameBridge) {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: "#0b1020",
    physics: {
      default: "arcade",
      arcade: { gravity: { x: 0, y: 1400 }, debug: false },
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [BootScene, PlayScene],
    audio: { noAudio: true },
  });
  game.registry.set("levelId", levelId);
  game.registry.set("bridge", bridge);
  return game;
}

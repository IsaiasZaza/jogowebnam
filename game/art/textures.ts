import Phaser from "../phaser";
import {
  drawBossFrame,
  drawEnemyFrame,
  drawNenemFrame,
  drawPlatformTile,
  drawSimple,
} from "./draw";

function addCanvas(scene: Phaser.Scene, key: string, canvas: HTMLCanvasElement) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addCanvas(key, canvas);
}

function sheetFromFrames(
  scene: Phaser.Scene,
  key: string,
  frames: HTMLCanvasElement[],
  frameWidth: number,
  frameHeight: number,
) {
  const canvas = document.createElement("canvas");
  canvas.width = frameWidth * frames.length;
  canvas.height = frameHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  frames.forEach((frame, i) => ctx.drawImage(frame, i * frameWidth, 0));
  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addSpriteSheet(key, canvas as unknown as HTMLImageElement, {
    frameWidth,
    frameHeight,
  });
}

export function generateGameTextures(scene: Phaser.Scene) {
  const poses: { pose: string; count: number }[] = [
    { pose: "idle", count: 4 },
    { pose: "run", count: 6 },
    { pose: "jump", count: 1 },
    { pose: "fall", count: 1 },
    { pose: "hurt", count: 1 },
    { pose: "death", count: 1 },
    { pose: "victory", count: 2 },
  ];
  const nenemFrames: HTMLCanvasElement[] = [];
  poses.forEach(({ pose, count }) => {
    for (let i = 0; i < count; i += 1) nenemFrames.push(drawNenemFrame(pose, i));
  });
  sheetFromFrames(scene, "nenem", nenemFrames, 48, 64);

  (["slime", "beetle", "wisp", "knight", "bat"] as const).forEach((kind) => {
    const frames = [0, 1, 2, 3].map((f) => drawEnemyFrame(kind, f));
    sheetFromFrames(scene, kind, frames, 40, 36);
  });

  sheetFromFrames(
    scene,
    "boss",
    [0, 1, 2, 3].map((f) => drawBossFrame(f, false)),
    96,
    112,
  );
  sheetFromFrames(
    scene,
    "boss-stun",
    [0, 1].map((f) => drawBossFrame(f, true)),
    96,
    112,
  );

  (["ground", "stone", "crystal", "cloud", "castle"] as const).forEach((kind) => {
    addCanvas(scene, `tile-${kind}`, drawPlatformTile(kind));
  });

  [
    "coin",
    "spike",
    "checkpoint",
    "exit",
    "relic",
    "portal",
    "lever-off",
    "lever-on",
    "door",
    "shot",
    "wave",
    "pixel",
  ].forEach((key) => addCanvas(scene, key, drawSimple(key)));

  if (!scene.anims.exists("nenem-idle")) {
    scene.anims.create({ key: "nenem-idle", frames: scene.anims.generateFrameNumbers("nenem", { start: 0, end: 3 }), frameRate: 6, repeat: -1 });
    scene.anims.create({ key: "nenem-run", frames: scene.anims.generateFrameNumbers("nenem", { start: 4, end: 9 }), frameRate: 12, repeat: -1 });
    scene.anims.create({ key: "nenem-jump", frames: [{ key: "nenem", frame: 10 }], frameRate: 1 });
    scene.anims.create({ key: "nenem-fall", frames: [{ key: "nenem", frame: 11 }], frameRate: 1 });
    scene.anims.create({ key: "nenem-hurt", frames: [{ key: "nenem", frame: 12 }], frameRate: 1 });
    scene.anims.create({ key: "nenem-death", frames: [{ key: "nenem", frame: 13 }], frameRate: 1 });
    scene.anims.create({ key: "nenem-victory", frames: scene.anims.generateFrameNumbers("nenem", { start: 14, end: 15 }), frameRate: 4, repeat: -1 });
    (["slime", "beetle", "wisp", "knight", "bat"] as const).forEach((kind) => {
      scene.anims.create({
        key: `${kind}-move`,
        frames: scene.anims.generateFrameNumbers(kind, { start: 0, end: 3 }),
        frameRate: 8,
        repeat: -1,
      });
    });
    scene.anims.create({ key: "boss-idle", frames: scene.anims.generateFrameNumbers("boss", { start: 0, end: 3 }), frameRate: 6, repeat: -1 });
    scene.anims.create({ key: "boss-stun", frames: scene.anims.generateFrameNumbers("boss-stun", { start: 0, end: 1 }), frameRate: 4, repeat: -1 });
  }
}

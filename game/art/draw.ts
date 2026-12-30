function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível");
  return { c, ctx };
}

function fillRound(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

export function drawNenemFrame(pose: string, frame: number): HTMLCanvasElement {
  const { c, ctx } = canvas(48, 64);
  const bob = pose === "idle" ? Math.sin(frame * 0.9) * 1.2 : 0;
  const run = pose === "run" ? frame % 6 : 0;
  const leg = pose === "run" ? Math.sin((run / 6) * Math.PI * 2) * 5 : 0;
  const arm = pose === "run" ? Math.cos((run / 6) * Math.PI * 2) * 4 : 0;
  const jumpLift = pose === "jump" ? -3 : pose === "fall" ? 2 : 0;
  const hurt = pose === "hurt";
  const dead = pose === "death";
  const win = pose === "victory";

  ctx.save();
  if (dead) {
    ctx.translate(24, 50);
    ctx.rotate(-0.9);
    ctx.translate(-24, -50);
  }

  const y = 6 + bob + jumpLift;

  // scarf
  ctx.fillStyle = "#e0a23a";
  ctx.beginPath();
  ctx.moveTo(16, y + 20);
  ctx.quadraticCurveTo(8, y + 28, 14, y + 36);
  ctx.lineTo(22, y + 24);
  ctx.fill();

  // cloak
  ctx.fillStyle = hurt ? "#c45b5b" : "#1f7a72";
  ctx.beginPath();
  ctx.moveTo(14, y + 22);
  ctx.lineTo(10, y + 50);
  ctx.lineTo(36, y + 50);
  ctx.lineTo(34, y + 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#2aa198";
  ctx.fillRect(16, y + 24, 16, 18);

  // legs
  ctx.fillStyle = "#3a332c";
  ctx.fillRect(17, y + 42, 6, 12 + (pose === "run" ? leg : 0));
  ctx.fillRect(26, y + 42, 6, 12 - (pose === "run" ? leg : 0));
  ctx.fillStyle = "#6b4428";
  ctx.fillRect(16, y + 52 + (pose === "run" ? leg : 0), 8, 5);
  ctx.fillRect(25, y + 52 - (pose === "run" ? leg : 0), 8, 5);

  // arms
  ctx.fillStyle = "#c9845a";
  ctx.fillRect(11, y + 26 + arm, 5, 12);
  ctx.fillRect(33, y + 26 - arm, 5, 12);
  ctx.fillStyle = "#2b2b2b";
  ctx.fillRect(11, y + 36 + arm, 5, 4);
  ctx.fillRect(33, y + 36 - arm, 5, 4);

  // head
  ctx.fillStyle = "#d9a07a";
  ctx.beginPath();
  ctx.ellipse(24, y + 16, 9, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // hair
  ctx.fillStyle = "#2a211c";
  ctx.beginPath();
  ctx.ellipse(24, y + 12, 10, 8, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(14, y + 12, 4, 10);
  ctx.fillRect(30, y + 11, 5, 8);

  // eyes
  ctx.fillStyle = "#1a120e";
  ctx.fillRect(21, y + 16, 2, 3);
  ctx.fillRect(27, y + 16, 2, 3);

  if (win) {
    ctx.fillStyle = "#f0d27a";
    ctx.beginPath();
    ctx.arc(24, y + 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  return c;
}

export function drawEnemyFrame(kind: string, frame: number): HTMLCanvasElement {
  const { c, ctx } = canvas(40, 36);
  const t = frame / 4;

  if (kind === "slime") {
    const squash = 1 + Math.sin(t * Math.PI * 2) * 0.08;
    ctx.fillStyle = "#4caf62";
    ctx.beginPath();
    ctx.ellipse(20, 24, 14 * squash, 10 / squash, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d8ffd0";
    ctx.fillRect(14, 20, 3, 4);
    ctx.fillRect(23, 20, 3, 4);
  } else if (kind === "beetle") {
    ctx.fillStyle = "#5b4dff";
    ctx.beginPath();
    ctx.ellipse(20, 22, 13, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#9ef0ff";
    ctx.fillRect(12, 18, 16, 3);
    ctx.fillStyle = "#1b1430";
    ctx.fillRect(14, 20, 3, 3);
    ctx.fillRect(23, 20, 3, 3);
  } else if (kind === "wisp") {
    ctx.fillStyle = "rgba(255, 214, 120, 0.9)";
    ctx.beginPath();
    ctx.arc(20, 18 + Math.sin(t * 6) * 2, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff6d0";
    ctx.beginPath();
    ctx.arc(20, 18, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "bat") {
    ctx.fillStyle = "#3a2a44";
    ctx.beginPath();
    ctx.moveTo(20, 18);
    ctx.lineTo(4, 12 + Math.sin(t * 8) * 4);
    ctx.lineTo(12, 22);
    ctx.lineTo(20, 18);
    ctx.lineTo(28, 22);
    ctx.lineTo(36, 12 + Math.sin(t * 8) * 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#e07070";
    ctx.fillRect(17, 16, 2, 2);
    ctx.fillRect(22, 16, 2, 2);
  } else {
    ctx.fillStyle = "#4a4458";
    fillRound(ctx, 10, 8, 20, 24, 4, "#4a4458");
    ctx.fillStyle = "#c9c2d6";
    ctx.fillRect(14, 12, 12, 8);
    ctx.fillStyle = "#e07070";
    ctx.fillRect(16, 14, 3, 3);
    ctx.fillRect(22, 14, 3, 3);
    ctx.fillStyle = "#2a2433";
    ctx.fillRect(12, 28, 6, 6);
    ctx.fillRect(22, 28, 6, 6);
  }
  return c;
}

export function drawBossFrame(frame: number, stunned: boolean): HTMLCanvasElement {
  const { c, ctx } = canvas(96, 112);
  const pulse = Math.sin(frame * 0.6) * 2;
  ctx.fillStyle = stunned ? "#8a7aa8" : "#2a2238";
  fillRound(ctx, 18, 28, 60, 70, 10, stunned ? "#8a7aa8" : "#2a2238");
  ctx.fillStyle = "#1a1424";
  ctx.fillRect(28, 18, 40, 28);
  ctx.fillStyle = stunned ? "#f0d27a" : "#ff5d7a";
  ctx.beginPath();
  ctx.arc(48, 58 + pulse, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d9b4ff";
  ctx.fillRect(34, 26, 8, 6);
  ctx.fillRect(54, 26, 8, 6);
  ctx.fillStyle = "#6b5a88";
  ctx.fillRect(8, 48, 14, 10);
  ctx.fillRect(74, 48, 14, 10);
  ctx.fillStyle = "#3a304c";
  ctx.fillRect(30, 96, 12, 12);
  ctx.fillRect(54, 96, 12, 12);
  return c;
}

export function drawPlatformTile(kind: string): HTMLCanvasElement {
  const { c, ctx } = canvas(32, 32);
  if (kind === "crystal") {
    ctx.fillStyle = "#243656";
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = "#7ad7ff";
    ctx.fillRect(0, 0, 32, 6);
    ctx.fillStyle = "#9b7dff";
    ctx.fillRect(6, 12, 4, 10);
  } else if (kind === "cloud") {
    ctx.fillStyle = "#d9e7f5";
    ctx.beginPath();
    ctx.ellipse(16, 18, 15, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f4c56a";
    ctx.fillRect(0, 10, 32, 4);
  } else if (kind === "castle") {
    ctx.fillStyle = "#3a3144";
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = "#6a5a78";
    ctx.fillRect(0, 0, 32, 5);
    ctx.strokeStyle = "#2a2233";
    ctx.strokeRect(1, 8, 14, 10);
    ctx.strokeRect(17, 8, 14, 10);
  } else if (kind === "stone") {
    ctx.fillStyle = "#5a5348";
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = "#8a8172";
    ctx.fillRect(0, 0, 32, 6);
  } else {
    ctx.fillStyle = "#3f6b38";
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = "#7dce6a";
    ctx.fillRect(0, 0, 32, 7);
    ctx.fillStyle = "#2f542c";
    ctx.fillRect(4, 16, 8, 4);
  }
  return c;
}

export function drawSimple(key: string): HTMLCanvasElement {
  if (key === "coin") {
    const { c, ctx } = canvas(20, 20);
    ctx.fillStyle = "#f0c14a";
    ctx.beginPath();
    ctx.arc(10, 10, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff1b0";
    ctx.fillRect(8, 5, 3, 10);
    return c;
  }
  if (key === "spike") {
    const { c, ctx } = canvas(32, 20);
    ctx.fillStyle = "#d9d3c7";
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 8, 20);
      ctx.lineTo(i * 8 + 4, 2);
      ctx.lineTo(i * 8 + 8, 20);
      ctx.fill();
    }
    return c;
  }
  if (key === "checkpoint") {
    const { c, ctx } = canvas(24, 48);
    ctx.fillStyle = "#d8c7a0";
    ctx.fillRect(4, 4, 4, 44);
    ctx.fillStyle = "#7dce6a";
    ctx.beginPath();
    ctx.moveTo(8, 6);
    ctx.lineTo(22, 14);
    ctx.lineTo(8, 22);
    ctx.fill();
    return c;
  }
  if (key === "exit") {
    const { c, ctx } = canvas(40, 56);
    ctx.fillStyle = "#c9a227";
    ctx.fillRect(6, 8, 6, 48);
    ctx.fillStyle = "#f0d27a";
    ctx.beginPath();
    ctx.moveTo(12, 10);
    ctx.lineTo(36, 22);
    ctx.lineTo(12, 34);
    ctx.fill();
    return c;
  }
  if (key === "relic") {
    const { c, ctx } = canvas(24, 24);
    ctx.fillStyle = "#d9b4ff";
    ctx.beginPath();
    ctx.moveTo(12, 2);
    ctx.lineTo(22, 12);
    ctx.lineTo(12, 22);
    ctx.lineTo(2, 12);
    ctx.closePath();
    ctx.fill();
    return c;
  }
  if (key === "portal") {
    const { c, ctx } = canvas(64, 80);
    ctx.strokeStyle = "#d9b4ff";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(32, 40, 22, 32, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(160, 90, 255, 0.45)";
    ctx.beginPath();
    ctx.ellipse(32, 40, 16, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    return c;
  }
  if (key === "lever-off" || key === "lever-on") {
    const { c, ctx } = canvas(24, 32);
    ctx.fillStyle = "#8a8172";
    ctx.fillRect(10, 12, 4, 18);
    ctx.strokeStyle = key === "lever-on" ? "#7dce6a" : "#e07070";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(12, 14);
    ctx.lineTo(key === "lever-on" ? 20 : 4, 4);
    ctx.stroke();
    return c;
  }
  if (key === "door") {
    const { c, ctx } = canvas(32, 64);
    ctx.fillStyle = "#5a4030";
    ctx.fillRect(0, 0, 32, 64);
    ctx.fillStyle = "#c9a227";
    ctx.beginPath();
    ctx.arc(24, 34, 3, 0, Math.PI * 2);
    ctx.fill();
    return c;
  }
  if (key === "shot") {
    const { c, ctx } = canvas(14, 14);
    ctx.fillStyle = "#ff5d7a";
    ctx.beginPath();
    ctx.arc(7, 7, 6, 0, Math.PI * 2);
    ctx.fill();
    return c;
  }
  if (key === "wave") {
    const { c, ctx } = canvas(48, 16);
    ctx.fillStyle = "rgba(217, 180, 255, 0.85)";
    ctx.fillRect(0, 6, 48, 6);
    return c;
  }
  const { c, ctx } = canvas(8, 8);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 8, 8);
  return c;
}

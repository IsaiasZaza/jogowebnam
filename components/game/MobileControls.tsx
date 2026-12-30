"use client";

import { virtualInput } from "@/game/bridge";

export function MobileControls() {
  const hold = (key: "left" | "right" | "jump", value: boolean) => {
    virtualInput[key] = value;
    if (key === "jump" && value) virtualInput.jumpPressed = true;
  };

  return (
    <div className="mobile-controls" aria-hidden={false}>
      <div className="mobile-pad">
        <button
          type="button"
          aria-label="Mover para a esquerda"
          onPointerDown={() => hold("left", true)}
          onPointerUp={() => hold("left", false)}
          onPointerLeave={() => hold("left", false)}
        >
          ←
        </button>
        <button
          type="button"
          aria-label="Mover para a direita"
          onPointerDown={() => hold("right", true)}
          onPointerUp={() => hold("right", false)}
          onPointerLeave={() => hold("right", false)}
        >
          →
        </button>
      </div>
      <button
        type="button"
        className="jump-btn"
        aria-label="Pular"
        onPointerDown={() => hold("jump", true)}
        onPointerUp={() => hold("jump", false)}
        onPointerLeave={() => hold("jump", false)}
      >
        Pulo
      </button>
    </div>
  );
}

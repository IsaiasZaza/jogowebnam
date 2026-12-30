import type { GameBridge, VirtualInput } from "./types";

export const virtualInput: VirtualInput = {
  left: false,
  right: false,
  jump: false,
  jumpPressed: false,
};

export function resetVirtualInput() {
  virtualInput.left = false;
  virtualInput.right = false;
  virtualInput.jump = false;
  virtualInput.jumpPressed = false;
}

export function createBridge(handlers: Omit<GameBridge, "getInput" | "consumeJumpPress">): GameBridge {
  return {
    ...handlers,
    getInput: () => virtualInput,
    consumeJumpPress: () => {
      virtualInput.jumpPressed = false;
    },
  };
}

"use client";

import dynamic from "next/dynamic";

const GameApp = dynamic(() => import("./GameApp").then((mod) => mod.GameApp), {
  ssr: false,
  loading: () => <div className="boot-screen">Carregando THE LAST LEVEL…</div>,
});

export function GameLoader() {
  return <GameApp />;
}

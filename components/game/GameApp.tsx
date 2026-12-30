"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ACHIEVEMENTS } from "@/lib/progress/achievements";
import { applyStageResult, isStageUnlocked, loadSave, stageKey, writeSave } from "@/lib/progress/save";
import type { HudState, SaveData, StageId, StageResult } from "@/lib/progress/types";
import { WORLD_META } from "@/game/constants";
import { audioEngine } from "@/game/audio/engine";
import { createBridge, resetVirtualInput } from "@/game/bridge";
import { giftContent } from "@/content/gift";
import { Hud } from "./Hud";
import { MobileControls } from "./MobileControls";
import { PhaserHost } from "./PhaserHost";

type Screen =
  | "title"
  | "map"
  | "play"
  | "pause"
  | "settings"
  | "achievements"
  | "stageClear"
  | "worldClear"
  | "gameOver"
  | "ending"
  | "gift";

const emptyHud: HudState = { lives: 3, coins: 0, score: 0, timeMs: 0, world: 1, stage: 1 };

function formatTime(ms: number) {
  const total = Math.floor(ms / 1000);
  return `${Math.floor(total / 60)}:${(total % 60).toString().padStart(2, "0")}`;
}

export function GameApp() {
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [screen, setScreen] = useState<Screen>("title");
  const [world, setWorld] = useState(1);
  const [stage, setStage] = useState(1);
  const [runId, setRunId] = useState(0);
  const [hud, setHud] = useState<HudState>(emptyHud);
  const [result, setResult] = useState<StageResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [endingStep, setEndingStep] = useState(0);
  const [showDetails, setShowDetails] = useState(false);
  const [touchUi] = useState(
    () => typeof window !== "undefined" && (window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 820),
  );
  const [runActive, setRunActive] = useState(false);
  const [settingsBack, setSettingsBack] = useState<Screen>("title");

  useEffect(() => {
    audioEngine.setVolumes(save.settings.music, save.settings.sfx);
  }, [save.settings.music, save.settings.sfx]);

  const persist = useCallback((next: SaveData) => {
    setSave(next);
    writeSave(next);
    audioEngine.setVolumes(next.settings.music, next.settings.sfx);
  }, []);

  const startStage = useCallback((nextWorld: number, nextStage: number) => {
    resetVirtualInput();
    setWorld(nextWorld);
    setStage(nextStage);
    setHud({ ...emptyHud, world: nextWorld, stage: nextStage });
    setRunId((n) => n + 1);
    setRunActive(true);
    setScreen("play");
    void audioEngine.unlock();
  }, []);

  const bridge = useMemo(
    () =>
      createBridge({
        emitHud: setHud,
        emitPause: () => setScreen((s) => (s === "play" ? "pause" : s)),
        emitGameOver: () => setScreen("gameOver"),
        emitStageClear: (stageResult) => {
          setResult(stageResult);
          setSave((current) => {
            const applied = applyStageResult(current, stageResult);
            if (applied.unlocked.length) {
              const first = ACHIEVEMENTS.find((a) => a.id === applied.unlocked[0]);
              if (first) {
                setToast(first.title);
                audioEngine.achievement();
              }
            }
            return applied.save;
          });
          if (stageResult.stageId === "5-3") return;
          const finishedWorld = stageResult.stageId.endsWith("-3");
          setScreen(finishedWorld ? "worldClear" : "stageClear");
        },
        emitEnding: () => {
          setEndingStep(0);
          setRunActive(false);
          setScreen("ending");
        },
      }),
    [],
  );

  useEffect(() => {
    if (screen !== "ending") return;
    const timers = [
      window.setTimeout(() => setEndingStep(1), 700),
      window.setTimeout(() => setEndingStep(2), 1800),
      window.setTimeout(() => setEndingStep(3), 3200),
      window.setTimeout(() => setEndingStep(4), 4800),
      window.setTimeout(() => {
        setEndingStep(5);
        setScreen("gift");
      }, 7000),
    ];
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [screen]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(id);
  }, [toast]);

  const levelId = stageKey(world, stage);
  const playing = runActive && (screen === "play" || screen === "pause" || screen === "settings");
  const progressCount = Object.values(save.stages).filter((s) => s?.cleared).length;

  return (
    <div className="game-root">
      {screen === "title" ? (
        <section className="title-screen">
          <img src="/assets/art/title-bg.jpg" alt="" className="title-art" />
          <div className="title-copy">
            <h1>THE LAST LEVEL</h1>
            <p>Nenem atravessa cinco reinos para selar o último nível. A recompensa espera depois do portal.</p>
            <div className="title-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  void audioEngine.unlock();
                  setScreen("map");
                }}
              >
                PLAY
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setSettingsBack("title");
                  setScreen("settings");
                }}
              >
                Áudio
              </button>
              <button type="button" className="btn-ghost" onClick={() => setScreen("achievements")}>
                Conquistas
              </button>
            </div>
            <p className="progress-line">Progresso: {progressCount}/15 etapas</p>
          </div>
        </section>
      ) : null}

      {screen === "map" ? (
        <section className="map-screen">
          <header>
            <h2>Mapa dos mundos</h2>
            <p>
              {progressCount} de 15 etapas concluídas · {save.totalCoins} moedas
            </p>
          </header>
          <div className="world-list">
            {WORLD_META.map((meta) => {
              const locked = meta.id > save.unlockedWorld;
              return (
                <article key={meta.id} className={`world-row ${locked ? "is-locked" : ""}`}>
                  <img src={meta.bg} alt="" />
                  <div>
                    <h3>
                      {meta.id}. {meta.name}
                    </h3>
                    <p>{meta.subtitle}</p>
                    <div className="stage-picks">
                      {[1, 2, 3].map((n) => {
                        const open = isStageUnlocked(save, meta.id, n);
                        const cleared = save.stages[stageKey(meta.id, n)]?.cleared;
                        return (
                          <button
                            key={n}
                            type="button"
                            disabled={!open}
                            onClick={() => startStage(meta.id, n)}
                          >
                            {cleared ? `Etapa ${n} ✓` : open ? `Etapa ${n}` : "Bloqueada"}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          <div className="map-actions">
            <button type="button" className="btn-ghost" onClick={() => setScreen("title")}>
              Voltar
            </button>
            <button type="button" className="btn-ghost" onClick={() => setScreen("achievements")}>
              Conquistas
            </button>
          </div>
        </section>
      ) : null}

      {playing ? (
        <section className="play-screen">
          <PhaserHost levelId={levelId as StageId} runId={runId} bridge={bridge} paused={screen === "pause"} />
          <Hud hud={hud} onPause={() => setScreen("pause")} />
          {touchUi ? <MobileControls /> : null}
        </section>
      ) : null}

      {screen === "pause" ? (
        <div className="overlay-panel">
          <h2>Pausa</h2>
          <button type="button" className="btn-primary" onClick={() => setScreen("play")}>
            Continuar
          </button>
          <button type="button" className="btn-ghost" onClick={() => startStage(world, stage)}>
            Reiniciar etapa
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              setSettingsBack("pause");
              setScreen("settings");
            }}
          >
            Áudio
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              audioEngine.stopMusic();
              setRunActive(false);
              setScreen("map");
            }}
          >
            Mapa
          </button>
        </div>
      ) : null}

      {screen === "settings" ? (
        <section className={`panel-screen ${runActive ? "overlay-panel" : ""}`}>
          <h2>Áudio</h2>
          <label>
            Música
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={save.settings.music}
              onChange={(e) => persist({ ...save, settings: { ...save.settings, music: Number(e.target.value) } })}
            />
          </label>
          <label>
            Efeitos
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={save.settings.sfx}
              onChange={(e) => persist({ ...save, settings: { ...save.settings, sfx: Number(e.target.value) } })}
            />
          </label>
          <button type="button" className="btn-primary" onClick={() => setScreen(settingsBack)}>
            Voltar
          </button>
        </section>
      ) : null}

      {screen === "achievements" ? (
        <section className="panel-screen">
          <h2>Conquistas</h2>
          <ul className="achieve-list">
            {ACHIEVEMENTS.map((item) => (
              <li key={item.id} className={save.achievements.includes(item.id) ? "got" : ""}>
                <strong>{item.title}</strong>
                <span>{item.description}</span>
              </li>
            ))}
          </ul>
          <p>Relíquias: {save.relics.length}/5</p>
          <button type="button" className="btn-primary" onClick={() => setScreen("title")}>
            Voltar
          </button>
        </section>
      ) : null}

      {screen === "stageClear" && result ? (
        <section className="panel-screen">
          <h2>Etapa concluída</h2>
          <p>Pontuação {result.score}</p>
          <p>Moedas {result.coins}</p>
          <p>Tempo {formatTime(result.timeMs)}</p>
          <button type="button" className="btn-primary" onClick={() => startStage(world, stage + 1)}>
            Próxima etapa
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              setRunActive(false);
              setScreen("map");
            }}
          >
            Mapa
          </button>
        </section>
      ) : null}

      {screen === "worldClear" && result ? (
        <section className="panel-screen">
          <h2>{world === 5 ? "O Guardião caiu" : `${WORLD_META[world - 1].name} concluído`}</h2>
          <p>Pontuação {result.score}</p>
          <p>Moedas {result.coins}</p>
          <p>Tempo {formatTime(result.timeMs)}</p>
          {world < 5 ? (
            <button type="button" className="btn-primary" onClick={() => startStage(world + 1, 1)}>
              Próximo mundo
            </button>
          ) : (
            <button type="button" className="btn-primary" onClick={() => setScreen("ending")}>
              Seguir o portal
            </button>
          )}
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              setRunActive(false);
              setScreen("map");
            }}
          >
            Mapa
          </button>
        </section>
      ) : null}

      {screen === "gameOver" ? (
        <section className="panel-screen">
          <h2>Game over</h2>
          <p>Nenem caiu, mas o caminho continua aberto.</p>
          <button type="button" className="btn-primary" onClick={() => startStage(world, stage)}>
            Tentar de novo
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              setRunActive(false);
              setScreen("map");
            }}
          >
            Mapa
          </button>
        </section>
      ) : null}

      {screen === "ending" ? (
        <section className={`ending-screen step-${endingStep}`}>
          {endingStep < 2 ? <div className="portal-glow" /> : null}
          {endingStep >= 2 ? <div className="ending-fade" /> : null}
          {endingStep >= 3 ? <h2>PARABÉNS! VOCÊ COMPLETOU O JOGO!</h2> : null}
          {endingStep >= 4 ? <img src="/assets/art/gift-box.jpg" alt="Caixa de presente se abrindo" className="gift-anim" /> : null}
        </section>
      ) : null}

      {screen === "gift" ? (
        <section className="gift-screen">
          <h2>{giftContent.revealTitle}</h2>
          <p>{giftContent.revealLead}</p>
          <p>{giftContent.revealPrize}</p>
          <div className="gift-slot">
            {giftContent.imageSrc ? (
              <img src={giftContent.imageSrc} alt={giftContent.imageAlt} />
            ) : (
              <div className="gift-placeholder">Espaço reservado para a imagem do presente</div>
            )}
          </div>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setShowDetails(true);
              persist({ ...save, giftOpened: true, gameCompleted: true });
            }}
          >
            Revelar detalhes
          </button>
          {showDetails ? (
            <div className="gift-details">
              <h3>{giftContent.detailsTitle}</h3>
              <p>{giftContent.detailsBody}</p>
            </div>
          ) : null}
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              setRunActive(false);
              setScreen("map");
            }}
          >
            Voltar ao mapa
          </button>
        </section>
      ) : null}

      {toast ? <div className="toast">Conquista: {toast}</div> : null}
    </div>
  );
}

import { useEffect, useReducer, useRef } from "react";
import { GameCanvas } from "./components/GameCanvas";
import { GameOverDialog } from "./components/GameOverDialog";
import { StatusBar } from "./components/StatusBar";
import { Toolbar } from "./components/Toolbar";
import { TrainPanel } from "./components/TrainPanel";
import { createInitialState } from "./game/initialState";
import { gameReducer } from "./game/reducer";
import { BEST_SCORE_KEY } from "./game/constants";

const isTypingTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false;
  return ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable;
};

export function App() {
  const [state, dispatch] = useReducer(gameReducer, undefined, createInitialState);
  const frameRef = useRef<number | undefined>(undefined);
  const lastFrameRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    try {
      localStorage.setItem(BEST_SCORE_KEY, String(state.bestScore));
    } catch {
      // Best score persistence is a convenience, not a reason to stop play.
    }
  }, [state.bestScore]);

  useEffect(() => {
    const loop = (timestamp: number) => {
      const previous = lastFrameRef.current ?? timestamp;
      lastFrameRef.current = timestamp;
      const dt = Math.min((timestamp - previous) / 1000, 0.08);
      dispatch({ type: "tick", dt });
      frameRef.current = requestAnimationFrame(loop);
    };

    frameRef.current = requestAnimationFrame(loop);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return;

      if (event.code === "Space") {
        event.preventDefault();
        dispatch({ type: "startRun" });
        return;
      }

      switch (event.key.toLowerCase()) {
        case "t":
          dispatch({ type: "setTool", tool: "track" });
          break;
        case "e":
          dispatch({ type: "setTool", tool: "erase" });
          break;
        case "r":
          dispatch({ type: "setTool", tool: "route" });
          break;
        case "b":
          dispatch({ type: "buyTrain" });
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <main className="app-shell">
      <StatusBar state={state} />
      <section className="game-layout" aria-label="Linebound game">
        <div className="board-region">
          <GameCanvas state={state} dispatch={dispatch} />
        </div>
        <aside className="control-region" aria-label="Controls">
          <Toolbar state={state} dispatch={dispatch} />
          <TrainPanel state={state} dispatch={dispatch} />
        </aside>
      </section>
      {state.phase === "gameOver" && <GameOverDialog state={state} dispatch={dispatch} />}
    </main>
  );
}

import { Eraser, PencilLine, Play, Route, TrainFront } from "lucide-react";
import { TRACK_COST, TRAIN_COST } from "../game/constants";
import { toolLabel } from "../game/rules";
import type { GameAction, GameState, Tool } from "../game/types";

type ToolbarProps = {
  state: GameState;
  dispatch: React.Dispatch<GameAction>;
};

const toolButtons: Array<{ tool: Tool; icon: React.ElementType; shortcut: string }> = [
  { tool: "track", icon: PencilLine, shortcut: "T" },
  { tool: "erase", icon: Eraser, shortcut: "E" },
  { tool: "route", icon: Route, shortcut: "R" },
];

export function Toolbar({ state, dispatch }: ToolbarProps) {
  const buildDisabled = state.phase !== "build";
  const canBuyTrain = state.phase === "build" && state.money >= TRAIN_COST;

  return (
    <section className="tool-panel" aria-label="Toolbar">
      <div className="segmented-tools">
        {toolButtons.map(({ tool, icon: Icon, shortcut }) => (
          <button
            key={tool}
            type="button"
            className={state.selectedTool === tool ? "active" : ""}
            aria-pressed={state.selectedTool === tool}
            title={`${toolLabel[tool]} (${shortcut})`}
            disabled={buildDisabled}
            onClick={() => dispatch({ type: "setTool", tool })}
          >
            <Icon size={18} aria-hidden="true" />
            <span>{toolLabel[tool]}</span>
          </button>
        ))}
      </div>

      <div className="action-row">
        <button
          type="button"
          className="secondary-action"
          title={`Buy train ($${TRAIN_COST})`}
          disabled={!canBuyTrain}
          onClick={() => dispatch({ type: "buyTrain" })}
        >
          <TrainFront size={19} aria-hidden="true" />
          <span>Buy</span>
        </button>
        <button
          type="button"
          className="primary-action"
          title="Run route (Space)"
          disabled={state.phase !== "build"}
          onClick={() => dispatch({ type: "startRun" })}
        >
          <Play size={19} aria-hidden="true" />
          <span>Run</span>
        </button>
      </div>

      <div className="cost-strip" aria-label="Costs">
        <span>Track ${TRACK_COST}</span>
        <span>Train ${TRAIN_COST}</span>
      </div>
    </section>
  );
}

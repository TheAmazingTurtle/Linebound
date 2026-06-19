import { RotateCcw } from "lucide-react";
import type { GameAction, GameState } from "../game/types";

type GameOverDialogProps = {
  state: GameState;
  dispatch: React.Dispatch<GameAction>;
};

export function GameOverDialog({ state, dispatch }: GameOverDialogProps) {
  return (
    <div className="dialog-scrim" role="presentation">
      <section className="game-over-dialog" role="dialog" aria-modal="true" aria-labelledby="game-over-title">
        <span className="eyebrow">Run ended</span>
        <h2 id="game-over-title">Station overcrowded</h2>
        <dl>
          <div>
            <dt>Final score</dt>
            <dd>{state.score}</dd>
          </div>
          <div>
            <dt>Best score</dt>
            <dd>{state.bestScore}</dd>
          </div>
          <div>
            <dt>Rounds survived</dt>
            <dd>{Math.max(1, state.round - 1)}</dd>
          </div>
        </dl>
        <button type="button" className="primary-action" onClick={() => dispatch({ type: "restart" })}>
          <RotateCcw size={19} aria-hidden="true" />
          <span>Restart</span>
        </button>
      </section>
    </div>
  );
}

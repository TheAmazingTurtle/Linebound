import type { GameState } from "../game/types";
import { formatPhase } from "../game/rules";

type StatusBarProps = {
  state: GameState;
};

export function StatusBar({ state }: StatusBarProps) {
  return (
    <header className="status-bar">
      <div className="brand-block">
        <h1>Linebound</h1>
        <span>{state.message}</span>
      </div>
      <dl className="status-metrics" aria-label="Game status">
        <div>
          <dt>Score</dt>
          <dd>{state.score}</dd>
        </div>
        <div>
          <dt>Best</dt>
          <dd>{state.bestScore}</dd>
        </div>
        <div>
          <dt>Money</dt>
          <dd>${state.money}</dd>
        </div>
        <div>
          <dt>Round</dt>
          <dd>{state.round}</dd>
        </div>
        <div>
          <dt>Phase</dt>
          <dd>{formatPhase(state.phase)}</dd>
        </div>
        <div>
          <dt>Timer</dt>
          <dd>{Math.ceil(state.runTimeRemaining)}s</dd>
        </div>
      </dl>
    </header>
  );
}

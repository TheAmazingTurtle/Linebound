import { Route, Trash2, Users } from "lucide-react";
import { TRAIN_CAPACITY } from "../game/constants";
import { colorLabels, passengerSeatsOpen } from "../game/rules";
import type { GameAction, GameState } from "../game/types";

type TrainPanelProps = {
  state: GameState;
  dispatch: React.Dispatch<GameAction>;
};

export function TrainPanel({ state, dispatch }: TrainPanelProps) {
  const selectedTrain = state.trains.find((train) => train.id === state.selectedTrainId) ?? state.trains[0];

  return (
    <section className="train-panel" aria-label="Train routes">
      <div className="panel-title">
        <Route size={18} aria-hidden="true" />
        <h2>Routes</h2>
      </div>

      <div className="train-list">
        {state.trains.map((train) => (
          <button
            type="button"
            key={train.id}
            className={train.id === state.selectedTrainId ? "train-chip selected" : "train-chip"}
            onClick={() => dispatch({ type: "selectTrain", trainId: train.id })}
            title={`${train.name}: ${train.validRoute ? "valid" : "needs route"}`}
          >
            <span>{train.name}</span>
            <strong>{train.validRoute ? "Ready" : "Route"}</strong>
          </button>
        ))}
      </div>

      {selectedTrain && (
        <div className="selected-train">
          <div className="route-summary">
            <div>
              <span className="eyebrow">{selectedTrain.name}</span>
              <strong>{selectedTrain.routeWaypointIds.length} waypoints</strong>
            </div>
            <button
              type="button"
              className="icon-action"
              title="Clear route"
              disabled={state.phase !== "build" || selectedTrain.routeWaypointIds.length === 0}
              onClick={() => dispatch({ type: "clearRoute", trainId: selectedTrain.id })}
            >
              <Trash2 size={17} aria-hidden="true" />
            </button>
          </div>

          <div className="capacity-line">
            <Users size={16} aria-hidden="true" />
            <span>
              {selectedTrain.passengers.length}/{TRAIN_CAPACITY} aboard, {passengerSeatsOpen(selectedTrain)} open
            </span>
          </div>

          {selectedTrain.passengers.length > 0 && (
            <div className="passenger-tags">
              {selectedTrain.passengers.map((passenger) => (
                <span key={passenger.id} className={`passenger-tag ${passenger.destinationColor}`}>
                  {colorLabels[passenger.destinationColor]}
                </span>
              ))}
            </div>
          )}

          <p className={selectedTrain.validRoute ? "route-valid" : "route-warning"}>
            {selectedTrain.validRoute ? "Route ready. It will bounce between endpoints." : selectedTrain.routeWarning}
          </p>
        </div>
      )}
    </section>
  );
}

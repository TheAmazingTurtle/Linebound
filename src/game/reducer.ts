import {
  RUN_DURATION_SECONDS,
  TRACK_COST,
  TRAIN_COST,
} from "./constants";
import { createInitialState } from "./initialState";
import { recomputeRoutes, validateTrainRoute } from "./pathfinding";
import { refundForRemovedTracks, hasTrack, inBounds, isStationCell, trainAtCell, waypointForCell } from "./rules";
import { startRun, tickSimulation } from "./simulation";
import { nextTrainId } from "./ids";
import type { GameAction, GameState, Train } from "./types";

const setMessage = (state: GameState, message: string): GameState => ({ ...state, message });

const placeTrack = (state: GameState, action: Extract<GameAction, { type: "placeTrack" }>): GameState => {
  if (state.phase !== "build") return state;
  const { cell } = action;
  if (!inBounds(cell) || isStationCell(state, cell) || hasTrack(state, cell)) return state;
  if (state.money < TRACK_COST) return setMessage(state, "Not enough money for more track.");

  return recomputeRoutes({
    ...state,
    tracks: [...state.tracks, cell],
    money: state.money - TRACK_COST,
    message: "Track placed.",
  });
};

const eraseTrack = (state: GameState, action: Extract<GameAction, { type: "eraseTrack" }>): GameState => {
  if (state.phase !== "build") return state;
  const { cell } = action;
  if (!hasTrack(state, cell) || isStationCell(state, cell)) return state;

  const tracks = state.tracks.filter((track) => track.x !== cell.x || track.y !== cell.y);
  return recomputeRoutes({
    ...state,
    tracks,
    money: state.money + refundForRemovedTracks(1),
    message: "Track erased.",
  });
};

const appendWaypoint = (state: GameState, waypointId: string): GameState => {
  if (!state.selectedTrainId) return setMessage(state, "Select a train first.");

  const trains = state.trains.map((train) => {
    if (train.id !== state.selectedTrainId) return train;
    if (train.routeWaypointIds.at(-1) === waypointId) return train;

    const updatedTrain: Train = {
      ...train,
      routeWaypointIds: [...train.routeWaypointIds, waypointId],
      pathIndex: 0,
      progress: 0,
    };
    return validateTrainRoute(state, updatedTrain);
  });

  return {
    ...state,
    trains,
    message: "Waypoint added.",
  };
};

const boardClick = (state: GameState, action: Extract<GameAction, { type: "boardClick" }>): GameState => {
  if (state.phase !== "build" || state.selectedTool !== "route") return state;

  const waypoint = waypointForCell(state, action.cell);
  if (state.selectedTrainId && waypoint) return appendWaypoint(state, waypoint.id);

  const clickedTrain = trainAtCell(state, action.cell);
  if (clickedTrain) {
    return {
      ...state,
      selectedTrainId: clickedTrain.id,
      message: `${clickedTrain.name} selected.`,
    };
  }

  if (!waypoint) return setMessage(state, "Routes can use stations and 3-way junctions.");

  return appendWaypoint(state, waypoint.id);
};

const buyTrain = (state: GameState): GameState => {
  if (state.phase !== "build") return state;
  if (state.money < TRAIN_COST) return setMessage(state, "Not enough money to buy a train.");

  const trainNumber = state.trains.length + 1;
  const train: Train = {
    id: nextTrainId(),
    name: `Train ${trainNumber}`,
    routeWaypointIds: [],
    expandedPath: [],
    pathIndex: 0,
    progress: 0,
    passengers: [],
    validRoute: false,
    routeWarning: "Add at least two waypoints.",
  };

  return {
    ...state,
    money: state.money - TRAIN_COST,
    trains: [...state.trains, train],
    selectedTrainId: train.id,
    selectedTool: "route",
    message: `${train.name} purchased.`,
  };
};

export const gameReducer = (state: GameState, action: GameAction): GameState => {
  switch (action.type) {
    case "setTool":
      if (state.phase !== "build") return state;
      return { ...state, selectedTool: action.tool };
    case "placeTrack":
      return placeTrack(state, action);
    case "eraseTrack":
      return eraseTrack(state, action);
    case "boardClick":
      return boardClick(state, action);
    case "selectTrain":
      return {
        ...state,
        selectedTool: "route",
        selectedTrainId: action.trainId,
      };
    case "buyTrain":
      return buyTrain(state);
    case "clearRoute":
      return {
        ...state,
        trains: state.trains.map((train) =>
          train.id === action.trainId
            ? {
                ...train,
                routeWaypointIds: [],
                expandedPath: [],
                pathIndex: 0,
                progress: 0,
                validRoute: false,
                routeWarning: "Add at least two waypoints.",
              }
            : train,
        ),
        message: "Route cleared.",
      };
    case "startRun":
      return startRun(state);
    case "tick":
      return tickSimulation(state, action.dt);
    case "restart": {
      const fresh = createInitialState();
      return {
        ...fresh,
        bestScore: Math.max(state.bestScore, fresh.bestScore),
        runTimeRemaining: RUN_DURATION_SECONDS,
      };
    }
    default:
      return state;
  }
};

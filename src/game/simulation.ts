import {
  PASSENGER_FARE,
  ROUND_STIPEND,
  RUN_DURATION_SECONDS,
  TRAIN_CAPACITY,
  TRAIN_SPEED_CELLS_PER_SECOND,
} from "./constants";
import { spawnPassengers } from "./passengerGeneration";
import { shouldAddStationForRound, addStation } from "./stationGeneration";
import type { Cell, GameState, Station, StationColor, Train } from "./types";
import { getStationAtCell, overcrowdedStation } from "./rules";
import { recomputeRoutes } from "./pathfinding";

const futureStationColors = (stations: Station[], train: Train, currentIndex: number) => {
  const colors = new Set<StationColor>();

  for (let offset = 1; offset < train.expandedPath.length; offset += 1) {
    const cell = train.expandedPath[(currentIndex + offset) % train.expandedPath.length];
    const station = getStationAtCell(stations, cell);
    if (station) colors.add(station.color);
  }

  return colors;
};

const processStationStop = (
  stations: Station[],
  train: Train,
  currentCell: Cell,
  score: number,
  money: number,
) => {
  const station = getStationAtCell(stations, currentCell);
  if (!station) return { score, money };

  const remainingPassengers = train.passengers.filter((passenger) => passenger.destinationColor !== station.color);
  const delivered = train.passengers.length - remainingPassengers.length;
  train.passengers = remainingPassengers;
  score += delivered;
  money += delivered * PASSENGER_FARE;

  const usefulColors = futureStationColors(stations, train, train.pathIndex);
  const waiting: typeof station.waiting = [];

  for (const passenger of station.waiting) {
    const canBoard = train.passengers.length < TRAIN_CAPACITY && usefulColors.has(passenger.destinationColor);
    if (canBoard) train.passengers.push(passenger);
    else waiting.push(passenger);
  }

  station.waiting = waiting;
  return { score, money };
};

const advanceTrains = (state: GameState, dt: number): GameState => {
  const stations = state.stations.map((station) => ({ ...station, waiting: [...station.waiting] }));
  const trains = state.trains.map((train) => ({ ...train, passengers: [...train.passengers] }));
  let score = state.score;
  let money = state.money;

  for (const train of trains) {
    if (!train.validRoute || train.expandedPath.length < 2) continue;

    train.progress += dt * TRAIN_SPEED_CELLS_PER_SECOND;
    while (train.progress >= 1) {
      train.progress -= 1;
      train.pathIndex = (train.pathIndex + 1) % train.expandedPath.length;
      const currentCell = train.expandedPath[train.pathIndex];
      const result = processStationStop(stations, train, currentCell, score, money);
      score = result.score;
      money = result.money;
    }
  }

  return {
    ...state,
    score,
    money,
    bestScore: Math.max(state.bestScore, score),
    stations,
    trains,
  };
};

export const startRun = (state: GameState): GameState => {
  if (state.phase !== "build") return state;

  let nextState = recomputeRoutes({
    ...state,
    phase: "run",
    runTimeRemaining: RUN_DURATION_SECONDS,
    message: "Trains are running.",
    trains: state.trains.map((train) => ({
      ...train,
      pathIndex: 0,
      progress: 0,
    })),
  });

  const stations = nextState.stations.map((station) => ({ ...station, waiting: [...station.waiting] }));
  const trains = nextState.trains.map((train) => ({ ...train, passengers: [...train.passengers] }));
  let score = nextState.score;
  let money = nextState.money;

  for (const train of trains) {
    if (!train.validRoute || train.expandedPath.length < 2) continue;
    const result = processStationStop(stations, train, train.expandedPath[0], score, money);
    score = result.score;
    money = result.money;
  }

  nextState = {
    ...nextState,
    stations,
    trains,
    score,
    money,
    bestScore: Math.max(nextState.bestScore, score),
  };

  const movingTrains = nextState.trains.filter((train) => train.validRoute).length;
  return {
    ...nextState,
    message:
      movingTrains > 0
        ? `${movingTrains} train${movingTrains === 1 ? "" : "s"} dispatched.`
        : "No valid routes yet. Invalid trains will stay put.",
  };
};

export const finishRound = (state: GameState): GameState => {
  const nextRound = state.round + 1;
  let nextState: GameState = {
    ...state,
    phase: "build",
    round: nextRound,
    money: state.money + ROUND_STIPEND,
    runTimeRemaining: RUN_DURATION_SECONDS,
    message: `Round ${state.round} complete. Stipend received.`,
  };

  if (shouldAddStationForRound(nextRound)) {
    nextState = addStation(nextState);
  }

  nextState = spawnPassengers(nextState);
  const blockedStation = overcrowdedStation(nextState.stations);

  if (blockedStation) {
    return {
      ...nextState,
      phase: "gameOver",
      bestScore: Math.max(nextState.bestScore, nextState.score),
      message: `${blockedStation.color} station overcrowded.`,
    };
  }

  return recomputeRoutes(nextState);
};

export const tickSimulation = (state: GameState, dt: number): GameState => {
  if (state.phase !== "run") return state;

  const appliedDt = Math.min(dt, state.runTimeRemaining);
  const advanced = advanceTrains(state, appliedDt);
  const runTimeRemaining = Math.max(0, advanced.runTimeRemaining - appliedDt);

  if (runTimeRemaining <= 0) {
    return finishRound({
      ...advanced,
      runTimeRemaining: 0,
    });
  }

  return {
    ...advanced,
    runTimeRemaining,
  };
};

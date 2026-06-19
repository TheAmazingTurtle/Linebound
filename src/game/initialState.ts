import { BEST_SCORE_KEY, STARTING_MONEY, RUN_DURATION_SECONDS } from "./constants";
import { nextPassengerId, resetGeneratedIds } from "./ids";
import type { GameState } from "./types";

const readBestScore = () => {
  try {
    const stored = localStorage.getItem(BEST_SCORE_KEY);
    return stored ? Number(stored) || 0 : 0;
  } catch {
    return 0;
  }
};

export const createInitialState = (): GameState => {
  resetGeneratedIds();

  const state: GameState = {
    phase: "build",
    selectedTool: "track",
    round: 1,
    score: 0,
    bestScore: readBestScore(),
    money: STARTING_MONEY,
    stations: [
      { id: "station-1", x: 1, y: 1, color: "red", waiting: [{ id: nextPassengerId(), destinationColor: "blue" }] },
      { id: "station-2", x: 8, y: 2, color: "blue", waiting: [{ id: nextPassengerId(), destinationColor: "yellow" }] },
      { id: "station-3", x: 2, y: 8, color: "yellow", waiting: [{ id: nextPassengerId(), destinationColor: "red" }] },
    ],
    tracks: [],
    trains: [
      {
        id: "train-1",
        name: "Train 1",
        routeWaypointIds: [],
        expandedPath: [],
        pathIndex: 0,
        progress: 0,
        passengers: [],
        validRoute: false,
        routeWarning: "Add at least two waypoints.",
      },
    ],
    selectedTrainId: "train-1",
    runTimeRemaining: RUN_DURATION_SECONDS,
    message: "Draw track, then route Train 1 between stations.",
  };

  return state;
};

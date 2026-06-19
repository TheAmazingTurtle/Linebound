import { STATION_COLORS } from "./constants";

export type Phase = "build" | "run" | "gameOver";
export type Tool = "track" | "erase" | "route";
export type StationColor = (typeof STATION_COLORS)[number];

export type Cell = {
  x: number;
  y: number;
};

export type Passenger = {
  id: string;
  destinationColor: StationColor;
};

export type Station = {
  id: string;
  x: number;
  y: number;
  color: StationColor;
  waiting: Passenger[];
};

export type TrackTile = {
  x: number;
  y: number;
};

export type Train = {
  id: string;
  name: string;
  routeWaypointIds: string[];
  expandedPath: Cell[];
  pathIndex: number;
  progress: number;
  passengers: Passenger[];
  validRoute: boolean;
  routeWarning?: string;
};

export type GameState = {
  phase: Phase;
  selectedTool: Tool;
  round: number;
  score: number;
  bestScore: number;
  money: number;
  stations: Station[];
  tracks: TrackTile[];
  trains: Train[];
  selectedTrainId?: string;
  runTimeRemaining: number;
  message?: string;
};

export type GameAction =
  | { type: "setTool"; tool: Tool }
  | { type: "placeTrack"; cell: Cell }
  | { type: "eraseTrack"; cell: Cell }
  | { type: "boardClick"; cell: Cell }
  | { type: "selectTrain"; trainId: string }
  | { type: "buyTrain" }
  | { type: "clearRoute"; trainId: string }
  | { type: "startRun" }
  | { type: "tick"; dt: number }
  | { type: "restart" };

export type Waypoint =
  | { kind: "station"; id: string; cell: Cell }
  | { kind: "junction"; id: string; cell: Cell };

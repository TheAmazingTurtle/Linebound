import {
  GRID_SIZE,
  STATION_CAPACITY,
  STATION_COLORS,
  TRACK_ERASE_REFUND,
  TRAIN_CAPACITY,
} from "./constants";
import type { Cell, GameState, Station, StationColor, Tool, Train, Waypoint } from "./types";

export const cellKey = (cell: Cell) => `${cell.x},${cell.y}`;

export const waypointIdForCell = (cell: Cell) => `cell:${cell.x},${cell.y}`;

export const cellsEqual = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;

export const inBounds = (cell: Cell) =>
  cell.x >= 0 && cell.x < GRID_SIZE && cell.y >= 0 && cell.y < GRID_SIZE;

export const isAdjacent = (a: Cell, b: Cell) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;

export const getStationAtCell = (stations: Station[], cell: Cell) =>
  stations.find((station) => station.x === cell.x && station.y === cell.y);

export const isStationCell = (state: GameState, cell: Cell) => Boolean(getStationAtCell(state.stations, cell));

export const hasTrack = (state: Pick<GameState, "tracks">, cell: Cell) =>
  state.tracks.some((track) => track.x === cell.x && track.y === cell.y);

export const isTrackOrStation = (state: GameState, cell: Cell) => hasTrack(state, cell) || isStationCell(state, cell);

export const getNeighbors = (cell: Cell): Cell[] => [
  { x: cell.x + 1, y: cell.y },
  { x: cell.x - 1, y: cell.y },
  { x: cell.x, y: cell.y + 1 },
  { x: cell.x, y: cell.y - 1 },
];

export const connectedNeighbors = (state: GameState, cell: Cell) =>
  getNeighbors(cell).filter((neighbor) => inBounds(neighbor) && isTrackOrStation(state, neighbor));

export const isJunction = (state: GameState, cell: Cell) =>
  hasTrack(state, cell) && connectedNeighbors(state, cell).length >= 3;

export const waypointForCell = (state: GameState, cell: Cell): Waypoint | undefined => {
  const station = getStationAtCell(state.stations, cell);
  if (station) return { kind: "station", id: station.id, cell: { x: station.x, y: station.y } };
  if (isJunction(state, cell)) return { kind: "junction", id: waypointIdForCell(cell), cell };
  return undefined;
};

export const waypointFromId = (state: GameState, id: string): Waypoint | undefined => {
  const station = state.stations.find((item) => item.id === id);
  if (station) return { kind: "station", id: station.id, cell: { x: station.x, y: station.y } };

  if (id.startsWith("cell:")) {
    const [xText, yText] = id.slice("cell:".length).split(",");
    const cell = { x: Number(xText), y: Number(yText) };
    if (Number.isFinite(cell.x) && Number.isFinite(cell.y) && isJunction(state, cell)) {
      return { kind: "junction", id, cell };
    }
  }

  return undefined;
};

export const getTrainAnchorCell = (state: GameState, train: Train): Cell => {
  if (train.expandedPath.length > 0) {
    return train.expandedPath[Math.min(train.pathIndex, train.expandedPath.length - 1)];
  }

  const firstWaypoint = train.routeWaypointIds.at(0);
  if (firstWaypoint) {
    const waypoint = waypointFromId(state, firstWaypoint);
    if (waypoint) return waypoint.cell;
  }

  const firstStation = state.stations[0];
  return { x: firstStation.x, y: firstStation.y };
};

export const trainAtCell = (state: GameState, cell: Cell) =>
  state.trains.find((train) => cellsEqual(getTrainAnchorCell(state, train), cell));

export const formatPhase = (phase: GameState["phase"]) => {
  if (phase === "gameOver") return "Game over";
  return phase === "build" ? "Build" : "Run";
};

export const toolLabel: Record<Tool, string> = {
  track: "Track",
  erase: "Erase",
  route: "Route",
};

export const colorLabels: Record<StationColor, string> = {
  red: "Red",
  blue: "Blue",
  yellow: "Yellow",
  green: "Green",
  purple: "Purple",
};

export const stationCssColor: Record<StationColor, string> = {
  red: "#e84a5f",
  blue: "#2878d7",
  yellow: "#f0b429",
  green: "#18a66a",
  purple: "#8b5cf6",
};

export const dangerForStation = (station: Station) => {
  const ratio = station.waiting.length / STATION_CAPACITY;
  if (ratio >= 1) return "full";
  if (ratio >= 0.67) return "warn";
  return "calm";
};

export const nextStationColor = (stations: Station[]): StationColor => {
  const counts = new Map<StationColor, number>();
  STATION_COLORS.forEach((color) => counts.set(color, stations.filter((station) => station.color === color).length));
  return [...STATION_COLORS].sort((a, b) => (counts.get(a) ?? 0) - (counts.get(b) ?? 0))[0];
};

export const overcrowdedStation = (stations: Station[]) =>
  stations.find((station) => station.waiting.length > STATION_CAPACITY);

export const passengerSeatsOpen = (train: Train) => Math.max(0, TRAIN_CAPACITY - train.passengers.length);

export const refundForRemovedTracks = (count: number) => count * TRACK_ERASE_REFUND;

import type { Cell, GameState, Station } from "./types";
import { GRID_SIZE } from "./constants";
import { cellKey, getNeighbors, hasTrack, inBounds, nextStationColor } from "./rules";

export const shouldAddStationForRound = (round: number) => {
  if (round <= 1) return false;
  if (round <= 12) return round % 4 === 0;
  return (round - 12) % 3 === 0;
};

const isAdjacentToStation = (state: GameState, cell: Cell) =>
  getNeighbors(cell).some((neighbor) => state.stations.some((station) => station.x === neighbor.x && station.y === neighbor.y));

const randomItem = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];

export const addStation = (state: GameState): GameState => {
  const occupied = new Set([
    ...state.stations.map((station) => cellKey(station)),
    ...state.tracks.map((track) => cellKey(track)),
  ]);

  const cells: Cell[] = [];
  for (let y = 0; y < GRID_SIZE; y += 1) {
    for (let x = 0; x < GRID_SIZE; x += 1) {
      const cell = { x, y };
      if (!occupied.has(cellKey(cell)) && inBounds(cell) && !hasTrack(state, cell)) cells.push(cell);
    }
  }

  const preferredCells = cells.filter((cell) => !isAdjacentToStation(state, cell));
  const cell = randomItem(preferredCells.length > 0 ? preferredCells : cells);
  if (!cell) return state;

  const station: Station = {
    id: `station-${state.stations.length + 1}`,
    x: cell.x,
    y: cell.y,
    color: nextStationColor(state.stations),
    waiting: [],
  };

  return {
    ...state,
    stations: [...state.stations, station],
    message: `New ${station.color} station opened.`,
  };
};

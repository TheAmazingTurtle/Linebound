import type { Cell, GameState, Train } from "./types";
import {
  cellKey,
  cellsEqual,
  connectedNeighbors,
  isTrackOrStation,
  waypointFromId,
} from "./rules";

export const findPath = (state: GameState, start: Cell, end: Cell): Cell[] | undefined => {
  if (!isTrackOrStation(state, start) || !isTrackOrStation(state, end)) return undefined;
  if (cellsEqual(start, end)) return [start];

  const startKey = cellKey(start);
  const endKey = cellKey(end);
  const queue: Cell[] = [start];
  const cameFrom = new Map<string, string | undefined>([[startKey, undefined]]);
  const cells = new Map<string, Cell>([[startKey, start]]);

  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const neighbor of connectedNeighbors(state, current)) {
      const neighborKey = cellKey(neighbor);
      if (cameFrom.has(neighborKey)) continue;

      cameFrom.set(neighborKey, cellKey(current));
      cells.set(neighborKey, neighbor);
      if (neighborKey === endKey) {
        return reconstructPath(cameFrom, cells, endKey);
      }

      queue.push(neighbor);
    }
  }

  return undefined;
};

const reconstructPath = (cameFrom: Map<string, string | undefined>, cells: Map<string, Cell>, endKey: string) => {
  const path: Cell[] = [];
  let cursor: string | undefined = endKey;

  while (cursor) {
    const cell = cells.get(cursor);
    if (!cell) return undefined;
    path.push(cell);
    cursor = cameFrom.get(cursor);
  }

  return path.reverse();
};

const concatWithoutDuplicate = (target: Cell[], segment: Cell[]) => {
  if (target.length === 0) {
    target.push(...segment);
    return;
  }

  target.push(...segment.slice(1));
};

export const validateTrainRoute = (state: GameState, train: Train): Train => {
  if (train.routeWaypointIds.length < 2) {
    return {
      ...train,
      expandedPath: [],
      pathIndex: 0,
      progress: 0,
      validRoute: false,
      routeWarning: "Add at least two waypoints.",
    };
  }

  const waypoints = train.routeWaypointIds.map((id) => waypointFromId(state, id));
  if (waypoints.some((waypoint) => !waypoint)) {
    return {
      ...train,
      expandedPath: [],
      pathIndex: 0,
      progress: 0,
      validRoute: false,
      routeWarning: "A waypoint is no longer available.",
    };
  }

  const forwardPath: Cell[] = [];
  for (let index = 0; index < waypoints.length - 1; index += 1) {
    const from = waypoints[index]!.cell;
    const to = waypoints[index + 1]!.cell;
    const segment = findPath(state, from, to);

    if (!segment) {
      return {
        ...train,
        expandedPath: [],
        pathIndex: 0,
        progress: 0,
        validRoute: false,
        routeWarning: "Waypoints are not connected by track.",
      };
    }

    concatWithoutDuplicate(forwardPath, segment);
  }

  const returnPath = forwardPath.slice(1, -1).reverse();
  const expandedPath = [...forwardPath, ...returnPath];

  if (expandedPath.length < 2) {
    return {
      ...train,
      expandedPath: [],
      pathIndex: 0,
      progress: 0,
      validRoute: false,
      routeWarning: "Route path is too short.",
    };
  }

  return {
    ...train,
    expandedPath,
    pathIndex: Math.min(train.pathIndex, expandedPath.length - 1),
    validRoute: true,
    routeWarning: undefined,
  };
};

export const recomputeRoutes = (state: GameState): GameState => ({
  ...state,
  trains: state.trains.map((train) => validateTrainRoute(state, train)),
});

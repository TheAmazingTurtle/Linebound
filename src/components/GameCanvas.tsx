import { useEffect, useMemo, useRef, useState } from "react";
import { GRID_SIZE, STATION_CAPACITY, TRAIN_CAPACITY } from "../game/constants";
import {
  cellKey,
  cellsEqual,
  connectedNeighbors,
  getStationAtCell,
  getTrainAnchorCell,
  isAdjacent,
  isStationCell,
  stationCssColor,
  waypointFromId,
} from "../game/rules";
import type { Cell, GameAction, GameState, Train } from "../game/types";

type GameCanvasProps = {
  state: GameState;
  dispatch: React.Dispatch<GameAction>;
};

type BoardGeometry = {
  size: number;
  cellSize: number;
  offsetX: number;
  offsetY: number;
};

const getGeometry = (width: number, height: number): BoardGeometry => {
  const size = Math.min(width, height);
  return {
    size,
    cellSize: size / GRID_SIZE,
    offsetX: (width - size) / 2,
    offsetY: (height - size) / 2,
  };
};

const cellCenter = (cell: Cell, geometry: BoardGeometry) => ({
  x: geometry.offsetX + cell.x * geometry.cellSize + geometry.cellSize / 2,
  y: geometry.offsetY + cell.y * geometry.cellSize + geometry.cellSize / 2,
});

const screenToCell = (event: React.PointerEvent<HTMLCanvasElement>, canvas: HTMLCanvasElement, geometry: BoardGeometry) => {
  const rect = canvas.getBoundingClientRect();
  const x = event.clientX - rect.left - geometry.offsetX;
  const y = event.clientY - rect.top - geometry.offsetY;
  if (x < 0 || y < 0 || x >= geometry.size || y >= geometry.size) return undefined;

  return {
    x: Math.floor(x / geometry.cellSize),
    y: Math.floor(y / geometry.cellSize),
  };
};

const manhattanCellsBetween = (from: Cell | undefined, to: Cell) => {
  if (!from || cellsEqual(from, to)) return [to];
  const cells: Cell[] = [];
  let cursor = { ...from };

  while (cursor.x !== to.x) {
    cursor = { x: cursor.x + Math.sign(to.x - cursor.x), y: cursor.y };
    cells.push(cursor);
  }

  while (cursor.y !== to.y) {
    cursor = { x: cursor.x, y: cursor.y + Math.sign(to.y - cursor.y) };
    cells.push(cursor);
  }

  return cells;
};

const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount;

const getTrainPosition = (state: GameState, train: Train): { x: number; y: number } => {
  if (train.validRoute && train.expandedPath.length >= 2) {
    const from = train.expandedPath[train.pathIndex % train.expandedPath.length];
    const to = train.expandedPath[(train.pathIndex + 1) % train.expandedPath.length];
    return {
      x: lerp(from.x, to.x, train.progress),
      y: lerp(from.y, to.y, train.progress),
    };
  }

  const anchor = getTrainAnchorCell(state, train);
  return { x: anchor.x, y: anchor.y };
};

const drawGrid = (ctx: CanvasRenderingContext2D, geometry: BoardGeometry) => {
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(geometry.offsetX, geometry.offsetY, geometry.size, geometry.size);

  ctx.strokeStyle = "#d7e2ea";
  ctx.lineWidth = 1;

  for (let index = 0; index <= GRID_SIZE; index += 1) {
    const line = geometry.offsetX + index * geometry.cellSize;
    ctx.beginPath();
    ctx.moveTo(line, geometry.offsetY);
    ctx.lineTo(line, geometry.offsetY + geometry.size);
    ctx.stroke();

    const row = geometry.offsetY + index * geometry.cellSize;
    ctx.beginPath();
    ctx.moveTo(geometry.offsetX, row);
    ctx.lineTo(geometry.offsetX + geometry.size, row);
    ctx.stroke();
  }
};

const drawTracks = (ctx: CanvasRenderingContext2D, state: GameState, geometry: BoardGeometry) => {
  ctx.strokeStyle = "#23424b";
  ctx.lineWidth = Math.max(5, geometry.cellSize * 0.12);
  ctx.lineCap = "round";

  for (const track of state.tracks) {
    const center = cellCenter(track, geometry);
    const neighbors = connectedNeighbors(state, track).filter((neighbor) => isAdjacent(track, neighbor));

    if (neighbors.length === 0) {
      ctx.beginPath();
      ctx.arc(center.x, center.y, geometry.cellSize * 0.11, 0, Math.PI * 2);
      ctx.stroke();
      continue;
    }

    for (const neighbor of neighbors) {
      if (!isStationCell(state, neighbor) && cellKey(neighbor) < cellKey(track)) continue;
      const target = cellCenter(neighbor, geometry);
      ctx.beginPath();
      ctx.moveTo(center.x, center.y);
      ctx.lineTo(target.x, target.y);
      ctx.stroke();
    }
  }
};

const drawRoute = (ctx: CanvasRenderingContext2D, state: GameState, geometry: BoardGeometry) => {
  const selectedTrain = state.trains.find((train) => train.id === state.selectedTrainId);
  if (!selectedTrain || selectedTrain.routeWaypointIds.length === 0) return;

  if (selectedTrain.expandedPath.length > 1) {
    ctx.strokeStyle = selectedTrain.validRoute ? "#0f766e" : "#d64545";
    ctx.lineWidth = Math.max(3, geometry.cellSize * 0.07);
    ctx.setLineDash([geometry.cellSize * 0.16, geometry.cellSize * 0.12]);
    ctx.beginPath();
    selectedTrain.expandedPath.forEach((cell, index) => {
      const center = cellCenter(cell, geometry);
      if (index === 0) ctx.moveTo(center.x, center.y);
      else ctx.lineTo(center.x, center.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }

  selectedTrain.routeWaypointIds.forEach((waypointId, index) => {
    const waypoint = waypointFromId(state, waypointId);
    if (!waypoint) return;
    const center = cellCenter(waypoint.cell, geometry);
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(center.x, center.y, geometry.cellSize * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 ${Math.max(10, geometry.cellSize * 0.22)}px Inter, system-ui`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(index + 1), center.x, center.y + 0.5);
  });
};

const drawStations = (ctx: CanvasRenderingContext2D, state: GameState, geometry: BoardGeometry) => {
  for (const station of state.stations) {
    const center = cellCenter(station, geometry);
    const radius = geometry.cellSize * 0.3;
    const color = stationCssColor[station.color];

    if (station.waiting.length >= STATION_CAPACITY) {
      ctx.fillStyle = "rgba(214, 69, 69, 0.18)";
      ctx.beginPath();
      ctx.arc(center.x, center.y, radius * 1.75, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = color;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = Math.max(3, geometry.cellSize * 0.08);
    ctx.beginPath();
    ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#10232a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(center.x, center.y, radius * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    const queueX = center.x + radius * 1.25;
    const queueY = center.y - radius * 0.9;
    station.waiting.slice(0, STATION_CAPACITY + 1).forEach((passenger, index) => {
      const dotX = queueX + (index % 3) * geometry.cellSize * 0.13;
      const dotY = queueY + Math.floor(index / 3) * geometry.cellSize * 0.13;
      ctx.fillStyle = stationCssColor[passenger.destinationColor];
      ctx.beginPath();
      ctx.arc(dotX, dotY, Math.max(3, geometry.cellSize * 0.045), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    if (station.waiting.length > STATION_CAPACITY + 1) {
      ctx.fillStyle = "#991b1b";
      ctx.font = `700 ${Math.max(10, geometry.cellSize * 0.16)}px Inter, system-ui`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`+${station.waiting.length - STATION_CAPACITY - 1}`, queueX, queueY + geometry.cellSize * 0.36);
    }
  }
};

const drawTrains = (ctx: CanvasRenderingContext2D, state: GameState, geometry: BoardGeometry) => {
  state.trains.forEach((train, index) => {
    const position = getTrainPosition(state, train);
    const center = cellCenter({ x: position.x, y: position.y }, geometry);
    const selected = train.id === state.selectedTrainId;
    const radius = geometry.cellSize * (selected ? 0.21 : 0.18);

    ctx.fillStyle = train.validRoute ? "#101820" : "#9a3412";
    ctx.strokeStyle = selected ? "#f97316" : "#ffffff";
    ctx.lineWidth = Math.max(2, geometry.cellSize * 0.055);
    ctx.beginPath();
    ctx.roundRect(center.x - radius, center.y - radius, radius * 2, radius * 2, radius * 0.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = `800 ${Math.max(10, geometry.cellSize * 0.18)}px Inter, system-ui`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(index + 1), center.x, center.y - radius * 0.12);

    ctx.font = `700 ${Math.max(8, geometry.cellSize * 0.13)}px Inter, system-ui`;
    ctx.fillText(`${train.passengers.length}/${TRAIN_CAPACITY}`, center.x, center.y + radius * 0.46);
  });
};

const drawHover = (ctx: CanvasRenderingContext2D, hover: Cell | undefined, geometry: BoardGeometry) => {
  if (!hover) return;
  ctx.fillStyle = "rgba(15, 118, 110, 0.12)";
  ctx.strokeStyle = "rgba(15, 118, 110, 0.6)";
  ctx.lineWidth = 2;
  ctx.fillRect(
    geometry.offsetX + hover.x * geometry.cellSize,
    geometry.offsetY + hover.y * geometry.cellSize,
    geometry.cellSize,
    geometry.cellSize,
  );
  ctx.strokeRect(
    geometry.offsetX + hover.x * geometry.cellSize,
    geometry.offsetY + hover.y * geometry.cellSize,
    geometry.cellSize,
    geometry.cellSize,
  );
};

export function GameCanvas({ state, dispatch }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 720, height: 720 });
  const [hoverCell, setHoverCell] = useState<Cell>();
  const [dragging, setDragging] = useState(false);
  const lastCellRef = useRef<Cell | undefined>(undefined);

  const geometry = useMemo(() => getGeometry(size.width, size.height), [size]);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const observer = new ResizeObserver(([entry]) => {
      const rect = entry.contentRect;
      setSize({ width: rect.width, height: rect.height });
    });

    observer.observe(wrapper);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.floor(size.width * dpr));
    canvas.height = Math.max(1, Math.floor(size.height * dpr));
    canvas.style.width = `${size.width}px`;
    canvas.style.height = `${size.height}px`;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size.width, size.height);
    ctx.lineJoin = "round";

    drawGrid(ctx, geometry);
    drawTracks(ctx, state, geometry);
    drawRoute(ctx, state, geometry);
    drawStations(ctx, state, geometry);
    drawTrains(ctx, state, geometry);
    drawHover(ctx, hoverCell, geometry);
  }, [geometry, hoverCell, size, state]);

  const applyBuildTool = (cell: Cell) => {
    if (state.phase !== "build") return;
    if (state.selectedTool === "track") dispatch({ type: "placeTrack", cell });
    if (state.selectedTool === "erase") dispatch({ type: "eraseTrack", cell });
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const cell = screenToCell(event, canvas, geometry);
    if (!cell) return;

    canvas.setPointerCapture(event.pointerId);
    setHoverCell(cell);
    lastCellRef.current = cell;

    if (state.selectedTool === "route") {
      dispatch({ type: "boardClick", cell });
      return;
    }

    setDragging(true);
    applyBuildTool(cell);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const cell = screenToCell(event, canvas, geometry);
    setHoverCell(cell);
    if (!cell || !dragging || state.selectedTool === "route") return;

    for (const nextCell of manhattanCellsBetween(lastCellRef.current, cell)) {
      applyBuildTool(nextCell);
    }
    lastCellRef.current = cell;
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (canvas?.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    setDragging(false);
    lastCellRef.current = undefined;
  };

  return (
    <div className="canvas-wrap" ref={wrapperRef}>
      <canvas
        ref={canvasRef}
        aria-label="Linebound 10 by 10 transit board"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setHoverCell(undefined)}
        onPointerCancel={handlePointerUp}
        onPointerUp={handlePointerUp}
      />
    </div>
  );
}

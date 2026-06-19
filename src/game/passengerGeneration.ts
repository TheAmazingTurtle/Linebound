import type { GameState, Passenger, Station } from "./types";
import { nextPassengerId } from "./ids";

export const passengersToSpawn = (round: number) => {
  if (round <= 3) return 2;
  if (round <= 7) return 3;
  if (round <= 12) return 4;
  return 5;
};

const randomItem = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];

export const createPassengerForStation = (state: Pick<GameState, "stations">, origin: Station): Passenger | undefined => {
  const destinationColors = [...new Set(state.stations.map((station) => station.color))].filter(
    (color) => color !== origin.color,
  );
  if (destinationColors.length === 0) return undefined;

  return {
    id: nextPassengerId(),
    destinationColor: randomItem(destinationColors),
  };
};

export const spawnPassengers = (state: GameState, amount = passengersToSpawn(state.round)): GameState => {
  if (state.stations.length < 2 || amount <= 0) return state;

  const stations = state.stations.map((station) => ({ ...station, waiting: [...station.waiting] }));

  for (let index = 0; index < amount; index += 1) {
    const leastCrowded = [...stations].sort((a, b) => a.waiting.length - b.waiting.length);
    const pool = leastCrowded.slice(0, Math.max(2, Math.ceil(stations.length / 2)));
    const origin = randomItem(pool);
    const passenger = createPassengerForStation({ stations }, origin);
    if (passenger) origin.waiting.push(passenger);
  }

  return { ...state, stations };
};

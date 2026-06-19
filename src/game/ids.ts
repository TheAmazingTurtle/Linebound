let passengerCounter = 0;
let trainCounter = 1;

export const resetGeneratedIds = () => {
  passengerCounter = 0;
  trainCounter = 1;
};

export const nextPassengerId = () => {
  passengerCounter += 1;
  return `p${passengerCounter}`;
};

export const nextTrainId = () => {
  trainCounter += 1;
  return `train-${trainCounter}`;
};

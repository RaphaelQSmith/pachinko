import { useRef, useState } from 'react';

const createInitialPegs = () => {
  const pegRows = 11;
  const pegCols = 8;
  const pegSpacingX = 68;
  const pegSpacingY = 65;
  const startX = 60;
  const startY = 120;
  const pegWidth = 24;
  const sidePadding = pegWidth * 1.5;
  const pegs = [];

  for (let row = 0; row < pegRows; row += 1) {
    const xOffset = row % 2 === 0 ? 0 : pegSpacingX / 2;
    const y = startY + row * pegSpacingY;

    for (let col = 0; col < pegCols; col += 1) {
      const x = startX + xOffset + col * pegSpacingX;
      if (x < sidePadding || x > 600 - sidePadding) continue;

      const isMultiplier = (row === 2 || row === 5 || row === 8) && col % 3 === 0;
      pegs.push({
        id: `peg-${row}-${col}`,
        x,
        y,
        type: isMultiplier ? 'multiplier' : 'standard',
        damageValue: isMultiplier ? 25 : 10,
      });
    }
  }

  return pegs;
};

export function useGameState() {
  const initialBossHp = 1150;
  const [bossHp, setBossHp] = useState(initialBossHp);
  const [maxBossHp] = useState(initialBossHp);
  const [gold, setGold] = useState(50);
  const [ballsLeft, setBallsLeft] = useState(5);
  const [pegs, setPegs] = useState(() => createInitialPegs());
  const victoryPaidRef = useRef(false);

  const applyDamage = (amount) => {
    setBossHp((prev) => Math.max(0, prev - amount));
  };

  const buyPeg = (type, cost) => {
    if (type !== 'multiplier' || gold < cost) return false;

    setGold((prev) => prev - cost);

    if (type === 'multiplier') {
      setPegs((prev) => {
        if (prev.length === 0) {
          return [
            {
              id: Math.random().toString(),
              x: 300,
              y: 200,
              type: 'multiplier',
              damageValue: 30,
            },
          ];
        }

        const standardIndexes = prev
          .map((peg, idx) => (peg.type === 'standard' ? idx : -1))
          .filter((idx) => idx >= 0);

        const indexToReplace = standardIndexes.length > 0
          ? standardIndexes[Math.floor(Math.random() * standardIndexes.length)]
          : Math.floor(Math.random() * prev.length);

        return prev.map((peg, index) => {
          if (index !== indexToReplace) return peg;
          return {
            ...peg,
            type: 'multiplier',
            damageValue: 30,
          };
        });
      });

      return true;
    }

    return true;
  };

  const consumeBall = () => {
    setBallsLeft((prev) => Math.max(0, prev - 1));
  };

  const rewardMultiplierPeg = () => {
    setGold((prev) => prev + 5);
  };

  const doubleVictoryGold = () => {
    if (victoryPaidRef.current) return;
    victoryPaidRef.current = true;
    setGold((prev) => prev * 2);
  };

  const startNewGame = () => {
    victoryPaidRef.current = false;
    setBossHp(initialBossHp);
    setGold(50);
    setBallsLeft(5);
    setPegs(createInitialPegs());
  };

  const cashOut = () => {
    const amount = gold;
    setGold(0);
    return amount;
  };

  return {
    bossHp,
    maxBossHp,
    gold,
    ballsLeft,
    pegs,
    applyDamage,
    rewardMultiplierPeg,
    doubleVictoryGold,
    startNewGame,
    cashOut,
    buyPeg,
    consumeBall,
  };
}
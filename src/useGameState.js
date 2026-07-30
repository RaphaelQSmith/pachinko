import { useState } from 'react';

const createInitialPegs = () => {
  const pegRows = 7;
  const pegCols = 8;
  const pegSpacingX = 68;
  const pegSpacingY = 65;
  const startX = 60;
  const startY = 140;
  const pegs = [];

  for (let row = 0; row < pegRows; row += 1) {
    const xOffset = row % 2 === 0 ? 0 : pegSpacingX / 2;
    const y = startY + row * pegSpacingY;

    for (let col = 0; col < pegCols; col += 1) {
      const x = startX + xOffset + col * pegSpacingX;
      if (x < 30 || x > 570) continue;

      const isMultiplier = (row === 2 || row === 5) && col % 3 === 0;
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
  const [bossHp, setBossHp] = useState(1000);
  const [maxBossHp] = useState(1000);
  const [gold, setGold] = useState(50);
  const [ballsLeft, setBallsLeft] = useState(5);
  const [pegs, setPegs] = useState(() => createInitialPegs());

  const applyDamage = (amount) => {
    setBossHp((prev) => Math.max(0, prev - amount));
  };

  const buyPeg = (type, cost) => {
    if (gold < cost) return false;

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

        const indexToReplace = prev.findIndex((peg) => peg.type === 'standard');
        const replaceIndex = indexToReplace >= 0 ? indexToReplace : 0;

        return prev.map((peg, index) => {
          if (index !== replaceIndex) return peg;
          return {
            ...peg,
            type: 'multiplier',
            damageValue: 30,
          };
        });
      });

      return true;
    }

    const newPeg = {
      id: Math.random().toString(),
      x: 100 + Math.random() * 400,
      y: 150 + Math.random() * 300,
      type,
      damageValue: 10,
    };

    setPegs((prev) => [...prev, newPeg]);
    return true;
  };

  const consumeBall = () => {
    setBallsLeft((prev) => Math.max(0, prev - 1));
  };

  return { bossHp, maxBossHp, gold, ballsLeft, pegs, applyDamage, buyPeg, consumeBall };
}
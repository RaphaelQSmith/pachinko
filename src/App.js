import React, { useRef, useCallback, useEffect, useState } from 'react';
import './App.css';
import { useGameState } from './useGameState';
import { GameCanvas } from './GameCanvas';

export default function App() {
  const {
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
  } = useGameState();
  const canvasRef = useRef(null);
  const [ballsInFlight, setBallsInFlight] = useState(0);
  const [cashOutAmount, setCashOutAmount] = useState(null);
  const [gameId, setGameId] = useState(0);
  const gameStatus = bossHp === 0
    ? 'won'
    : ballsLeft === 0 && ballsInFlight === 0
      ? 'lost'
      : 'playing';

  useEffect(() => {
    if (gameStatus === 'won') {
      doubleVictoryGold();
    }
  }, [doubleVictoryGold, gameStatus]);

  const handleDropBall = () => {
    if (gameStatus !== 'playing') return;
    consumeBall();
    setBallsInFlight((prev) => prev + 1);
    if (canvasRef.current?.dropBall) {
      canvasRef.current.dropBall();
    }
  };

  const handleBallBottom = useCallback(() => {
    setBallsInFlight((prev) => Math.max(0, prev - 1));
  }, []);

  const handleHitPeg = useCallback((damage, type) => {
    applyDamage(damage);
    if (type === 'multiplier') {
      rewardMultiplierPeg();
    }
  }, [applyDamage, rewardMultiplierPeg]);

  const handleNewGame = () => {
    startNewGame();
    setBallsInFlight(0);
    setCashOutAmount(null);
    setGameId((prev) => prev + 1);
  };

  const handleCashOut = () => {
    setCashOutAmount(cashOut());
  };

  return (
    <div className="app-shell">
      <div className="boss-hud card">
        <div className="boss-header">
          <span>BOSS HP</span>
          <span>{bossHp} / {maxBossHp}</span>
        </div>
        <div className="boss-bar-track">
          <div
            className="boss-bar-fill"
            style={{ width: `${(bossHp / maxBossHp) * 100}%` }}
          />
        </div>
      </div>

      {gameStatus !== 'playing' && (
        <div className={`game-status ${gameStatus}`} role="status">
          <strong>{gameStatus === 'won' ? 'VITÓRIA!' : 'FIM DE JOGO'}</strong>
          <span>
            {gameStatus === 'won' ? 'O boss foi derrotado.' : 'Você ficou sem esferas.'}
          </span>
        </div>
      )}

      {gameStatus === 'won' && (
        <div className="victory-overlay">
          <div className="victory-card card">
            <span className="victory-kicker">BOSS DEFEATED</span>
            <h1>VICTORY!!!</h1>
            <p>Your gold has been doubled.</p>
            <p className="victory-total">${cashOutAmount === null ? gold : cashOutAmount}</p>
            {cashOutAmount !== null && <p className="cashout-confirmation">Cashed out.</p>}
            <div className="victory-actions">
              <button onClick={handleNewGame} className="button button-primary">
                NEW GAME
              </button>
              <button
                onClick={handleCashOut}
                disabled={cashOutAmount !== null}
                className="button button-warning"
              >
                CASH OUT
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="game-panel">
        <div className="canvas-card card">
          <GameCanvas
            key={gameId}
            ref={canvasRef}
            pegs={pegs}
            onHitPeg={handleHitPeg}
            onBallBottom={handleBallBottom}
          />
        </div>

        <div className="control-panel card">
          <div>
            <h2>Loja de Pinos</h2>
            <p className="gold">Ouro: ${gold}</p>
            <div className="shop-buttons">
              <button onClick={() => buyPeg('multiplier', 30)} className="button button-warning">
                + Pino Multiplicador ($30)
              </button>
            </div>
          </div>

          <div className="ball-control">
            <p>Esferas: <strong>{ballsLeft}</strong></p>
            <button
              onClick={handleDropBall}
              disabled={gameStatus !== 'playing'}
              className="button button-primary"
            >
              SOLTAR ESFERA
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
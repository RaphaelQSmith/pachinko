import React, { useRef, useCallback } from 'react';
import './App.css';
import { useGameState } from './useGameState';
import { GameCanvas } from './GameCanvas';

export default function App() {
  const { bossHp, maxBossHp, gold, ballsLeft, pegs, applyDamage, buyPeg, consumeBall } = useGameState();
  const canvasRef = useRef(null);

  const handleDropBall = () => {
    if (ballsLeft <= 0) return;
    consumeBall();
    if (canvasRef.current?.dropBall) {
      canvasRef.current.dropBall();
    }
  };

  const handleHitPeg = useCallback((damage) => {
    applyDamage(damage);
  }, [applyDamage]);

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

      <div className="game-panel">
        <div className="canvas-card card">
          <GameCanvas ref={canvasRef} pegs={pegs} onHitPeg={handleHitPeg} />
        </div>

        <div className="control-panel card">
          <div>
            <h2>Loja de Pinos</h2>
            <p className="gold">Ouro: ${gold}</p>
            <div className="shop-buttons">
              <button onClick={() => buyPeg('standard', 15)} className="button button-secondary">
                + Pino Padrão ($15)
              </button>
              <button onClick={() => buyPeg('multiplier', 30)} className="button button-warning">
                + Pino Multiplicador ($30)
              </button>
            </div>
          </div>

          <div className="ball-control">
            <p>Esferas: <strong>{ballsLeft}</strong></p>
            <button
              onClick={handleDropBall}
              disabled={ballsLeft === 0}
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
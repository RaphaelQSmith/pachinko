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
  const audioContextRef = useRef(null);
  const gameStatus = bossHp === 0 && ballsInFlight === 0
    ? 'won'
    : ballsLeft === 0 && ballsInFlight === 0
      ? 'lost'
      : 'playing';

  const ensureAudioContext = () => {
    if (audioContextRef.current) return audioContextRef.current;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    audioContextRef.current = new AudioContext();
    return audioContextRef.current;
  };

  const playTone = (frequency, duration, type = 'triangle', volume = 0.16, delay = 0) => {
    const audioCtx = ensureAudioContext();
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const startTime = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, startTime);
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.04);
  };

  const playVictoryFanfare = () => {
    playTone(440, 0.3, 'triangle', 0.14, 0);
    playTone(550, 0.34, 'triangle', 0.12, 0.24);
    playTone(660, 0.38, 'triangle', 0.10, 0.52);
    playTone(880, 0.42, 'triangle', 0.08, 0.78);
  };

  const playFailTone = () => {
    const audioCtx = ensureAudioContext();
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 1.0);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 1.1);
  };

  useEffect(() => {
    if (gameStatus === 'won') {
      doubleVictoryGold();
      playVictoryFanfare();
    } else if (gameStatus === 'lost') {
      playFailTone();
    }
  }, [doubleVictoryGold, gameStatus]);

  const handleDropBall = () => {
    if (gameStatus !== 'playing' || bossHp === 0 || ballsLeft === 0) return;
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
        <div className={`end-overlay ${gameStatus}`} role="status">
          <div className={`end-card card ${gameStatus}`}>
            <span className="end-kicker">
              {gameStatus === 'won' ? 'BOSS DEFEATED' : 'GAME OVER'}
            </span>
            <h1>{gameStatus === 'won' ? 'VICTORY!!!' : 'DEFEAT'}</h1>
            <p>
              {gameStatus === 'won'
                ? 'Your gold has been doubled.'
                : 'You ran out of balls. Try again!'}
            </p>
            <p className="end-total">
              ${gameStatus === 'won' ? (cashOutAmount === null ? gold : cashOutAmount) : gold}
            </p>
            {gameStatus === 'won' && cashOutAmount !== null && (
              <p className="cashout-confirmation">Cashed out.</p>
            )}
            <div className="victory-actions">
              <button onClick={handleNewGame} className="button button-primary">
                NEW GAME
              </button>
              {gameStatus === 'won' && (
                <button
                  onClick={handleCashOut}
                  disabled={cashOutAmount !== null}
                  className="button button-warning"
                >
                  CASH OUT
                </button>
              )}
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
            <h2>Peg Shop</h2>
            <p className="gold">Gold: ${gold}</p>
            <div className="shop-buttons">
              <button onClick={() => buyPeg('multiplier', 30)} className="button button-warning">
                + Multiplier Peg ($30)
              </button>
            </div>
          </div>

          <div className="ball-control">
            <p>Balls: <strong>{ballsLeft}</strong></p>
            <button
              onClick={handleDropBall}
              disabled={gameStatus !== 'playing' || ballsLeft === 0 || bossHp === 0}
              className="button button-primary"
            >
              DROP BALL
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
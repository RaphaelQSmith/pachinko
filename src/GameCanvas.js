import React, { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import Matter from 'matter-js';

export const GameCanvas = forwardRef(({ pegs, onHitPeg }, ref) => {
  const sceneRef = useRef(null);
  const engineRef = useRef(null);
  const pegBodiesRef = useRef([]);

  useImperativeHandle(ref, () => ({
    dropBall: () => {
      const engine = engineRef.current;
      console.log('GameCanvas.dropBall called', { engine });
      if (!engine) return;

      const ball = Matter.Bodies.circle(300 + (Math.random() * 40 - 20), 30, 10, {
        restitution: 0.8,
        friction: 0.005,
        label: 'ball',
        render: { fillStyle: '#ef4444' }
      });

      Matter.Composite.add(engine.world, ball);
    }
  }), []);

  useEffect(() => {
    const { Engine, Render, Runner, Bodies, Composite, Events } = Matter;
    const container = sceneRef.current;
    if (!container) return;

    container.innerHTML = '';

    const engine = Engine.create({ gravity: { x: 0, y: 1 } });
    engineRef.current = engine;

    const render = Render.create({
      element: container,
      engine,
      options: {
        width: 600,
        height: 650,
        wireframes: false,
        background: '#0f172a'
      }
    });

    const runner = Runner.create();
    Render.run(render);
    Runner.run(runner, engine);

    const staticOpts = { isStatic: true, restitution: 0.8 };
    const walls = [
      Bodies.rectangle(300, 660, 600, 20, staticOpts),
      Bodies.rectangle(-10, 325, 20, 650, staticOpts),
      Bodies.rectangle(610, 325, 20, 650, staticOpts),
    ];
    Composite.add(engine.world, walls);

    const collisionHandler = (event) => {
      event.pairs.forEach((pair) => {
        const { bodyA, bodyB } = pair;
        const labels = [bodyA.label, bodyB.label];
        const pegLabel = labels.find((l) => l && l.startsWith('peg_'));

        if (pegLabel) {
          const [, , damageStr] = pegLabel.split('_');
          onHitPeg(parseInt(damageStr, 10));
        }
      });
    };

    Events.on(engine, 'collisionStart', collisionHandler);

    return () => {
      Events.off(engine, 'collisionStart', collisionHandler);
      Render.stop(render);
      Runner.stop(runner);
      Composite.clear(engine.world, false);
      Engine.clear(engine);
      if (render.canvas) {
        render.canvas.remove();
      }
      if (container) {
        container.innerHTML = '';
      }
      engineRef.current = null;
      pegBodiesRef.current = [];
    };
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    const { Bodies, Composite } = Matter;

    pegBodiesRef.current.forEach((body) => {
      Composite.remove(engine.world, body, true);
    });
    pegBodiesRef.current = [];

    const newPegBodies = pegs.map((peg) => {
      const color = peg.type === 'multiplier' ? '#eab308' : '#3b82f6';
      const body = Bodies.circle(peg.x, peg.y, 12, {
        isStatic: true,
        restitution: 0.9,
        label: `peg_${peg.type}_${peg.damageValue}`,
        render: { fillStyle: color }
      });
      Composite.add(engine.world, body);
      return body;
    });

    pegBodiesRef.current = newPegBodies;
  }, [pegs]);

  return <div ref={sceneRef} className="game-canvas" />;
});
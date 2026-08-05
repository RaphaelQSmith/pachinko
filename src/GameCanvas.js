import React, { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import Matter from 'matter-js';

export const GameCanvas = forwardRef(({ pegs, onHitPeg, onBallBottom }, ref) => {
  const sceneRef = useRef(null);
  const engineRef = useRef(null);
  const pegBodiesRef = useRef([]);
  const onHitPegRef = useRef(onHitPeg);
  const onBallBottomRef = useRef(onBallBottom);

  useEffect(() => {
    onHitPegRef.current = onHitPeg;
  }, [onHitPeg]);

  useEffect(() => {
    onBallBottomRef.current = onBallBottom;
  }, [onBallBottom]);

  useImperativeHandle(ref, () => ({
    dropBall: () => {
      const engine = engineRef.current;
      if (!engine) return;

      const ball = Matter.Bodies.circle(300 + (Math.random() * 40 - 20), 30, 10, {
        restitution: 0.9,
        friction: 0,
        frictionStatic: 0,
        frictionAir: 0.002,
        density: 0.002,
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
        height: 900,
        wireframes: false,
        background: '#0f172a'
      }
    });

    const runner = Runner.create();
    Render.run(render);
    Runner.run(runner, engine);

    const staticOpts = { isStatic: true, restitution: 0.8 };
    const portalWidth = 150;
    const portalCenterX = 300;
    const portalTop = 875;
    const walls = [
      Bodies.rectangle(120, 910, 240, 20, staticOpts),
      Bodies.rectangle(480, 910, 240, 20, staticOpts),
      Bodies.rectangle(-10, 450, 20, 900, staticOpts),
      Bodies.rectangle(610, 450, 20, 900, staticOpts),
      Bodies.rectangle(235, 887, 10, 46, {
        ...staticOpts,
        render: { fillStyle: '#f59e0b' }
      }),
      Bodies.rectangle(365, 887, 10, 46, {
        ...staticOpts,
        render: { fillStyle: '#f59e0b' }
      }),
    ];
    Composite.add(engine.world, walls);

    const portal = Bodies.rectangle(portalCenterX, 900, portalWidth, 20, {
      isStatic: true,
      isSensor: true,
      label: 'portal',
      render: { fillStyle: '#a855f7', strokeStyle: '#e879f9', lineWidth: 3 }
    });
    Composite.add(engine.world, portal);

    const teleportHandler = () => {
      engine.world.bodies.forEach((body) => {
        if (body.label !== 'ball') return;

        const enteredPortal =
          body.position.y >= portalTop &&
          body.position.x > portalCenterX - portalWidth / 2 + 10 &&
          body.position.x < portalCenterX + portalWidth / 2 - 10;

        if (enteredPortal) {
          Matter.Body.setPosition(body, {
            x: portalCenterX + (Math.random() * 40 - 20),
            y: 30,
          });
          Matter.Body.setVelocity(body, { x: 0, y: 0 });
          Matter.Body.setAngularVelocity(body, 0);
          return;
        }

        if (body.position.y >= 890 && !body.plugin.bottomReached) {
          body.plugin.bottomReached = true;
          onBallBottomRef.current?.();
          Composite.remove(engine.world, body, true);
        }
      });
    };

    Events.on(engine, 'beforeUpdate', teleportHandler);

    const collisionHandler = (event) => {
      event.pairs.forEach((pair) => {
        const { bodyA, bodyB } = pair;
        const labels = [bodyA.label, bodyB.label];
        const pegLabel = labels.find((l) => l && l.startsWith('peg_'));
        const ballBody = [bodyA, bodyB].find((body) => body.label === 'ball');

        if (pegLabel) {
          const [, type, damageStr] = pegLabel.split('_');
          onHitPegRef.current(parseInt(damageStr, 10), type);
        }

        if (pegLabel && ballBody) {
          const ballVelocity = ballBody.velocity;
          if (Math.abs(ballVelocity.y) < 0.5 && Math.abs(ballVelocity.x) < 0.5) {
            Matter.Body.applyForce(ballBody, ballBody.position, {
              x: (Math.random() * 0.02) - 0.01,
              y: -0.02
            });
          }
        }
      });
    };

    Events.on(engine, 'collisionStart', collisionHandler);

    return () => {
      Events.off(engine, 'collisionStart', collisionHandler);
      Events.off(engine, 'beforeUpdate', teleportHandler);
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
      const color = peg.type === 'multiplier' ? '#d1d5db' : '#4b5563';
      const body = Bodies.circle(peg.x, peg.y, 12, {
        isStatic: true,
        restitution: 0.8,
        friction: 0.1,
        label: `peg_${peg.type}_${peg.damageValue}`,
        render: { fillStyle: color, strokeStyle: '#1f2937', lineWidth: 2 }
      });
      Composite.add(engine.world, body);
      return body;
    });

    pegBodiesRef.current = newPegBodies;
  }, [pegs]);

  return <div ref={sceneRef} className="game-canvas" />;
});
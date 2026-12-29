export const PHYSICS_CONFIG = {
  gravity: 1350,
  maxFallSpeed: 760,
  moveSpeed: 265,
  jumpVelocity: -545,
  coyoteTime: 0.11,
  jumpBufferTime: 0.12,
  worldWidth: 800,
  worldHeight: 450,
};

export function aabbOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

export function resolvePlatformCollisions(entity, platforms, gates = []) {
  entity.onGround = false;

  // Yatay eksen
  entity.x += entity.vx * entity.dt;
  if (entity.x < 0) {
    entity.x = 0;
    entity.vx = 0;
  }
  if (entity.x + entity.w > PHYSICS_CONFIG.worldWidth) {
    entity.x = PHYSICS_CONFIG.worldWidth - entity.w;
    entity.vx = 0;
  }

  const solids = [...platforms, ...gates.filter((g) => !g.open)];

  for (const p of solids) {
    if (aabbOverlap(entity, p)) {
      if (entity.vx > 0) {
        entity.x = p.x - entity.w;
        entity.vx = 0;
      } else if (entity.vx < 0) {
        entity.x = p.x + p.w;
        entity.vx = 0;
      }
    }
  }

  // Dikey eksen
  entity.y += entity.vy * entity.dt;

  for (const p of solids) {
    if (aabbOverlap(entity, p)) {
      if (entity.vy > 0) {
        entity.y = p.y - entity.h;
        entity.vy = 0;
        entity.onGround = true;
      } else if (entity.vy < 0) {
        entity.y = p.y + p.h;
        entity.vy = 0;
      }
    }
  }

  if (entity.y > PHYSICS_CONFIG.worldHeight + 80) {
    entity.fellOut = true;
  }
}
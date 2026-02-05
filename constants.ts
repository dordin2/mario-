import { Entity, EntityType } from './types';

// Physics
export const GRAVITY = 0.5;
export const FRICTION = 0.8;
export const MOVE_ACCEL = 0.5;
export const MAX_SPEED = 6;
export const JUMP_FORCE = -14;
export const BOUNCE_FORCE = -8;

// Dimensions
export const TILE_SIZE = 40;
export const PLAYER_WIDTH = 32;
export const PLAYER_HEIGHT = 40;

// Level Generation
export const INITIAL_LEVEL: Entity[] = [
  // Ground
  ...Array.from({ length: 100 }, (_, i) => ({
    id: `ground-${i}`,
    type: EntityType.GROUND,
    pos: { x: i * TILE_SIZE, y: 500 },
    size: { x: TILE_SIZE, y: TILE_SIZE },
  })),
  // Removing some ground for a pit
  ...Array.from({ length: 3 }, (_, i) => ({
    id: `pit-wall-${i}`,
    type: EntityType.GROUND,
    pos: { x: (30 + i) * TILE_SIZE, y: 600 }, // Below screen
    size: { x: TILE_SIZE, y: TILE_SIZE },
  })),

  // Pipe
  { id: 'pipe1', type: EntityType.PIPE, pos: { x: 400, y: 420 }, size: { x: 60, y: 80 } },
  { id: 'pipe2', type: EntityType.PIPE, pos: { x: 900, y: 380 }, size: { x: 60, y: 120 } },
  
  // Platforms / Bricks
  { id: 'brick1', type: EntityType.BRICK, pos: { x: 600, y: 350 }, size: { x: TILE_SIZE, y: TILE_SIZE } },
  { id: 'brick2', type: EntityType.BRICK, pos: { x: 640, y: 350 }, size: { x: TILE_SIZE, y: TILE_SIZE } },
  { id: 'brick3', type: EntityType.BRICK, pos: { x: 680, y: 350 }, size: { x: TILE_SIZE, y: TILE_SIZE } },
  { id: 'block1', type: EntityType.BLOCK, pos: { x: 640, y: 200 }, size: { x: TILE_SIZE, y: TILE_SIZE } },

  // Stairs
  { id: 'stair1', type: EntityType.BLOCK, pos: { x: 1300, y: 460 }, size: { x: TILE_SIZE, y: TILE_SIZE } },
  { id: 'stair2', type: EntityType.BLOCK, pos: { x: 1340, y: 420 }, size: { x: TILE_SIZE, y: TILE_SIZE } },
  { id: 'stair3', type: EntityType.BLOCK, pos: { x: 1380, y: 380 }, size: { x: TILE_SIZE, y: TILE_SIZE } },

  // Enemies
  { id: 'goomba1', type: EntityType.GOOMBA, pos: { x: 700, y: 460 }, size: { x: TILE_SIZE, y: TILE_SIZE }, vel: { x: -2, y: 0 } },
  { id: 'goomba2', type: EntityType.GOOMBA, pos: { x: 1100, y: 460 }, size: { x: TILE_SIZE, y: TILE_SIZE }, vel: { x: 2, y: 0 } },

  // Coins
  { id: 'coin1', type: EntityType.COIN, pos: { x: 600, y: 300 }, size: { x: 20, y: 20 } },
  { id: 'coin2', type: EntityType.COIN, pos: { x: 640, y: 300 }, size: { x: 20, y: 20 } },
  { id: 'coin3', type: EntityType.COIN, pos: { x: 680, y: 300 }, size: { x: 20, y: 20 } },
  
  // Flag
  { id: 'flagpole', type: EntityType.FLAGPOLE, pos: { x: 1800, y: 200 }, size: { x: 10, y: 300 } },

  // Clouds
  { id: 'cloud1', type: EntityType.DECORATION_CLOUD, pos: { x: 100, y: 100 }, size: { x: 100, y: 50 } },
  { id: 'cloud2', type: EntityType.DECORATION_CLOUD, pos: { x: 500, y: 150 }, size: { x: 120, y: 60 } },
  { id: 'cloud3', type: EntityType.DECORATION_CLOUD, pos: { x: 900, y: 80 }, size: { x: 100, y: 50 } },
];

// Clean up the pit gap
const pitStart = 28;
const pitEnd = 32;
export const LEVEL_1 = INITIAL_LEVEL.filter(e => {
  if (e.type !== EntityType.GROUND) return true;
  const idx = parseInt(e.id.split('-')[1]);
  return idx < pitStart || idx > pitEnd;
});
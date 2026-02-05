export interface Vector {
  x: number;
  y: number;
}

export enum EntityType {
  PLAYER = 'PLAYER',
  GROUND = 'GROUND',
  BRICK = 'BRICK',
  BLOCK = 'BLOCK', // ? block
  PIPE = 'PIPE',
  GOOMBA = 'GOOMBA',
  COIN = 'COIN',
  FLAGPOLE = 'FLAGPOLE',
  DECORATION_CLOUD = 'DECORATION_CLOUD',
  DECORATION_BUSH = 'DECORATION_BUSH'
}

export interface Entity {
  id: string;
  type: EntityType;
  pos: Vector;
  size: Vector;
  vel?: Vector;
  color?: string;
  isDead?: boolean;
  flipped?: boolean; // For sprite direction
}

export interface GameState {
  player: Entity;
  entities: Entity[];
  score: number;
  lives: number;
  gameOver: boolean;
  gameWon: boolean;
  cameraX: number;
  time: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  run: boolean;
}
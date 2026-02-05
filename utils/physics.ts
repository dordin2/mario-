import { Entity, Vector } from '../types';

export const checkCollision = (rect1: Entity, rect2: Entity): boolean => {
  return (
    rect1.pos.x < rect2.pos.x + rect2.size.x &&
    rect1.pos.x + rect1.size.x > rect2.pos.x &&
    rect1.pos.y < rect2.pos.y + rect2.size.y &&
    rect1.pos.y + rect1.size.y > rect2.pos.y
  );
};

export const resolveCollision = (player: Entity, obstacle: Entity, prevPos: Vector): { collided: boolean, side: 'top' | 'bottom' | 'left' | 'right' | null } => {
  if (!checkCollision(player, obstacle)) return { collided: false, side: null };

  const dx = (player.pos.x + player.size.x / 2) - (obstacle.pos.x + obstacle.size.x / 2);
  const dy = (player.pos.y + player.size.y / 2) - (obstacle.pos.y + obstacle.size.y / 2);
  
  const width = (player.size.x + obstacle.size.x) / 2;
  const height = (player.size.y + obstacle.size.y) / 2;
  
  const crossWidth = width * dy;
  const crossHeight = height * dx;

  let side: 'top' | 'bottom' | 'left' | 'right' | null = null;

  if (Math.abs(dx) <= width && Math.abs(dy) <= height) {
    if (crossWidth > crossHeight) {
      if (crossWidth > -crossHeight) {
        side = 'bottom';
      } else {
        side = 'left';
      }
    } else {
      if (crossWidth > -crossHeight) {
        side = 'right';
      } else {
        side = 'top';
      }
    }
  }

  return { collided: true, side };
};
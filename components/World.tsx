import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Entity, EntityType, GameState, InputState } from '../types';
import { GRAVITY, FRICTION, MAX_SPEED, JUMP_FORCE, LEVEL_1, PLAYER_WIDTH, PLAYER_HEIGHT, MOVE_ACCEL, BOUNCE_FORCE } from '../constants';
import { useGameLoop } from './GameLoop';
import { checkCollision, resolveCollision } from '../utils/physics';

interface WorldProps {
  onGameOver: (score: number, win: boolean) => void;
  audioSrc: string | null;
}

const World: React.FC<WorldProps> = ({ onGameOver, audioSrc }) => {
  // Game State
  const [gameState, setGameState] = useState<GameState>({
    player: {
      id: 'mario',
      type: EntityType.PLAYER,
      pos: { x: 100, y: 100 },
      size: { x: PLAYER_WIDTH, y: PLAYER_HEIGHT },
      vel: { x: 0, y: 0 },
      flipped: false,
    },
    entities: JSON.parse(JSON.stringify(LEVEL_1)), // Deep copy
    score: 0,
    lives: 3,
    gameOver: false,
    gameWon: false,
    cameraX: 0,
    time: 0
  });

  const [isMuted, setIsMuted] = useState(false);
  const inputRef = useRef<InputState>({ left: false, right: false, up: false, run: false });
  const audioRef = useRef<HTMLAudioElement>(null);

  // Audio Control - Robust handling for Autoplay policies
  useEffect(() => {
    const audio = audioRef.current;
    if (audio && audioSrc) {
      audio.volume = 0.5;
      const playPromise = audio.play();
      
      if (playPromise !== undefined) {
        playPromise.catch(error => {
          console.warn("Autoplay prevented by browser. User interaction required.", error);
          // We keep isMuted false, but the browser paused it. 
          // The user can click the button to resume.
        });
      }
    }
  }, [audioSrc]);

  const toggleAudio = () => {
    const audio = audioRef.current;
    if (audio) {
      if (audio.paused || isMuted) {
        audio.muted = false;
        audio.play().catch(e => console.error(e));
        setIsMuted(false);
      } else {
        audio.pause();
        setIsMuted(true);
      }
    }
  };

  // Input Handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'ArrowLeft': inputRef.current.left = true; break;
        case 'ArrowRight': inputRef.current.right = true; break;
        case 'Space': 
        case 'ArrowUp': 
          inputRef.current.up = true; break;
        case 'ShiftLeft': inputRef.current.run = true; break;
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'ArrowLeft': inputRef.current.left = false; break;
        case 'ArrowRight': inputRef.current.right = false; break;
        case 'Space': 
        case 'ArrowUp': 
          inputRef.current.up = false; break;
        case 'ShiftLeft': inputRef.current.run = false; break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Game Loop
  const update = useCallback((deltaTime: number) => {
    setGameState(prev => {
      if (prev.gameOver || prev.gameWon) return prev;

      const player = { ...prev.player, vel: { ...(prev.player.vel || { x: 0, y: 0 }) } };
      let newEntities = [...prev.entities];
      let newScore = prev.score;
      let gameWon = false;
      let gameOver = false;

      // --- Player Physics ---
      
      // Horizontal Movement
      if (inputRef.current.left) {
        player.vel.x -= MOVE_ACCEL;
        player.flipped = true;
      }
      if (inputRef.current.right) {
        player.vel.x += MOVE_ACCEL;
        player.flipped = false;
      }

      // Friction
      player.vel.x *= FRICTION;

      // Max Speed
      player.vel.x = Math.max(Math.min(player.vel.x, MAX_SPEED), -MAX_SPEED);

      // Apply Horizontal Velocity
      player.pos.x += player.vel.x;

      // --- Horizontal Collisions ---
      const solids = newEntities.filter(e => 
        e.type === EntityType.GROUND || 
        e.type === EntityType.BRICK || 
        e.type === EntityType.BLOCK || 
        e.type === EntityType.PIPE
      );

      for (const solid of solids) {
        const { collided, side } = resolveCollision(player, solid, { x: player.pos.x - player.vel.x, y: player.pos.y });
        if (collided) {
          if (side === 'left') {
             player.pos.x = solid.pos.x - player.size.x - 0.1;
             player.vel.x = 0;
          } else if (side === 'right') {
             player.pos.x = solid.pos.x + solid.size.x + 0.1;
             player.vel.x = 0;
          }
        }
      }

      // --- Vertical Physics ---
      player.vel.y += GRAVITY;
      player.pos.y += player.vel.y;

      // --- Vertical Collisions ---
      let isGrounded = false;
      for (const solid of solids) {
         // Re-check simple overlap first to optimize
         if (checkCollision(player, solid)) {
            // Determine strictly vertical relative position based on previous frame logic implies
            // If we are moving down and player bottom is near solid top
            if (player.vel.y > 0 && player.pos.y + player.size.y <= solid.pos.y + solid.size.y) {
               player.pos.y = solid.pos.y - player.size.y;
               player.vel.y = 0;
               isGrounded = true;
            } 
            // Hitting head
            else if (player.vel.y < 0 && player.pos.y >= solid.pos.y) {
               player.pos.y = solid.pos.y + solid.size.y;
               player.vel.y = 0;
            }
         }
      }

      // Jumping
      if (inputRef.current.up && isGrounded) {
        player.vel.y = JUMP_FORCE;
        // Simple jump sound effect could go here
      }

      // --- Entity Interaction ---
      const activeEntities: Entity[] = [];
      
      for (let i = 0; i < newEntities.length; i++) {
        let entity = { ...newEntities[i], vel: { ...(newEntities[i].vel || {x:0,y:0}) } };
        
        if (entity.isDead) continue; // Skip dead entities (removed later)

        // Enemy Logic
        if (entity.type === EntityType.GOOMBA) {
          // Simple patrol
          entity.pos.x += entity.vel.x;
          entity.vel.y += GRAVITY;
          entity.pos.y += entity.vel.y;

          // Enemy Environment Collision
          let enemyGrounded = false;
          for (const solid of solids) {
             if (solid.id === entity.id) continue;
             if (checkCollision(entity, solid)) {
               // Vertical
               if (entity.vel.y > 0 && entity.pos.y + entity.size.y <= solid.pos.y + solid.size.y + 10) {
                 entity.pos.y = solid.pos.y - entity.size.y;
                 entity.vel.y = 0;
                 enemyGrounded = true;
               } 
               // Horizontal turn around
               else {
                 entity.vel.x *= -1;
               }
             }
          }
          if (entity.pos.y > 800) entity.isDead = true; // Fell in pit

          // Player vs Goomba
          if (checkCollision(player, entity)) {
             const hitFromAbove = player.vel.y > 0 && player.pos.y + player.size.y - player.vel.y <= entity.pos.y + entity.size.y * 0.5;
             
             if (hitFromAbove) {
               // Stomp
               entity.isDead = true;
               player.vel.y = BOUNCE_FORCE;
               newScore += 100;
             } else {
               // Player die
               gameOver = true;
             }
          }
        }

        // Coin Logic
        if (entity.type === EntityType.COIN) {
          if (checkCollision(player, entity)) {
            entity.isDead = true;
            newScore += 50;
          }
        }

        // Flag Logic
        if (entity.type === EntityType.FLAGPOLE) {
          if (checkCollision(player, entity)) {
            gameWon = true;
          }
        }

        if (!entity.isDead) {
          activeEntities.push(entity);
        }
      }

      // Pit Death
      if (player.pos.y > 800) {
        gameOver = true;
      }

      if (gameOver) {
        onGameOver(newScore, false);
      } else if (gameWon) {
        onGameOver(newScore, true);
      }

      // Camera Follow
      let targetCamX = player.pos.x - 300;
      if (targetCamX < 0) targetCamX = 0;
      if (targetCamX > 1000) targetCamX = Math.min(targetCamX, 1000); // Level clamp

      return {
        ...prev,
        player,
        entities: activeEntities,
        score: newScore,
        gameOver,
        gameWon,
        cameraX: targetCamX + (targetCamX - prev.cameraX) * 0.1 // Smooth lerp
      };
    });
  }, [onGameOver]);

  useGameLoop(update);

  // --- Rendering Helpers ---

  const renderEntity = (e: Entity) => {
    let styleClass = "";
    let content = null;
    let style: React.CSSProperties = {
      left: e.pos.x,
      top: e.pos.y,
      width: e.size.x,
      height: e.size.y,
    };

    switch (e.type) {
      case EntityType.GROUND:
        styleClass = "bg-green-700 border-t-4 border-green-500 rounded-sm";
        break;
      case EntityType.BRICK:
        styleClass = "bg-amber-700 border-2 border-amber-900 shadow-inner";
        content = <div className="w-full h-full opacity-20 bg-[radial-gradient(circle,_transparent_20%,_#000_20%)] bg-[length:10px_10px]"></div>;
        break;
      case EntityType.BLOCK:
        styleClass = "bg-yellow-600 border-4 border-yellow-800 shadow-lg flex items-center justify-center font-bold text-yellow-900";
        content = "?";
        break;
      case EntityType.PIPE:
        styleClass = "bg-gradient-to-r from-green-500 via-green-400 to-green-600 border-2 border-green-800";
        // Pipe top visual
        content = <div className="absolute -top-6 left-[-4px] w-[calc(100%+8px)] h-6 bg-green-500 border-2 border-green-800"></div>;
        break;
      case EntityType.GOOMBA:
        styleClass = "bg-amber-800 rounded-b-lg rounded-t-xl animate-bounce-slight";
        content = (
          <div className="relative w-full h-full">
            <div className="absolute top-1/4 left-1 w-2 h-2 bg-white rounded-full"><div className="absolute right-0 top-1 w-1 h-1 bg-black rounded-full"></div></div>
            <div className="absolute top-1/4 right-1 w-2 h-2 bg-white rounded-full"><div className="absolute left-0 top-1 w-1 h-1 bg-black rounded-full"></div></div>
            <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-4 h-1 bg-black/50 rounded-full"></div>
            {/* Feet */}
            <div className={`absolute -bottom-1 -left-1 w-3 h-3 bg-black rounded-full ${gameState.time % 20 < 10 ? 'opacity-100' : 'opacity-0'}`}></div>
            <div className={`absolute -bottom-1 -right-1 w-3 h-3 bg-black rounded-full ${gameState.time % 20 >= 10 ? 'opacity-100' : 'opacity-0'}`}></div>
          </div>
        );
        break;
      case EntityType.COIN:
        styleClass = "bg-yellow-400 rounded-full border-4 border-yellow-200 shadow-[0_0_10px_rgba(255,255,0,0.8)] animate-pulse";
        style.transform = "scaleX(0.7)";
        content = <div className="w-full h-full flex items-center justify-center text-[10px] text-yellow-700 font-bold">$</div>;
        break;
      case EntityType.FLAGPOLE:
        styleClass = "bg-green-800 w-2";
        content = (
          <>
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-green-400"></div>
            <div className="absolute top-4 right-0 w-8 h-6 bg-red-600 border-l-2 border-red-800 animate-pulse origin-left skew-y-6"></div>
          </>
        );
        break;
       case EntityType.DECORATION_CLOUD:
          styleClass = "bg-white/80 rounded-full blur-sm";
          break;
    }

    return (
      <div key={e.id} className={`absolute ${styleClass}`} style={style}>
        {content}
      </div>
    );
  };

  return (
    <div className="w-full h-screen bg-sky-300 relative overflow-hidden font-press-start">
      {/* Declarative Audio Player */}
      {audioSrc && <audio ref={audioRef} src={audioSrc} loop autoPlay />}

      {/* HUD */}
      <div className="absolute top-4 left-4 z-50 flex gap-8 text-white text-xl drop-shadow-[2px_2px_0_rgba(0,0,0,1)] font-bold">
        <div>SCORE <br/> {gameState.score.toString().padStart(6, '0')}</div>
        <div>WORLD <br/> 1-1</div>
        <div>TIME <br/> 999</div>
      </div>

      {/* Audio Control Button */}
      {audioSrc && (
        <button 
          onClick={toggleAudio}
          className="absolute top-4 right-4 z-50 p-2 bg-black/50 hover:bg-black/70 rounded text-white border-2 border-white/30"
          title={isMuted ? "Unmute" : "Mute"}
        >
          {isMuted ? "🔇 OFF" : "🔊 ON"}
        </button>
      )}

      {/* World Container (Camera) */}
      <div 
        className="absolute top-0 left-0 w-full h-full transition-transform duration-75 ease-linear will-change-transform"
        style={{ transform: `translate3d(-${gameState.cameraX}px, 0, 0)` }}
      >
        {/* Scenery */}
        {gameState.entities.filter(e => e.type.startsWith('DECORATION')).map(renderEntity)}

        {/* Dynamic Entities */}
        {gameState.entities.filter(e => !e.type.startsWith('DECORATION')).map(renderEntity)}

        {/* Player */}
        <div 
          className="absolute transition-transform duration-75"
          style={{ 
            left: gameState.player.pos.x, 
            top: gameState.player.pos.y,
            width: gameState.player.size.x,
            height: gameState.player.size.y,
          }}
        >
          {/* Mario Sprite Body */}
          <div className={`w-full h-full relative ${gameState.player.flipped ? '-scale-x-100' : ''}`}>
             <div className="absolute bottom-0 w-full h-4/5 bg-red-600 rounded-sm"></div> {/* Shirt */}
             <div className="absolute bottom-0 w-full h-2/5 bg-blue-700 rounded-b-sm border-t-2 border-blue-900"></div> {/* Pants */}
             <div className="absolute top-0 w-full h-2/5 bg-amber-200 rounded-sm border-b-2 border-red-700"></div> {/* Face */}
             <div className="absolute -top-1 w-[110%] -left-[5%] h-2/5 bg-red-600 rounded-t-lg z-10"></div> {/* Hat */}
             <div className="absolute top-2 right-0 w-2 h-1 bg-black rounded-full z-20"></div> {/* Mustache */}
             {/* Arm Animation */}
             <div className={`absolute top-1/2 -left-2 w-3 h-3 bg-red-600 rounded-full ${inputRef.current.left || inputRef.current.right ? 'animate-spin' : ''}`}></div>
          </div>
        </div>

      </div>

      {/* Game Over / Win Overlay */}
      {(gameState.gameOver || gameState.gameWon) && (
        <div className="absolute inset-0 bg-black/70 z-50 flex items-center justify-center">
            <div className="text-center text-white">
                <h1 className="text-4xl mb-4">{gameState.gameWon ? "COURSE CLEAR!" : "GAME OVER"}</h1>
                <p className="text-xl mb-8">Score: {gameState.score}</p>
                <button 
                  onClick={() => window.location.reload()}
                  className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded border-b-4 border-red-800 active:border-b-0 active:translate-y-1"
                >
                  TRY AGAIN
                </button>
            </div>
        </div>
      )}
    </div>
  );
};

export default World;
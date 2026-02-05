import React, { useState, ChangeEvent } from 'react';
import World from './components/World';
import { EntityType } from './types';

const App: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioSrc, setAudioSrc] = useState<string | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setAudioSrc(url);
    }
  };

  const startGame = () => {
    setIsPlaying(true);
  };

  if (isPlaying) {
    return <World onGameOver={(score, win) => console.log(win, score)} audioSrc={audioSrc} />;
  }

  return (
    <div className="w-full h-screen bg-sky-800 flex flex-col items-center justify-center font-press-start text-white p-4">
      <div className="max-w-md w-full text-center space-y-8">
        
        {/* Title Logo */}
        <div className="relative inline-block mb-8">
          <h1 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-b from-red-500 to-red-800 drop-shadow-[4px_4px_0_#000]">
            REACT<br/>MARIO
          </h1>
          <div className="absolute -right-8 -top-8 animate-bounce">
            <div className="w-8 h-8 bg-yellow-400 border-4 border-yellow-700 rounded shadow-lg text-black font-bold flex items-center justify-center text-xs">?</div>
          </div>
        </div>

        <div className="bg-black/40 p-6 rounded-lg border-2 border-white/20 backdrop-blur-sm">
          <p className="mb-4 text-sm text-yellow-300">CUSTOM MUSIC SETUP</p>
          <p className="text-xs mb-4 leading-relaxed text-gray-300">
            To play with the music from the video, please upload the audio file (MP3/WAV) here.
          </p>
          
          <div className="relative mb-6">
            <input 
              type="file" 
              accept="audio/*, video/*"
              onChange={handleFileChange}
              className="block w-full text-sm text-slate-500
                file:mr-4 file:py-2 file:px-4
                file:rounded-full file:border-0
                file:text-sm file:font-semibold
                file:bg-red-50 file:text-red-700
                hover:file:bg-red-100 cursor-pointer
              "
            />
          </div>

          {audioSrc && (
             <div className="text-green-400 text-xs mb-4">✓ Music Loaded Ready to Start</div>
          )}
        </div>

        <button 
          onClick={startGame}
          className="w-full py-4 bg-green-600 hover:bg-green-500 text-white font-bold rounded-lg border-b-4 border-green-800 active:border-b-0 active:translate-y-1 transition-all text-xl shadow-xl"
        >
          START GAME
        </button>

        <div className="text-[10px] text-white/50 mt-8">
          CONTROLS: ARROW KEYS TO MOVE • SPACE TO JUMP • SHIFT TO RUN
        </div>
      </div>
    </div>
  );
};

export default App;
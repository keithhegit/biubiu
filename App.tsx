import React, { useEffect, useState } from 'react';
import { GameBoard } from './components/GameBoard';
import { ZoomTutorial } from './components/ZoomTutorial';
import React, { useEffect, useState } from 'react';
import { GameBoard } from './components/GameBoard';
import { ZoomTutorial } from './components/ZoomTutorial';
import React, { useEffect, useState } from 'react';
import { GameBoard } from './components/GameBoard';
import { ZoomTutorial } from './components/ZoomTutorial';
import { useGameStore } from './store/useGameStore';
import { playBGM, pauseBGM, toggleBGM } from './utils/bgm';
import { Music, Music2 } from 'lucide-react';

const App: React.FC = () => {
  const { level, hp, score, status, loadLevel } = useGameStore();
  const [bgmPlaying, setBGMPlaying] = useState(false);
  const [showLevelSelector, setShowLevelSelector] = useState(false);

  // Global one-time click listener to unlock audio
  useEffect(() => {
    const unlockAudio = () => {
      playBGM();
      setBGMPlaying(true);
      document.removeEventListener('click', unlockAudio);
      document.removeEventListener('touchstart', unlockAudio);
    };

    document.addEventListener('click', unlockAudio);
    document.addEventListener('touchstart', unlockAudio);

    return () => {
      document.removeEventListener('click', unlockAudio);
      document.removeEventListener('touchstart', unlockAudio);
    };
  }, []);

  // Pause BGM on game over/win
  useEffect(() => {
    if (status !== 'playing') {
      pauseBGM();
      setBGMPlaying(false);
    } else if (!bgmPlaying && status === 'playing') {
      // Resume if it was playing
      playBGM();
      setBGMPlaying(true);
    }
  }, [status]);

  const handleBGMToggle = () => {
    const playing = toggleBGM();
    setBGMPlaying(playing);
  };

  const handleLevelSelect = (lvl: number) => {
    loadLevel(lvl);
    setShowLevelSelector(false);
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-50">
      {/* Header */}
      <header className="flex-none h-14 bg-white border-b border-slate-200 flex items-center justify-between px-3 shadow-sm z-20">
        {/* Left: Logo & Level */}
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-lg font-bold text-slate-800 hidden sm:block">BiuBiu</h1>
          <div className="flex items-center gap-1 bg-slate-100 px-2 py-1 rounded-lg shrink-0">
            <span className="text-xs text-slate-400 font-bold">LVL</span>
            <span className="text-base font-bold text-slate-900">{level}</span>
          </div>
        </div>

        {/* Right: Controls */}
        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          {/* Hearts */}
          <div className="flex gap-0.5">
            {Array.from({ length: 3 }).map((_, i) => (
              <span key={i} className={`text-lg ${i < hp ? 'text-red-500' : 'text-slate-200'}`}>♥</span>
            ))}
          </div>

          {/* Level Selector */}
          <div className="relative">
            <button
              onClick={() => setShowLevelSelector(!showLevelSelector)}
              className="px-2 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors text-xs font-bold flex items-center gap-1 whitespace-nowrap"
            >
              <span>Map</span>
              <span className="text-[10px]">▼</span>
            </button>
            {showLevelSelector && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-xl shadow-2xl border border-slate-200 p-2 max-h-[60vh] overflow-y-auto z-50">
                <div className="grid grid-cols-5 gap-1">
                  {Array.from({ length: 50 }, (_, i) => i + 1).map(lvl => (
                    <button
                      key={lvl}
                      onClick={() => handleLevelSelect(lvl)}
                      className={`h-8 rounded-md text-xs font-bold transition-colors ${lvl === level
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-600'
                        }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* BGM Toggle */}
          <button
            onClick={handleBGMToggle}
            className="p-2 hover:bg-slate-100 rounded-full transition-colors"
          >
            {bgmPlaying ? <Music2 size={18} className="text-blue-600" /> : <Music size={18} className="text-slate-400" />}
          </button>
        </div>
      </header>

      {/* Main Game Area */}
      <main className="flex-1 relative overflow-hidden">
        <GameBoard />
      </main>

      {/* Game Over / Win Overlay */}
      {status !== 'playing' && (
        <div className="absolute inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center">
          <div className="bg-white p-8 rounded-2xl shadow-2xl text-center max-w-sm mx-4 animate-in fade-in zoom-in duration-300">
            <div className="text-6xl mb-4">
              {status === 'won' ? '🎉' : '💔'}
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">
              {status === 'won' ? 'Level Complete!' : 'Game Over'}
            </h2>
            <p className="text-slate-500 mb-6">
              {status === 'won' ? 'Great job! Ready for the next challenge?' : 'Don\'t give up! Try again.'}
            </p>
            <button
              onClick={() => {
                if (status === 'won') {
                  useGameStore.getState().nextLevel();
                } else {
                  useGameStore.getState().resetLevel();
                }
              }}
              className="w-full py-3 px-6 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold transition-colors shadow-lg shadow-blue-600/20"
            >
              {status === 'won' ? 'Next Level' : 'Try Again'}
            </button>
          </div>
        </div>
      )}

      {/* Zoom Tutorial - Show on level 2+ */}
      {level >= 2 && <ZoomTutorial />}
    </div>
  );
};

export default App;
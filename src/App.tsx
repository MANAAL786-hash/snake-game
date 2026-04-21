import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, Trophy, Music, ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';

type Point = { x: number; y: number };

const GRID_SIZE = 20;
const INITIAL_SPEED = 160;

const TRACKS = [
  { id: 1, title: 'Cybernetic Entity', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3' },
  { id: 2, title: 'Neon Grifter', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3' },
  { id: 3, title: 'Synthwave Horizon', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3' }
];

const INITIAL_SNAKE = [{ x: 10, y: 10 }];

const getRandomFoodPosition = (snake: Point[]): Point => {
  let newFood: Point;
  while (true) {
    newFood = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE)
    };
    if (!snake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
      break;
    }
  }
  return newFood;
};

export default function App() {
  // Game State
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [food, setFood] = useState<Point>({ x: 15, y: 5 });
  
  const directionRef = useRef<Point>({ x: 0, y: 0 });
  const lastDirectionRef = useRef<Point>({ x: 0, y: 0 });
  
  const [gameOver, setGameOver] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);

  // Music State
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);

  const startGame = () => {
    setSnake(INITIAL_SNAKE);
    setFood(getRandomFoodPosition(INITIAL_SNAKE));
    directionRef.current = { x: 0, y: 0 };
    lastDirectionRef.current = { x: 0, y: 0 };
    setScore(0);
    setGameOver(false);
  };

  // Keyboard Input Handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent scrolling when using arrows
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      
      if (gameOver && e.key === ' ') {
        startGame();
        return;
      }

      if (gameOver) return;

      const current = lastDirectionRef.current;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
          if (current.y !== 1) directionRef.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
        case 's':
          if (current.y !== -1) directionRef.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
        case 'a':
          if (current.x !== 1) directionRef.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
        case 'd':
          if (current.x !== -1) directionRef.current = { x: 1, y: 0 };
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver]);

  // Touch Controls
  const handleTouchControl = (dir: Point) => {
    if (gameOver) return;
    const current = lastDirectionRef.current;
    if (dir.x !== 0 && current.x === -dir.x) return;
    if (dir.y !== 0 && current.y === -dir.y) return;
    directionRef.current = dir;
  };

  // Game Loop
  useEffect(() => {
    if (gameOver) return;
    const speed = Math.max(50, INITIAL_SPEED - Math.floor(score / 50) * 10);

    const moveSnake = () => {
      const dir = directionRef.current;
      if (dir.x === 0 && dir.y === 0) return; // Not started yet

      setSnake(prev => {
        const head = prev[0];
        const newHead = { x: head.x + dir.x, y: head.y + dir.y };
        lastDirectionRef.current = dir;

        // Map boundary collision check
        if (
          newHead.x < 0 || newHead.x >= GRID_SIZE ||
          newHead.y < 0 || newHead.y >= GRID_SIZE ||
          prev.some(segment => segment.x === newHead.x && segment.y === newHead.y)
        ) {
          setGameOver(true);
          setHighScore(h => Math.max(h, score));
          return prev; // Stop moving
        }

        const newSnake = [newHead, ...prev];

        // Food collision check
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          setFood(getRandomFoodPosition(newSnake));
        } else {
          newSnake.pop(); // Remove tail if no food eaten
        }

        return newSnake;
      });
    };

    const intervalId = setInterval(moveSnake, speed);
    return () => clearInterval(intervalId);
  }, [food, gameOver, score]);

  // Audio Processing
  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(e => console.error("Audio play failed:", e));
      }
      setIsPlaying(!isPlaying);
    }
  };

  const skipTrack = (direction: 'next' | 'prev') => {
    let nextIndex = currentTrackIndex;
    if (direction === 'next') {
      nextIndex = (currentTrackIndex + 1) % TRACKS.length;
    } else {
      nextIndex = (currentTrackIndex - 1 + TRACKS.length) % TRACKS.length;
    }
    setCurrentTrackIndex(nextIndex);
    setIsPlaying(true);
  };

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.src = TRACKS[currentTrackIndex].url;
      if (isPlaying) {
        audioRef.current.play().catch(e => {
            console.error(e);
            setIsPlaying(false);
        });
      }
    }
  }, [currentTrackIndex]);

  const hasNotStarted = directionRef.current.x === 0 && directionRef.current.y === 0 && snake.length === 1 && !gameOver;

  return (
    <div className="min-h-screen app-bg text-[#e0e0e0] font-sans flex items-center justify-center p-4">
      <div className="game-container app-bg">
        
        {/* Sidebar */}
        <aside className="sidebar glass-panel flex flex-col gap-5">
           <div>
              <h2 className="neon-text-cyan text-xl m-0 font-bold">NEOSYNC</h2>
              <p className="text-xs opacity-50">PLAYER + ARCADE</p>
           </div>
           
           <div className="flex flex-col gap-2">
              {TRACKS.map((track, i) => (
                <div 
                  key={track.id} 
                  className={`playlist-item flex items-center gap-3 p-3 rounded-xl transition-colors cursor-pointer ${currentTrackIndex === i ? 'active' : ''}`}
                  onClick={() => setCurrentTrackIndex(i)}
                >
                  <div className="track-art w-10 h-10 rounded-lg" style={{ filter: `hue-rotate(${i * 90}deg)` }} />
                  <div>
                    <div className="text-sm font-semibold">{track.title}</div>
                    <div className="text-[11px] opacity-50">AI Synth Engine</div>
                  </div>
                </div>
              ))}
           </div>

           <div className="mt-auto">
             <div className="glass-panel p-4 text-center">
               <div className="text-[11px] opacity-50 mb-1">GAME CONTROLS</div>
               <div className="text-[13px]">WASD or Arrows</div>

               {/* Mobile D-Pad */}
               <div className="grid grid-cols-3 gap-2 w-32 mx-auto mt-4 opacity-80 lg:hidden">
                 <div />
                 <button className="h-8 bg-black/30 border border-[#00f3ff]/30 flex items-center justify-center text-[#00f3ff] active:bg-[#00f3ff]/30 rounded active:scale-95 transition-all outline-none" onClick={() => handleTouchControl({x: 0, y: -1})}><ArrowUp size={16} /></button>
                 <div />
                 <button className="h-8 bg-black/30 border border-[#00f3ff]/30 flex items-center justify-center text-[#00f3ff] active:bg-[#00f3ff]/30 rounded active:scale-95 transition-all outline-none" onClick={() => handleTouchControl({x: -1, y: 0})}><ArrowLeft size={16} /></button>
                 <button className="h-8 bg-black/30 border border-[#00f3ff]/30 flex items-center justify-center text-[#00f3ff] active:bg-[#00f3ff]/30 rounded active:scale-95 transition-all outline-none" onClick={() => handleTouchControl({x: 0, y: 1})}><ArrowDown size={16} /></button>
                 <button className="h-8 bg-black/30 border border-[#00f3ff]/30 flex items-center justify-center text-[#00f3ff] active:bg-[#00f3ff]/30 rounded active:scale-95 transition-all outline-none" onClick={() => handleTouchControl({x: 1, y: 0})}><ArrowRight size={16} /></button>
               </div>
             </div>
           </div>
        </aside>

        {/* Main Game Area */}
        <main className="game-window glass-panel flex flex-col items-center justify-center relative overflow-hidden">
          <div className="absolute top-5 right-5 bg-white/5 p-2 px-5 rounded-xl border border-white/10 text-center">
            <div className="text-[11px] opacity-60">SCORE</div>
            <div className="text-2xl font-bold neon-text-cyan">{score}</div>
          </div>
          <div className="absolute top-5 left-5 bg-white/5 p-2 px-5 rounded-xl border border-white/10 text-center hidden sm:block">
            <div className="text-[11px] opacity-60 flex items-center gap-1 justify-center"><Trophy size={10} /> HIGH</div>
            <div className="text-2xl font-bold neon-text-fuchsia">{highScore}</div>
          </div>

          <div className="relative snake-grid-container grid mt-10 md:mt-0" style={{ 
              gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${GRID_SIZE}, minmax(0, 1fr))`
            }}>
             <audio ref={audioRef} onEnded={() => skipTrack('next')} />

             {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
              const x = i % GRID_SIZE;
              const y = Math.floor(i / GRID_SIZE);
              const isHead = snake[0].x === x && snake[0].y === y;
              const isTail = snake.slice(1).some(s => s.x === x && s.y === y);
              const isFood = food.x === x && food.y === y;

              let cellClasses = 'w-full h-full ';
              if (isHead) cellClasses += 'snake-part z-10 relative ';
              else if (isTail) cellClasses += 'snake-part opacity-80 scale-[0.85] ';
              else if (isFood) cellClasses += 'snake-food scale-75 animate-pulse ';
              else cellClasses += 'border-[0.5px] border-white/5 '

              return <div key={i} className={cellClasses} />;
            })}

             {(gameOver || hasNotStarted) && (
              <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center z-20">
                {gameOver ? (
                  <>
                    <h2 className="text-3xl font-black neon-text-fuchsia mb-2 uppercase tracking-widest">System Failure</h2>
                    <p className="text-white/80 mb-8 tracking-wider">Final Score: {score}</p>
                  </>
                ) : (
                  <>
                    <h2 className="text-2xl font-black neon-text-cyan mb-2 tracking-widest">READY</h2>
                    <p className="text-white/60 mb-8 text-sm">Select direction to begin</p>
                  </>
                )}
                
                <button 
                  onClick={startGame}
                  className="px-8 py-3 bg-[#00f3ff]/10 border border-[#00f3ff] text-[#00f3ff] hover:bg-[#00f3ff] hover:text-black transition-all font-bold tracking-widest uppercase shadow-[0_0_15px_rgba(0,243,255,0.3)] hover:shadow-[0_0_30px_rgba(0,243,255,0.6)]"
                >
                  {gameOver ? 'Reboot' : 'Initialize'}
                </button>
              </div>
            )}
          </div>
          
          <div className="mt-8 text-center text-sm tracking-[2px] opacity-80">
            LEVEL: <span className="neon-text-fuchsia">OVERDRIVE</span>
          </div>
        </main>

        {/* Footer / Control Bar */}
        <footer className="control-bar glass-panel lg:col-span-2 flex items-center justify-between px-8 py-4 flex-wrap gap-4">
           
           <div className="flex items-center gap-4">
              <div className="track-art w-12 h-12 rounded-xl" style={{ filter: `hue-rotate(${currentTrackIndex * 90}deg)` }} />
              <div>
                <div className="font-bold">{TRACKS[currentTrackIndex].title}</div>
                <div className="text-xs opacity-50 flex items-center gap-1">
                   {isPlaying ? <Volume2 size={12} className="animate-pulse neon-text-cyan" /> : <Music size={12} />}
                   AI Radio Feed
                </div>
              </div>
           </div>

           <div className="flex flex-col items-center gap-2">
              <div className="flex items-center gap-8 text-xl">
                 <button onClick={() => skipTrack('prev')} className="hover:text-[#00f3ff] transition-colors"><SkipBack size={20} fill="currentColor" /></button>
                 <button onClick={togglePlay} className="play-btn w-12 h-12 rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition-all">
                    {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-1" />}
                 </button>
                 <button onClick={() => skipTrack('next')} className="hover:text-[#00f3ff] transition-colors"><SkipForward size={20} fill="currentColor" /></button>
              </div>
              <div className="h-1 w-64 md:w-96 bg-white/10 rounded-full overflow-hidden">
                 <div className="h-full w-[65%] bg-gradient-to-r from-[#00f3ff] to-[#ff00ff]" />
              </div>
           </div>

           <div className="flex items-center gap-5 hidden md:flex">
              <div className="text-right">
                 <div className="text-[11px] opacity-50">FPS</div>
                 <div className="neon-text-cyan font-bold">60</div>
              </div>
              <div className="text-right">
                 <div className="text-[11px] opacity-50">VOL</div>
                 <div className="neon-text-fuchsia font-bold">85%</div>
              </div>
           </div>
        </footer>

      </div>
    </div>
  );
}

import React from 'react';
import { AppState } from '../types';

interface OverlayProps {
  appState: AppState;
  handlePhotoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  toggleMusic?: () => void;
}

const Overlay: React.FC<OverlayProps> = ({ handlePhotoUpload }) => {
  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-8 z-10">
      
      {/* Header */}
      <div className="flex flex-col items-center mt-4">
        <h1 className="font-['Pinyon_Script'] text-6xl md:text-8xl metallic-text drop-shadow-lg tracking-wider">
          Merry Christmas
        </h1>
        <p className="font-['Cinzel'] text-emerald-100/70 text-sm tracking-[0.5em] mt-2 uppercase">
          Lumière Noël Experience
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-col items-end pointer-events-auto space-y-4 mb-20 md:mb-0">
        <label className="group relative cursor-pointer">
           <input 
             type="file" 
             accept="image/*" 
             multiple 
             className="hidden" 
             onChange={handlePhotoUpload}
           />
           <div className="backdrop-blur-md bg-white/5 border border-amber-400/30 text-amber-100 px-6 py-3 rounded-full 
                           font-['Playfair_Display'] hover:bg-amber-900/40 transition-all duration-500 shadow-[0_0_15px_rgba(255,215,0,0.2)]">
              + Add Memories
           </div>
           {/* Decorative shine */}
           <div className="absolute inset-0 rounded-full border border-white/10 scale-110 opacity-0 group-hover:scale-100 group-hover:opacity-100 transition-all duration-500"></div>
        </label>
      </div>

      {/* Instructions */}
      <div className="absolute bottom-4 right-4 text-right text-white/20 font-['Cinzel'] text-xs hidden md:block">
         <p>Hand Gestures Enabled</p>
         <p>Open: Chaos | Fist: Form | Pinch: Interact</p>
      </div>
    </div>
  );
};

export default Overlay;

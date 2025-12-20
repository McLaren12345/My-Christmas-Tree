import React from 'react';

interface TutorialOverlayProps {
  onClose: () => void;
}

const TutorialOverlay: React.FC<TutorialOverlayProps> = ({ onClose }) => {
  return (
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-md cursor-pointer transition-opacity duration-500"
      onClick={onClose}
    >
      <div className="relative max-w-3xl w-full mx-4 p-1">
        {/* Decorative Border Container */}
        <div className="absolute inset-0 border border-amber-500/20 rounded-xl transform scale-[1.02] pointer-events-none" />
        <div className="absolute inset-0 border border-emerald-900/40 rounded-xl transform scale-[0.98] pointer-events-none" />

        <div className="bg-[#000502]/95 border border-amber-500/30 rounded-xl p-8 md:p-12 shadow-[0_0_60px_rgba(255,215,0,0.15)] text-center relative overflow-hidden">
            
            {/* Close Button */}
            <button 
                onClick={onClose}
                className="absolute top-4 right-6 text-amber-500/50 hover:text-amber-400 text-2xl font-['Cinzel'] transition-colors"
            >
                ✕
            </button>

            {/* Header */}
            <h2 className="font-['Pinyon_Script'] text-5xl md:text-6xl text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-600 mb-2">
                User Guide
            </h2>
            <p className="font-['Cinzel'] text-emerald-100/60 text-xs tracking-[0.3em] uppercase mb-10">
                Lumière Noël Experience
            </p>

            {/* Content Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
                
                {/* Section 1: Gestures */}
                <div className="space-y-6">
                    <h3 className="font-['Playfair_Display'] text-amber-100 text-xl border-b border-amber-500/30 pb-2 mb-4">
                        Hand Gestures
                    </h3>
                    
                    <div className="flex items-start space-x-4">
                        <div className="text-2xl min-w-[30px]">🖐</div>
                        <div>
                            <p className="text-amber-400 font-['Cinzel'] text-sm">Open Hand</p>
                            <p className="text-emerald-100/70 text-xs">Explode the tree into chaos mode.</p>
                        </div>
                    </div>

                    <div className="flex items-start space-x-4">
                        <div className="text-2xl min-w-[30px]">✊</div>
                        <div>
                            <p className="text-amber-400 font-['Cinzel'] text-sm">Close Fist</p>
                            <p className="text-emerald-100/70 text-xs">Reform the particles into the tree.</p>
                        </div>
                    </div>

                    <div className="flex items-start space-x-4">
                        <div className="text-2xl min-w-[30px]">👌</div>
                        <div>
                            <p className="text-amber-400 font-['Cinzel'] text-sm">Pinch & Hold</p>
                            <p className="text-emerald-100/70 text-xs">Rotate and Zoom the camera slightly.</p>
                        </div>
                    </div>

                    <div className="flex items-start space-x-4">
                        <div className="text-2xl min-w-[30px]">👌👌</div>
                        <div>
                            <p className="text-amber-400 font-['Cinzel'] text-sm">Double Pinch</p>
                            <p className="text-emerald-100/70 text-xs">Quickly pinch twice to <strong>Focus</strong> on the nearest photo. Repeat to exit.</p>
                        </div>
                    </div>
                </div>

                {/* Section 2: UI & Features */}
                <div className="space-y-6">
                    <h3 className="font-['Playfair_Display'] text-amber-100 text-xl border-b border-amber-500/30 pb-2 mb-4">
                        Interface
                    </h3>

                    <div className="flex items-start space-x-4">
                        <div className="text-2xl min-w-[30px]">🖼</div>
                        <div>
                            <p className="text-amber-400 font-['Cinzel'] text-sm">Add Memories</p>
                            <p className="text-emerald-100/70 text-xs">Click the button on the right to upload your own photos. They will appear as ornaments on the tree.</p>
                        </div>
                    </div>

                    <div className="flex items-start space-x-4">
                        <div className="text-2xl min-w-[30px]">📸</div>
                        <div>
                            <p className="text-amber-400 font-['Cinzel'] text-sm">Webcam</p>
                            <p className="text-emerald-100/70 text-xs">Ensure your camera is enabled. Your hand tracking feed is shown in the bottom left.</p>
                        </div>
                    </div>
                    
                    <div className="mt-8 p-4 bg-amber-900/10 border border-amber-500/10 rounded text-center">
                        <p className="text-amber-200/80 italic font-['Playfair_Display'] text-sm">
                            "Immerse yourself in the magic of Christmas lights."
                        </p>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="mt-12 text-emerald-100/40 text-[10px] uppercase tracking-widest font-['Cinzel']">
                Click anywhere to begin
            </div>
        </div>
      </div>
    </div>
  );
};

export default TutorialOverlay;
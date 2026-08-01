'use client';

import React, { useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Video, VideoOff, PhoneOff, Maximize2, Minimize2 } from 'lucide-react';

interface VideoCallOverlayProps {
  type: 'VOICE' | 'VIDEO';
  localVideoTrack: any;
  remoteUsers: any[];
  onLeave: () => void;
  userName: string;
  isAudioMuted: boolean;
  isVideoMuted: boolean;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
}

export const VideoCallOverlay: React.FC<VideoCallOverlayProps> = ({
  type,
  localVideoTrack,
  remoteUsers,
  onLeave,
  userName,
  isAudioMuted,
  isVideoMuted,
  onToggleAudio,
  onToggleVideo
}) => {
  const [displayMode, setDisplayMode] = React.useState<'CARD' | 'FULL' | 'MINI'>('CARD');

  const localPlayerRef = useCallback((node: HTMLDivElement | null) => {
    if (node && localVideoTrack) {
      console.log('📽️ Playing local video track');
      localVideoTrack.play(node);
    }
  }, [localVideoTrack]);

  const remotePlayerRef = useCallback((node: HTMLDivElement | null) => {
    const remoteUser = remoteUsers[0];
    if (node && remoteUser?.videoTrack) {
      console.log(`🎬 Playing remote video track for user ${remoteUser.uid}`);
      remoteUser.videoTrack.play(node, { fit: 'cover' });
    }
  }, [remoteUsers]);

  // Handle case where tracks are updated while node is already mounted
  useEffect(() => {
    const remoteUser = remoteUsers[0];
    if (remoteUser?.videoTrack) {
      const node = document.getElementById(`remote-player-${remoteUser.uid}`);
      if (node) remoteUser.videoTrack.play(node, { fit: 'cover' });
    }
  }, [remoteUsers]);

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={`fixed z-[999] transition-all duration-500 ease-in-out pointer-events-none ${
        displayMode === 'FULL' ? 'inset-0' :
        displayMode === 'MINI' ? 'bottom-8 right-8 w-80 h-48 md:w-96 md:h-56' :
        'inset-0 flex items-center justify-center p-4 md:p-8 bg-slate-950/40 backdrop-blur-sm'
      }`}
    >
      <div className={`bg-slate-900/90 backdrop-blur-2xl border border-white/10 shadow-2xl overflow-hidden relative flex flex-col pointer-events-auto transition-all duration-500 ${
        displayMode === 'FULL' ? 'w-full h-full rounded-none' :
        displayMode === 'MINI' ? 'w-full h-full rounded-3xl' :
        'w-full h-full max-w-6xl rounded-[40px]'
      }`}>
        
        {/* Remote Video (Main) */}
        <div className="flex-1 relative bg-black/40 flex items-center justify-center">
          {type === 'VIDEO' && remoteUsers[0]?.videoTrack ? (
            <div 
              key={`remote-video-${remoteUsers[0].uid}-${remoteUsers[0].videoTrack.getTrackId()}`}
              id={`remote-player-${remoteUsers[0].uid}`}
              ref={remotePlayerRef} 
              className="w-full h-full" 
            />
          ) : (
            <div className={`flex flex-col items-center ${displayMode === 'MINI' ? 'gap-2' : 'gap-6'}`}>
              <div className={`${displayMode === 'MINI' ? 'w-16 h-16' : 'w-32 h-32'} rounded-full bg-indigo-500/20 flex items-center justify-center border border-indigo-500/30 animate-pulse`}>
                <div className={`${displayMode === 'MINI' ? 'w-12 h-12 text-xl' : 'w-24 h-24 text-4xl'} rounded-full bg-indigo-500 flex items-center justify-center text-white font-black`}>
                   {userName[0] || 'U'}
                </div>
              </div>
              <div className="text-center">
                <h2 className={`${displayMode === 'MINI' ? 'text-sm' : 'text-2xl'} font-black text-white`}>{userName}</h2>
                <p className="text-indigo-400 font-bold uppercase tracking-widest text-[10px] mt-1">
                  {displayMode === 'MINI' ? 'Live Session' : (type === 'VIDEO' ? 'Waiting for video...' : 'Voice Consultation in Progress')}
                </p>
              </div>
            </div>
          )}

          {/* Local Video (PiP) */}
          {type === 'VIDEO' && localVideoTrack && (
            <motion.div 
              drag
              dragConstraints={{ left: -400, right: 0, top: 0, bottom: 400 }}
              className="absolute top-8 right-8 w-48 h-64 bg-slate-800 rounded-3xl border-2 border-white/20 shadow-2xl overflow-hidden z-10 cursor-move"
            >
              <div ref={localPlayerRef} className="w-full h-full object-cover" />
              <div className="absolute bottom-3 left-3 bg-black/40 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-black text-white uppercase">
                You (Preview)
              </div>
            </motion.div>
          )}
        </div>

        {/* Controls Bar */}
        <div className={`${displayMode === 'MINI' ? 'h-16 gap-3 px-4' : 'h-28 gap-6 px-8'} bg-white/5 border-t border-white/10 flex items-center justify-center transition-all`}>
           <button 
             onClick={onToggleAudio}
             className={`${displayMode === 'MINI' ? 'w-10 h-10 rounded-xl' : 'w-14 h-14 rounded-2xl'} flex items-center justify-center transition-all border ${
               isAudioMuted ? 'bg-rose-500/20 text-rose-500 border-rose-500/30' : 'bg-white/10 hover:bg-white/20 text-white border-white/10'
             }`}
           >
             {isAudioMuted ? <MicOff size={displayMode === 'MINI' ? 18 : 24} /> : <Mic size={displayMode === 'MINI' ? 18 : 24} />}
           </button>
           
           {type === 'VIDEO' && (
             <button 
               onClick={onToggleVideo}
               className={`${displayMode === 'MINI' ? 'w-10 h-10 rounded-xl' : 'w-14 h-14 rounded-2xl'} flex items-center justify-center transition-all border ${
                 isVideoMuted ? 'bg-rose-500/20 text-rose-500 border-rose-500/30' : 'bg-white/10 hover:bg-white/20 text-white border-white/10'
               }`}
             >
               {isVideoMuted ? <VideoOff size={displayMode === 'MINI' ? 18 : 24} /> : <Video size={displayMode === 'MINI' ? 18 : 24} />}
             </button>
           )}

           <button 
             onClick={onLeave}
             className={`${displayMode === 'MINI' ? 'w-14 h-10 rounded-xl' : 'w-20 h-14 rounded-2xl'} bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center transition-all shadow-xl shadow-rose-500/20`}
           >
             <PhoneOff size={displayMode === 'MINI' ? 20 : 28} />
           </button>

           <div className="flex-1 hidden md:block" />

           <div className="flex items-center gap-2">
             <button 
               onClick={() => {
                 const modes: ('CARD' | 'FULL' | 'MINI')[] = ['CARD', 'FULL', 'MINI'];
                 const nextIndex = (modes.indexOf(displayMode) + 1) % modes.length;
                 setDisplayMode(modes[nextIndex]);
               }}
               className={`${displayMode === 'MINI' ? 'w-10 h-10 rounded-xl' : 'w-14 h-14 rounded-2xl'} bg-white/5 hover:bg-white/10 text-white flex items-center justify-center transition-all border border-white/5`}
               title="Change Layout"
             >
               {displayMode === 'FULL' ? (
                 <Minimize2 size={22} />
               ) : (
                 <Maximize2 size={displayMode === 'MINI' ? 18 : 22} />
               )}
             </button>

             {displayMode !== 'MINI' && (
               <div className="hidden md:flex items-center gap-4 bg-white/5 px-6 py-3 rounded-2xl border border-white/5">
                 <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                 <span className="text-white font-black text-sm tracking-tight uppercase">Encrypted</span>
               </div>
             )}
           </div>
        </div>
      </div>
    </motion.div>
  );
};

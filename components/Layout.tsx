
import React from 'react';
import { COLORS } from '../constants';

interface LayoutProps {
  children: React.ReactNode;
  progress?: number;
  onClose?: () => void;
  title?: string;
  showNav?: boolean;
  activeTab?: 'practice' | 'review';
  onTabChange?: (tab: 'practice' | 'review') => void;
  totalCoins?: number;
  sessionCoins?: number;
  currentStep?: number; // 0, 1, 2
}

export const ProgressBar: React.FC<{ progress: number; currentStep?: number; sessionCoins?: number }> = ({ progress, currentStep, sessionCoins = 0 }) => {
  const milestones = [
    { pos: 33, label: '+1', earned: currentStep !== undefined && currentStep >= 1 },
    { pos: 66, label: '+2', earned: currentStep !== undefined && currentStep >= 2 },
    { pos: 100, label: '+?', earned: currentStep !== undefined && currentStep >= 3 }
  ];

  return (
    <div className="flex flex-col gap-1 w-full">
      <div className="flex justify-between items-center px-1">
         <span className="text-xs font-black text-[#FF9600] flex items-center gap-1">💎 <span className="tabular-nums">{sessionCoins}</span></span>
      </div>
      <div className="w-full h-3 bg-gray-100 rounded-full relative shadow-inner">
        <div 
          className="h-full bg-[#FF9600] transition-all duration-700 ease-out rounded-full"
          style={{ width: `${progress}%` }}
        />
        {milestones.map((m, i) => (
          <div 
            key={i}
            className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex flex-col items-center transition-all duration-500 ${m.earned ? 'scale-110' : 'opacity-60'}`}
            style={{ left: `${m.pos}%` }}
          >
            <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black border-2 ${
              m.earned ? 'bg-[#FFC800] border-white text-white animate-coin-jump' : 'bg-white border-gray-200 text-gray-400'
            }`}>
              {m.earned ? '💎' : m.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const Header: React.FC<{ progress?: number; onClose?: () => void; totalCoins?: number; sessionCoins?: number; currentStep?: number }> = ({ progress, onClose, totalCoins = 0, sessionCoins = 0, currentStep }) => {
  // Hide total coins only during active practice (Steps 1, 2, 3)
  const isPracticeActive = progress !== undefined && progress < 100;

  return (
    <div className="fixed top-0 left-0 right-0 h-16 bg-white/80 backdrop-blur-md border-b border-gray-100 px-4 flex items-center gap-4 z-50 max-w-2xl mx-auto">
      {progress !== undefined ? (
        <>
          <button 
            onClick={() => onClose?.()} 
            className="p-2 hover:bg-gray-100 rounded-full transition-colors active:scale-90"
          >
            <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          <div className="flex-1">
            <ProgressBar progress={progress} currentStep={currentStep} sessionCoins={sessionCoins} />
          </div>
        </>
      ) : (
        <div className="flex-1 flex items-center gap-2">
          <span className="text-xl font-black text-[#FF9600] tracking-tighter italic">SCENARIO MASTER</span>
        </div>
      )}
      
      {!isPracticeActive && (
        <div className="flex items-center gap-1.5 bg-orange-50 px-3 py-1.5 rounded-full border border-orange-100 ml-2 shadow-sm animate-fadeIn">
          <span className="text-xl">💎</span>
          <span className="font-black text-[#FF9600] text-sm tabular-nums">{totalCoins}</span>
        </div>
      )}
    </div>
  );
};

export const BottomNav: React.FC<{ activeTab: 'practice' | 'review'; onChange: (tab: 'practice' | 'review') => void }> = ({ activeTab, onChange }) => (
  <div className="fixed bottom-0 left-0 right-0 max-w-2xl mx-auto h-20 bg-white border-t border-gray-100 flex items-center justify-around px-4 z-50 pb-safe">
    <button 
      onClick={() => onChange('practice')}
      className={`flex flex-col items-center gap-1 w-1/2 transition-colors ${activeTab === 'practice' ? 'text-[#FF9600]' : 'text-gray-400'}`}
    >
      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
      </svg>
      <span className="text-xs font-extrabold uppercase tracking-widest">练习</span>
    </button>
    <button 
      onClick={() => onChange('review')}
      className={`flex flex-col items-center gap-1 w-1/2 transition-colors ${activeTab === 'review' ? 'text-[#FF9600]' : 'text-gray-400'}`}
    >
      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
      </svg>
      <span className="text-xs font-extrabold uppercase tracking-widest">回顾</span>
    </button>
  </div>
);

export const Layout: React.FC<LayoutProps> = ({ children, progress, onClose, showNav, activeTab, onTabChange, totalCoins, sessionCoins, currentStep }) => {
  return (
    <div className="min-h-screen bg-white flex flex-col max-w-2xl mx-auto shadow-2xl relative overflow-x-hidden">
      {(progress !== undefined || showNav) && (
        <Header progress={progress} onClose={onClose} totalCoins={totalCoins} sessionCoins={sessionCoins} currentStep={currentStep} />
      )}
      <main className={`flex-1 p-6 pt-24 ${showNav ? 'pb-24' : ''}`}>
        {children}
      </main>
      {showNav && activeTab && onTabChange && (
        <BottomNav activeTab={activeTab} onChange={onTabChange} />
      )}
    </div>
  );
};

export const Button: React.FC<{ 
  onClick?: () => void; 
  children: React.ReactNode; 
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  className?: string;
}> = ({ onClick, children, variant = 'primary', disabled, className }) => {
  const baseStyles = "w-full py-4 px-6 rounded-2xl font-bold text-lg transition-all duo-shadow duo-btn-active uppercase tracking-wide flex items-center justify-center gap-2";
  const variants = {
    primary: `bg-[#FF9600] text-white hover:bg-[#e68a00] border-b-4 border-[#cc7a00] ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`,
    secondary: `bg-[#1CB0F6] text-white hover:bg-[#1899D6] border-b-4 border-[#1899D6] ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`,
    ghost: `bg-white text-gray-400 border-2 border-gray-100 hover:bg-gray-50 border-b-4 ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`,
  };

  return (
    <button 
      onClick={disabled ? undefined : onClick} 
      className={`${baseStyles} ${variants[variant]} ${className}`}
      disabled={disabled}
    >
      {children}
    </button>
  );
};

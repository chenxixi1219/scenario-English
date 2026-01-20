
import React, { useState, useEffect, useRef } from 'react';
import { ChatMessage, Scenario } from '../types';
import { Button } from '../components/Layout';
import { getFinalFeedback } from '../services/geminiService';
import { ClickableText } from '../components/WordLookup';

interface SummaryProps {
  history: ChatMessage[];
  scenario: Scenario;
  onHome: () => void;
  initialAnalysis?: any;
  initialCoins?: number;
  onAnalysisComplete?: (analysis: any, finalCoins: number) => void;
  onFinalCoinsCollected?: (coinsToAdd: number) => void;
  sessionCoins?: number;
}

const Summary: React.FC<SummaryProps> = ({ 
  history, 
  scenario, 
  onHome, 
  initialAnalysis, 
  initialCoins,
  onAnalysisComplete, 
  onFinalCoinsCollected,
  sessionCoins = 0 
}) => {
  const [analysis, setAnalysis] = useState<any>(initialAnalysis || null);
  const [loading, setLoading] = useState(!initialAnalysis);
  const [showPayout, setShowPayout] = useState(false);
  const [displayCoins, setDisplayCoins] = useState(0);
  const [collecting, setCollecting] = useState(false);
  
  const payoutRef = useRef<number>(initialCoins || 0);
  const hasCalledComplete = useRef(false);
  const hasStartedAnimation = useRef(false);
  const hasRewardedFinal = useRef(false);

  // Sound effects
  const victoryAudio = useRef<HTMLAudioElement | null>(null);
  const coinAudio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // High quality victory and coin sounds
    victoryAudio.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3');
    coinAudio.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2019/2019-preview.mp3');
  }, []);

  useEffect(() => {
    if (initialAnalysis) return;

    const fetchFeedback = async () => {
      if (history.length === 0) {
        setAnalysis({ overall: "对话太短了，再试一次吧！", details: [] });
        setLoading(false);
        return;
      }

      try {
        const res = await getFinalFeedback(history.map(m => ({ role: m.role, text: m.text })));
        setAnalysis(res);
        
        // Calculate Step 3 specific reward
        const details = res.details || [];
        const successCount = details.filter((d: any) => d.status === 'success').length;
        const score = details.length > 0 ? Math.round((successCount / details.length) * 100) : 0;
        
        let step3Reward = 0;
        if (score >= 80) step3Reward = 4;
        else if (score >= 60) step3Reward = 2;
        
        const totalSessionReward = sessionCoins + step3Reward;
        payoutRef.current = totalSessionReward;

        if (onAnalysisComplete && !hasCalledComplete.current) {
          hasCalledComplete.current = true;
          onAnalysisComplete(res, totalSessionReward);
        }

        // Trigger Payout Animation (only once)
        if (!hasStartedAnimation.current) {
            hasStartedAnimation.current = true;
            setTimeout(() => startPayoutAnimation(totalSessionReward), 800);
        }

      } catch (e) {
        console.error(e);
        setAnalysis({ overall: "分析服务暂时不可用，但你完成得很棒！", details: [] });
      } finally {
        setLoading(false);
      }
    };
    fetchFeedback();
  }, [history, initialAnalysis, onAnalysisComplete, sessionCoins]);

  const startPayoutAnimation = (total: number) => {
    setShowPayout(true);
    victoryAudio.current?.play().catch(() => {});
    
    // Count up animation
    let current = 0;
    const interval = setInterval(() => {
      current += 1;
      setDisplayCoins(current);
      
      // Multi-play coin sound with a slightly faster rate
      if (coinAudio.current) {
          const clone = coinAudio.current.cloneNode() as HTMLAudioElement;
          clone.volume = 0.5;
          clone.play().catch(() => {});
      }

      if (current >= total) {
        clearInterval(interval);
        
        // Delay before flying to top
        setTimeout(() => {
          setCollecting(true);
          if (!hasRewardedFinal.current) {
            hasRewardedFinal.current = true;
            onFinalCoinsCollected?.(total);
          }
        }, 1200);
      }
    }, 100);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center animate-fadeIn">
        <div className="relative mb-8">
            <div className="w-20 h-20 border-4 border-orange-100 rounded-full"></div>
            <div className="w-20 h-20 border-4 border-[#FF9600] border-t-transparent rounded-full animate-spin absolute top-0"></div>
        </div>
        <h2 className="text-2xl font-extrabold text-[#4B4B4B]">正在深度复盘你的表现...</h2>
        <p className="text-gray-400 mt-2 italic">正在核对对话细节并提取优化建议</p>
      </div>
    );
  }

  const details = analysis?.details || [];
  const successCount = details.filter((d: any) => d.status === 'success').length;
  const score = details.length > 0 ? Math.round((successCount / details.length) * 100) : 0;

  let feedbackLevel = {
    title: "🏆 场景通关成功！",
    desc: analysis?.overall || "表现不错！你已经具备了应对此场景的基础能力。",
    bg: "bg-[#FF9600]",
    emoji: "🌟"
  };

  if (score >= 80) {
    feedbackLevel = {
      title: "🔥 绝佳表现！",
      desc: "你已经完全掌握了这个场景，沟通自然且地道，简直像母语者一样出色！",
      bg: "bg-[#58CC02]",
      emoji: "🏆"
    };
  } else if (score >= 60) {
    feedbackLevel = {
      title: "💪 渐入佳境！",
      desc: "沟通基本无碍，能够清晰表达意图。如果能再磨练一下细节，会更加完美！",
      bg: "bg-[#FFC800]",
      emoji: "✨"
    };
  } else {
    feedbackLevel = {
      title: "🎯 再接再厉！",
      desc: "虽然挑战不小，但开口说话就是胜利！建议多听听地道表达，你一定会进步飞快。",
      bg: "bg-[#EA2B2B]",
      emoji: "🚀"
    };
  }

  let userMessageCounter = 0;

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] animate-fadeIn overflow-hidden relative">
      <div className="flex-1 overflow-y-auto space-y-8 pb-32 no-scrollbar">
        <div className={`text-center p-8 ${feedbackLevel.bg} text-white rounded-[32px] duo-shadow relative overflow-hidden`}>
          <div className="text-5xl mb-4 animate-bounce">{feedbackLevel.emoji}</div>
          <h1 className="text-3xl font-black mb-4">{feedbackLevel.title}</h1>
          <p className="font-bold text-lg opacity-95 leading-relaxed">
            {feedbackLevel.desc}
          </p>
          {initialCoins !== undefined && (
             <div className="mt-4 inline-flex items-center gap-2 bg-black/10 px-4 py-2 rounded-full font-black text-white">
                <span>💎</span> 本次获得: {initialCoins}
             </div>
          )}
        </div>

        <div className="space-y-4 px-1">
          <h3 className="text-xl font-black text-[#4B4B4B] flex items-center gap-2 px-2">
            <span className="text-[#FF9600]">💬</span> 完整对话复盘
          </h3>
          
          <div className="bg-gray-100/50 p-4 rounded-[32px] space-y-8">
            {history.map((msg, idx) => {
              if (msg.role === 'npc') {
                return (
                  <div key={idx} className="flex justify-start animate-fadeIn">
                    <div className="max-w-[85%]">
                      <div className="text-xs font-bold text-gray-400 mb-1 ml-2 uppercase tracking-wider">
                        {scenario.npcRole}
                      </div>
                      <div className="bg-white border-2 border-gray-100 p-4 rounded-2xl rounded-bl-none shadow-sm text-[#4B4B4B] font-bold">
                        <ClickableText text={msg.text} />
                      </div>
                    </div>
                  </div>
                );
              } else {
                const currentDetail = analysis?.details?.[userMessageCounter];
                userMessageCounter++;

                return (
                  <div key={idx} className="space-y-3 animate-slideUp">
                    <div className="flex justify-end">
                      <div className="max-w-[85%]">
                        <div className="text-xs font-bold text-[#FF9600] mb-1 mr-2 text-right uppercase tracking-wider">
                          你
                        </div>
                        <div className={`p-4 rounded-2xl rounded-br-none font-black shadow-sm border-2 ${
                          currentDetail?.status === 'success' ? 'bg-[#E5FFD1] text-[#58CC02] border-[#58CC02]' :
                          currentDetail?.status === 'warning' ? 'bg-[#FFF8E1] text-[#AF8B00] border-[#FFC800]' :
                          'bg-[#FFEEEE] text-[#EA2B2B] border-[#EA2B2B]'
                        }`}>
                          <ClickableText text={msg.text} />
                        </div>
                      </div>
                    </div>
                    
                    {currentDetail && (
                      <div className="flex justify-end">
                        <div className="max-w-[80%] bg-white p-5 rounded-3xl shadow-md border border-gray-100 text-sm">
                          <div className="flex items-center gap-2 mb-2 font-black">
                            <span className="text-lg">
                              {currentDetail.status === 'success' ? '✅' : currentDetail.status === 'warning' ? '⚠️' : '❗'}
                            </span>
                            <span className={
                              currentDetail.status === 'success' ? 'text-green-600' :
                              currentDetail.status === 'warning' ? 'text-orange-600' :
                              'text-red-600'
                            }>
                              {currentDetail.status === 'success' ? '表达地道' : currentDetail.status === 'warning' ? '可以改进' : '需注意'}
                            </span>
                          </div>
                          <p className="text-gray-600 font-bold leading-relaxed">{currentDetail.feedback}</p>
                          {currentDetail.suggestion && (
                            <div className="mt-4 text-[#FF9600] font-black bg-orange-50 p-4 rounded-2xl border border-orange-100">
                              <span className="text-[10px] uppercase block text-orange-400 mb-1 tracking-widest">地道表达推荐:</span>
                              <ClickableText text={currentDetail.suggestion} className="text-base" />
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              }
            })}
          </div>
        </div>

        <div className="bg-orange-50 p-6 rounded-[32px] border-2 border-orange-100 shadow-sm mx-1">
          <h4 className="font-black text-orange-700 mb-4 flex items-center gap-2">
            <span>🧠</span> 关键表达回顾
          </h4>
          <div className="grid gap-3">
            {analysis?.details?.filter((d:any) => d.status === 'success' || d.suggestion).slice(0, 3).map((d:any, i:number) => (
              <div key={i} className="flex items-center gap-4 bg-white p-4 rounded-2xl border border-orange-100 shadow-sm group">
                <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-500 font-black shrink-0">
                  {i + 1}
                </div>
                <ClickableText text={d.suggestion || d.userText} className="font-black text-gray-700 group-hover:text-[#FF9600] transition-colors" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-white via-white/90 to-transparent pt-12 z-40 max-w-2xl mx-auto">
        <Button onClick={onHome} className="shadow-2xl">
          {initialAnalysis ? '返回列表' : '完成复盘，返回主页'}
        </Button>
      </div>

      {/* Coin Payoff Overlay */}
      {showPayout && (
        <div className={`fixed inset-0 pointer-events-none z-[9999] flex flex-col items-center justify-center transition-all duration-1000 ${collecting ? 'opacity-0 scale-50 -translate-y-[200px]' : ''}`}>
           <div className={`bg-white/90 backdrop-blur-md rounded-full p-12 shadow-[0_0_100px_rgba(255,150,0,0.5)] flex flex-col items-center gap-4 border-4 border-[#FF9600] ${collecting ? 'animate-coin-collect' : 'animate-bounce'}`}>
              <div className="text-8xl">💎</div>
              <div className="text-7xl font-black text-[#FF9600] tabular-nums shine-text">+{displayCoins}</div>
              <div className="text-sm font-black text-gray-400 uppercase tracking-widest">场景通关奖赏</div>
           </div>
        </div>
      )}
    </div>
  );
};

export default Summary;

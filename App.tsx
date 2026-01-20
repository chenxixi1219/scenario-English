
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AppStep, Scenario, ScenarioQuestion, ChatMessage, LearningState, Difficulty, HistoryRecord } from './types';
import { SCENARIOS } from './constants';
import { generateQuestions } from './services/geminiService';
import { preloadSpeech } from './services/ttsService';
import { Layout, Button } from './components/Layout';

import Home from './views/Home';
import Step1 from './views/Step1';
import Step2 from './views/Step2';
import Step3 from './views/Step3';
import Summary from './views/Summary';
import Review from './views/Review';

const App: React.FC = () => {
  const [step, setStep] = useState<AppStep>(AppStep.Home);
  const [activeTab, setActiveTab] = useState<'practice' | 'review'>('practice');
  const [historyRecords, setHistoryRecords] = useState<HistoryRecord[]>([]);
  const [selectedHistory, setSelectedHistory] = useState<HistoryRecord | null>(null);
  const [totalCoins, setTotalCoins] = useState<number>(0);
  const [showExitModal, setShowExitModal] = useState(false);

  const [state, setState] = useState<LearningState>({
    sessionId: '',
    currentScenario: null,
    difficulty: 'ENTRY',
    step1Questions: [],
    currentQuestionIndex: 0,
    step2Inputs: [],
    step3History: [],
    sessionCoins: 0,
  });

  const [loading, setLoading] = useState(false);
  const [loadingText, setLoadingText] = useState("正在为你准备真实场景...");

  // To prevent double counting rewards in the same session
  const rewardedSessions = useRef<Set<string>>(new Set());

  // Audio refs for rewards
  const stepRewardAudio = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    // A shimmering, short success sound for step completion
    stepRewardAudio.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2017/2017-preview.mp3');
  }, []);

  const playStepRewardSound = () => {
    if (stepRewardAudio.current) {
      stepRewardAudio.current.currentTime = 0;
      stepRewardAudio.current.play().catch(() => {});
    }
  };

  // Load from localStorage
  useEffect(() => {
    const savedHistory = localStorage.getItem('sem_history');
    if (savedHistory) {
      try {
        setHistoryRecords(JSON.parse(savedHistory));
      } catch (e) { console.error(e); }
    }
    const savedCoins = localStorage.getItem('sem_coins');
    if (savedCoins) {
      setTotalCoins(parseInt(savedCoins, 10) || 0);
    }
  }, []);

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem('sem_history', JSON.stringify(historyRecords));
  }, [historyRecords]);

  useEffect(() => {
    localStorage.setItem('sem_coins', totalCoins.toString());
  }, [totalCoins]);

  const startScenario = async (scenario: Scenario, difficulty: Difficulty) => {
    setLoading(true);
    setLoadingText("正在构思对话情境...");
    try {
      const questions = await generateQuestions(scenario.title);
      setLoadingText("正在预加载语音包...");
      await Promise.all(questions.map(q => preloadSpeech(q.question, 'Zephyr').catch(() => {})));
      
      setState({
        sessionId: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        currentScenario: scenario,
        difficulty: difficulty,
        step1Questions: questions,
        currentQuestionIndex: 0,
        step2Inputs: [],
        step3History: [],
        sessionCoins: 0,
      });
      setStep(AppStep.Step1);
    } catch (error) {
      console.error(error);
      alert("Failed to load scenario. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (step === AppStep.Step1) {
      if (state.currentQuestionIndex < state.step1Questions.length - 1) {
        setState(prev => ({ ...prev, currentQuestionIndex: prev.currentQuestionIndex + 1 }));
      } else {
        // Step 1 Reward: +1
        setState(prev => ({ ...prev, currentQuestionIndex: 0, sessionCoins: prev.sessionCoins + 1 }));
        playStepRewardSound();
        setStep(AppStep.Step2);
      }
    } else if (step === AppStep.Step2) {
      if (state.currentQuestionIndex < state.step1Questions.length - 1) {
        setState(prev => ({ ...prev, currentQuestionIndex: prev.currentQuestionIndex + 1 }));
      } else {
        // Step 2 Reward: +2
        setState(prev => ({ ...prev, sessionCoins: prev.sessionCoins + 2 }));
        playStepRewardSound();
        setStep(AppStep.Step3);
      }
    }
  };

  const isMidSession = [AppStep.Step1, AppStep.Step2, AppStep.Step3].includes(step);

  const reset = (force: any = false) => {
    // If called by Layout Header's onClose, 'force' might be undefined or an Event.
    // We only skip modal if force is explicitly true.
    const isActuallyForce = force === true;
    
    if (isMidSession && !isActuallyForce) {
      setShowExitModal(true);
      return;
    }
    
    setShowExitModal(false);
    setStep(activeTab === 'practice' ? AppStep.Home : AppStep.ReviewList);
    setState(prev => ({ ...prev, currentScenario: null, sessionCoins: 0 }));
    setSelectedHistory(null);
  };

  const calculateProgress = () => {
    if (step === AppStep.Home || step === AppStep.ReviewList || step === AppStep.ReviewDetail) return undefined;
    if (step === AppStep.Summary) return 100;
    
    const totalStepsCount = 3;
    const currentStepIdx = step === AppStep.Step1 ? 0 : step === AppStep.Step2 ? 1 : 2;
    const questionsInStep = state.step1Questions.length;
    const currentQuestionInStep = state.currentQuestionIndex;
    
    const baseProgress = (currentStepIdx / totalStepsCount) * 100;
    const stepProgress = (currentQuestionInStep / questionsInStep) * (100 / totalStepsCount);
    
    return baseProgress + stepProgress;
  };

  const getStepNumber = () => {
    if (step === AppStep.Step1) return 0;
    if (step === AppStep.Step2) return 1;
    if (step === AppStep.Step3) return 2;
    if (step === AppStep.Summary) return 3;
    return undefined;
  };

  const handleFinishStep3 = (history: ChatMessage[]) => {
    setState(prev => ({ ...prev, step3History: history }));
    setStep(AppStep.Summary);
  };

  const onAnalysisComplete = useCallback((analysis: any, finalCoins: number) => {
    // Extra safety: Don't add if record exists
    if (historyRecords.some(record => record.id === state.sessionId)) return;

    const details = analysis.details || [];
    const successCount = details.filter((d: any) => d.status === 'success').length;
    const score = details.length > 0 ? Math.round((successCount / details.length) * 100) : 100;

    const newRecord: HistoryRecord = {
      id: state.sessionId,
      timestamp: Date.now(),
      scenario: state.currentScenario!,
      history: state.step3History,
      analysis,
      score,
      coins: finalCoins
    };
    
    setHistoryRecords(prev => [newRecord, ...prev]);
  }, [state.sessionId, state.currentScenario, state.step3History, historyRecords]);

  const onFinalCoinsCollected = (coinsToAdd: number) => {
    // Extra safety: Don't reward same session twice
    if (rewardedSessions.current.has(state.sessionId)) return;
    rewardedSessions.current.add(state.sessionId);
    
    setTotalCoins(prev => prev + coinsToAdd);
  };

  const handleTabChange = (tab: 'practice' | 'review') => {
    setActiveTab(tab);
    if (tab === 'practice') {
      setStep(AppStep.Home);
    } else {
      setStep(AppStep.ReviewList);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-white text-center p-8">
        <div className="w-16 h-16 border-4 border-[#FF9600] border-t-transparent rounded-full animate-spin mb-4"></div>
        <h2 className="text-2xl font-bold text-gray-700">{loadingText}</h2>
        <p className="text-gray-400 mt-2 italic">“学习语言最好的方式就是使用它。”</p>
      </div>
    );
  }

  const isFlowStep = [AppStep.Step1, AppStep.Step2, AppStep.Step3, AppStep.Summary].includes(step);
  const showNav = (step === AppStep.Home || step === AppStep.ReviewList) && !loading;

  return (
    <Layout 
      progress={isFlowStep ? calculateProgress() : undefined} 
      currentStep={getStepNumber()}
      onClose={reset}
      showNav={showNav}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      totalCoins={totalCoins}
      sessionCoins={state.sessionCoins}
    >
      {step === AppStep.Home && <Home scenarios={SCENARIOS} onStart={startScenario} />}
      {step === AppStep.ReviewList && (
        <Review 
          records={historyRecords} 
          onSelect={(record) => {
            setSelectedHistory(record);
            setStep(AppStep.ReviewDetail);
          }} 
        />
      )}
      {step === AppStep.ReviewDetail && selectedHistory && (
        <Summary 
          history={selectedHistory.history} 
          scenario={selectedHistory.scenario}
          onHome={reset}
          initialAnalysis={selectedHistory.analysis}
          initialCoins={selectedHistory.coins}
        />
      )}
      {step === AppStep.Step1 && (
        <Step1 
          question={state.step1Questions[state.currentQuestionIndex]} 
          onNext={handleNext}
          isLast={state.currentQuestionIndex === state.step1Questions.length - 1}
        />
      )}
      {step === AppStep.Step2 && (
        <Step2 
          question={state.step1Questions[state.currentQuestionIndex]} 
          scenario={state.currentScenario?.title || ''}
          difficulty={state.difficulty}
          onNext={handleNext}
        />
      )}
      {step === AppStep.Step3 && (
        <Step3 
          scenario={state.currentScenario!} 
          onFinish={handleFinishStep3}
          guidedQuestions={state.step1Questions}
        />
      )}
      {step === AppStep.Summary && (
        <Summary 
          history={state.step3History} 
          scenario={state.currentScenario!}
          onHome={() => reset(true)}
          onAnalysisComplete={onAnalysisComplete}
          onFinalCoinsCollected={onFinalCoinsCollected}
          sessionCoins={state.sessionCoins}
        />
      )}

      {/* Retention Modal */}
      {showExitModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-6 animate-fadeIn">
          <div className="bg-white rounded-[32px] p-8 max-sm:p-6 max-w-sm w-full shadow-2xl animate-slideUp text-center">
            <div className="text-6xl mb-4 animate-bounce">😟</div>
            <h3 className="text-2xl font-black text-[#4B4B4B] mb-2">确定要离开吗？</h3>
            <p className="text-gray-500 font-bold mb-6">
              {state.sessionCoins > 0 
                ? `已获得的 ${state.sessionCoins} 钻石会消失！` 
                : "即将拿到更多钻石，确定放弃了吗？"}
              <br/>坚持完成全流程，解锁最终奖励！
            </p>
            <div className="space-y-3">
              <Button onClick={() => setShowExitModal(false)}>继续练习 (推荐)</Button>
              <button 
                onClick={() => reset(true)} 
                className="w-full py-3 text-gray-400 font-extrabold hover:text-red-500 transition-colors"
              >
                放弃，钻石不要了
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default App;

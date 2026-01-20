
import React, { useState, useEffect, useRef } from 'react';
import { ScenarioQuestion, Difficulty } from '../types';
import { Button } from '../components/Layout';
import { evaluateResponse } from '../services/geminiService';
import { DIFFICULTY_TIMERS } from '../constants';
import { speak, stopAll } from '../services/ttsService';
import { ClickableText } from '../components/WordLookup';

interface Step2Props {
  question: ScenarioQuestion;
  scenario: string;
  difficulty: Difficulty;
  onNext: () => void;
}

const Step2: React.FC<Step2Props> = ({ question, scenario, difficulty, onNext }) => {
  const [timeLeft, setTimeLeft] = useState(DIFFICULTY_TIMERS[difficulty]);
  const [isTimedOut, setIsTimedOut] = useState(false);
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<{ feedback: string; status: string; suggestion?: string } | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(true);
  
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recognitionRef = useRef<any>(null);
  const audioPlayedRef = useRef<string>(''); // 跟踪已播放的问题

  useEffect(() => {
    setTimeLeft(DIFFICULTY_TIMERS[difficulty]);
    setIsTimedOut(false);
    setInput('');
    setFeedback(null);
    setIsEvaluating(false);
    setIsRecording(false);
    
    // 只在问题文本改变时播放一次
    if (question.question !== audioPlayedRef.current) {
      audioPlayedRef.current = question.question;
      setIsSpeaking(true);
      speak(question.question, 'Zephyr').then((duration) => {
        setTimeout(() => setIsSpeaking(false), (duration * 1000) + 200);
      });
    }
    
    // 组件卸载时停止播放
    return () => {
      stopAll();
    };
  }, [question.question, difficulty]);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(prev => prev + (prev ? ' ' : '') + transcript);
        setIsRecording(false);
      };

      recognitionRef.current.onerror = () => setIsRecording(false);
      recognitionRef.current.onend = () => setIsRecording(false);
    }
  }, []);

  useEffect(() => {
    if (isEvaluating || feedback || isSpeaking) {
      if (timerRef.current) clearTimeout(timerRef.current);
      return;
    }

    if (timeLeft > 0 && !isTimedOut) {
      timerRef.current = setTimeout(() => setTimeLeft(prev => prev - 1), 1000);
    } else if (timeLeft === 0) {
      setIsTimedOut(true);
    }
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [timeLeft, feedback, isTimedOut, isEvaluating, isSpeaking]);

  const toggleRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
    } else {
      setIsRecording(true);
      recognitionRef.current?.start();
    }
  };

  const handleSubmit = async () => {
    if (!input.trim()) return;
    setIsEvaluating(true);
    setIsTimedOut(false); 
    try {
      const result = await evaluateResponse(question.question, input, scenario);
      setFeedback(result);
    } catch (e) {
      console.error(e);
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleTimeoutChoice = async (choice: string) => {
    setInput(choice);
    setIsEvaluating(true);
    setIsTimedOut(false);
    try {
      const result = await evaluateResponse(question.question, choice, scenario);
      setFeedback(result);
    } catch (e) {
      console.error(e);
    } finally {
      setIsEvaluating(false);
    }
  };

  return (
    <div className="flex flex-col h-full space-y-4 animate-fadeIn">
      {/* Header Info */}
      <div className="flex justify-between items-center shrink-0">
        <div>
          <h2 className="text-xl font-extrabold text-[#4B4B4B]">限时挑战</h2>
          <p className="text-xs text-gray-500">训练反应速度！</p>
        </div>
        <div className={`w-10 h-10 rounded-full border-2 flex items-center justify-center font-bold text-sm shrink-0 ${
          isSpeaking ? 'border-gray-200 text-gray-300' :
          timeLeft > 5 ? 'border-[#58CC02] text-[#58CC02]' : 'border-[#EA2B2B] text-[#EA2B2B] animate-pulse'
        }`}>
          {isSpeaking ? '...' : timeLeft}
        </div>
      </div>

      {/* Question Card */}
      <div className="bg-[#FF9600] text-white p-5 pr-14 rounded-2xl duo-shadow relative shrink-0">
        <ClickableText text={question.question} className="text-lg font-bold italic" />
        <p className="text-orange-100 mt-1 text-[10px]">({question.chineseTranslation})</p>
        
        <button 
          onClick={() => speak(question.question, 'Zephyr')}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-white/20 hover:bg-white/30 rounded-full transition-all text-white"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
          </svg>
        </button>

        <div className="absolute -bottom-1 left-6 w-3 h-3 bg-[#FF9600] rotate-45"></div>
      </div>

      {/* Main interaction Area */}
      {!feedback && !isTimedOut && !isEvaluating && (
        <div className="flex-1 flex flex-col space-y-3 overflow-hidden min-h-0">
          <div className="relative flex-1 min-h-0">
            <textarea
              autoFocus
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isSpeaking ? "听完对方说话..." : "请输入回答..."}
              disabled={isSpeaking}
              className={`w-full h-full p-4 text-base border-2 rounded-xl outline-none transition-all resize-none shadow-inner ${
                isSpeaking ? 'bg-gray-50 border-gray-100' : 'bg-gray-50 focus:bg-white border-gray-200 focus:border-[#FF9600]'
              }`}
            />
            {!isSpeaking && (
              <button 
                onClick={toggleRecording}
                className={`absolute bottom-3 right-3 p-3 rounded-xl transition-all duo-shadow ${
                  isRecording ? 'bg-red-500 text-white animate-pulse shadow-lg' : 'bg-orange-100 text-[#FF9600]'
                }`}
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4z" />
                  <path d="M5.5 8a.5.5 0 01.5.5 4.5 4.5 0 109 0a.5.5 0 011 0a5.5 5.5 0 01-11 0a.5.5 0 01.5-.5z" />
                </svg>
              </button>
            )}
          </div>
          <Button disabled={!input.trim() || isEvaluating || isSpeaking} onClick={handleSubmit} className="shrink-0">
            发送回答
          </Button>
        </div>
      )}

      {/* Loading State */}
      {isEvaluating && (
        <div className="flex-1 flex flex-col items-center justify-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#FF9600] border-t-transparent rounded-full animate-spin"></div>
          <p className="font-bold text-[#FF9600] text-sm">正在深度分析...</p>
        </div>
      )}

      {/* Timeout Options */}
      {isTimedOut && !feedback && !isEvaluating && (
        <div className="flex-1 overflow-y-auto space-y-3 min-h-0 pb-6 no-scrollbar">
          <div className="text-center p-4 bg-orange-50 rounded-xl border border-orange-100 text-orange-700 font-bold text-xs shrink-0">
            ⏰ 时间到！看看地道说法：
          </div>
          <div className="grid gap-2">
            {question.options.map((opt, i) => (
              <button
                key={i}
                onClick={() => handleTimeoutChoice(opt.text)}
                className="p-3 text-left border-2 border-gray-100 rounded-xl font-bold text-sm bg-white duo-shadow active:translate-y-1"
              >
                <ClickableText text={opt.text} className="text-left" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Feedback Panel */}
      {feedback && (
        <div className={`p-5 rounded-xl animate-slideUp border-t-8 shadow-xl overflow-y-auto shrink-0 ${
          feedback.status === 'success' ? 'bg-[#58CC02] text-white border-green-700' :
          feedback.status === 'warning' ? 'bg-[#FFC800] text-white border-orange-600' :
          'bg-[#EA2B2B] text-white border-red-700'
        }`}>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-xl">{feedback.status === 'success' ? '✅' : feedback.status === 'warning' ? '⚠️' : '❌'}</span>
            <span className="text-sm font-extrabold uppercase tracking-widest">
              {feedback.status === 'success' ? '非常地道' : feedback.status === 'warning' ? '稍有瑕疵' : '表述不清'}
            </span>
          </div>
          <p className="text-sm font-bold mb-3 leading-relaxed">{feedback.feedback}</p>
          {feedback.suggestion && (
            <div className="bg-white/20 p-3 rounded-lg text-xs italic mb-4 border border-white/30">
              <span className="font-bold block mb-1 underline">💡 推荐更地道的说法：</span>
              <ClickableText text={feedback.suggestion} className="text-sm font-bold" />
            </div>
          )}
          <button 
            onClick={onNext} 
            className="w-full py-2 bg-white text-gray-800 rounded-lg font-bold text-sm shadow-md active:scale-95 transition-transform"
          >
            下一题
          </button>
        </div>
      )}
    </div>
  );
};

export default Step2;

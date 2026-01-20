
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { ScenarioQuestion, ScenarioOption } from '../types';
import { Button } from '../components/Layout';
import { speak, stopAll } from '../services/ttsService';
import { ClickableText } from '../components/WordLookup';

interface Step1Props {
  question: ScenarioQuestion;
  onNext: () => void;
  isLast: boolean;
}

const Step1: React.FC<Step1Props> = ({ question, onNext, isLast }) => {
  const [selected, setSelected] = useState<ScenarioOption | null>(null);
  const audioPlayedRef = useRef<string>(''); // 跟踪已播放的问题

  useEffect(() => {
    // 只在问题文本改变时播放一次
    if (question.question !== audioPlayedRef.current) {
      audioPlayedRef.current = question.question;
      speak(question.question, 'Zephyr');
    }
    
    // 组件卸载时停止播放
    return () => {
      stopAll();
    };
  }, [question.question]);

  const shuffledOptions = useMemo(() => {
    return [...question.options].sort(() => Math.random() - 0.5);
  }, [question]);

  const handleSelect = (option: ScenarioOption) => {
    setSelected(option);
  };

  const handleNext = () => {
    setSelected(null);
    onNext();
  };

  return (
    <div className="flex flex-col h-full space-y-4 animate-fadeIn">
      {/* Header Info */}
      <div className="flex justify-between items-center shrink-0">
        <div>
          <h2 className="text-xl font-extrabold text-[#4B4B4B]">热身练习</h2>
          <p className="text-xs text-gray-500">对方这样问你，你会怎么回？</p>
        </div>
      </div>

      {/* Question Card */}
      <div className="bg-[#FF9600] text-white p-5 pr-14 rounded-2xl relative duo-shadow shrink-0">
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

      {/* Options List - Scrollable */}
      <div className="flex-1 overflow-y-auto min-h-0 -mx-2 px-2 pb-6 space-y-3 no-scrollbar">
        {shuffledOptions.map((option, idx) => (
          <button
            key={idx}
            onClick={() => {
              if (!selected) {
                handleSelect(option);
              }
            }}
            className={`w-full p-4 text-left border-2 rounded-xl font-bold text-sm transition-all duo-shadow flex flex-col gap-1 ${
              selected === option
                ? option.type === 'NATURAL'
                  ? 'border-[#58CC02] bg-[#E5FFD1] text-[#58CC02]'
                  : option.type === 'UNDERSTANDABLE'
                  ? 'border-[#FFC800] bg-[#FFF8E1] text-[#AF8B00]'
                  : 'border-[#EA2B2B] bg-[#FFEEEE] text-[#EA2B2B]'
                : 'border-gray-100 hover:border-gray-200 active:translate-y-1 bg-white'
            } ${selected ? 'cursor-default' : ''}`}
          >
            <ClickableText 
              text={option.text} 
              className="leading-tight text-left" 
              disabled={!selected} 
              disableHover={!selected}
            />
          </button>
        ))}
      </div>

      {/* Feedback Panel */}
      {selected && (
        <div className={`p-4 rounded-xl animate-slideUp border-t-4 shadow-lg shrink-0 ${
          selected.type === 'NATURAL' ? 'bg-[#58CC02] text-white border-green-700' :
          selected.type === 'UNDERSTANDABLE' ? 'bg-[#FFC800] text-white border-orange-600' :
          'bg-[#EA2B2B] text-white border-red-700'
        }`}>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-lg">
              {selected.type === 'NATURAL' ? '✅' : selected.type === 'UNDERSTANDABLE' ? '⚠️' : '❌'}
            </span>
            <span className="font-extrabold text-xs uppercase tracking-widest">
              {selected.type === 'NATURAL' ? '完全可用' : selected.type === 'UNDERSTANDABLE' ? '稍显生硬' : '不推荐'}
            </span>
          </div>
          <p className="text-xs font-bold opacity-90 mb-3">{selected.feedback}</p>
          <button 
            onClick={handleNext} 
            className="w-full py-2 bg-white text-gray-800 rounded-lg font-bold text-sm shadow-sm active:scale-95 transition-transform"
          >
            {isLast ? "进入限时挑战" : "下一题"}
          </button>
        </div>
      )}
    </div>
  );
};

export default Step1;


import React, { useState } from 'react';
import { WordDefinition } from '../types';
import { lookupWord } from '../services/geminiService';
import { speak } from '../services/ttsService';

interface ClickableTextProps {
  text: string;
  className?: string;
  disabled?: boolean; // 禁用单词点击功能
  disableHover?: boolean; // 禁用 hover 效果
}

export const ClickableText: React.FC<ClickableTextProps> = ({ text, className, disabled = false, disableHover = false }) => {
  const [definition, setDefinition] = useState<WordDefinition | null>(null);
  const [loading, setLoading] = useState(false);

  // Split text into parts: words and non-words (spaces/punctuation)
  const words = text.split(/(\s+|[,.!?;"'()]+)/);

  const handleWordClick = async (clickedWord: string) => {
    if (disabled) return; // 如果禁用，直接返回
    
    const cleanWord = clickedWord.replace(/[^a-zA-Z']/g, '');
    if (!cleanWord) return;

    // We don't speak the word here if it's potentially part of a phrase, 
    // we'll speak the identified unit in the popup.
    setLoading(true);
    try {
      // Pass the full text as context so Gemini can detect phrases like "start off"
      const def = await lookupWord(cleanWord, text);
      setDefinition(def);
      // Speak the actual word or phrase found
      speak(def.word, 'Zephyr');
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`relative inline-block ${className}`}>
      {words.map((part, i) => {
        const isWord = /[a-zA-Z]/.test(part);
        if (isWord) {
          // 在禁用状态下，完全不应用任何交互样式
          if (disabled) {
            return <span key={i}>{part}</span>;
          }
          
          return (
            <span
              key={i}
              onClick={(e) => {
                e.stopPropagation(); // 阻止冒泡到父按钮
                handleWordClick(part);
              }}
              className={disableHover 
                ? "" 
                : "hover:text-orange-300 hover:underline decoration-orange-200 cursor-pointer transition-all active:scale-95"
              }
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  handleWordClick(part);
                }
              }}
            >
              {part}
            </span>
          );
        }
        return <span key={i}>{part}</span>;
      })}

      {(definition || loading) && (
        <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-6 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl animate-slideUp relative">
            <button 
              onClick={() => setDefinition(null)}
              className="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded-full text-gray-400 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {loading ? (
              <div className="flex flex-col items-center py-8">
                <div className="w-12 h-12 border-4 border-[#FF9600] border-t-transparent rounded-full animate-spin"></div>
                <p className="mt-4 font-bold text-gray-500 text-center px-4">正在分析语境中...<br/><span className="text-xs font-normal">识别单词及短语搭配</span></p>
              </div>
            ) : definition && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-2xl font-black text-[#FF9600] leading-tight flex-1">
                    {definition.word}
                  </h3>
                  <button 
                    onClick={() => speak(definition.word)}
                    className="p-2 bg-orange-100 text-[#FF9600] rounded-full hover:bg-orange-200 transition-colors shrink-0"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.983 5.983 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.984 3.984 0 00-1.172-2.828 1 1 0 010-1.415z" clipRule="evenodd" />
                    </svg>
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
                  <span className="text-gray-400 font-mono">[{definition.phonetic}]</span>
                  <span className="px-2 py-0.5 bg-gray-100 rounded-md text-gray-500 italic text-xs">{definition.pos}</span>
                  {definition.word.includes(' ') && (
                    <span className="px-2 py-0.5 bg-blue-50 text-blue-500 rounded-md text-[10px] uppercase tracking-wider">Phrase</span>
                  )}
                </div>
                <div className="text-xl font-extrabold text-[#4B4B4B] border-l-4 border-[#FF9600] pl-3 py-1">
                  {definition.meaning}
                </div>
                <div className="bg-orange-50 p-4 rounded-2xl italic text-gray-600 text-sm border border-orange-100">
                  <span className="block font-bold text-orange-400 mb-1 non-italic not-italic">Example:</span>
                  "{definition.example}"
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

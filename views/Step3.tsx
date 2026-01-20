
import React, { useState, useEffect, useRef } from 'react';
import { Scenario, ChatMessage, ScenarioQuestion } from '../types';
import { Button } from '../components/Layout';
import { getNPCResponse } from '../services/geminiService';
import { speak, stopAll } from '../services/ttsService';
import { ClickableText } from '../components/WordLookup';

interface Step3Props {
  scenario: Scenario;
  onFinish: (history: ChatMessage[]) => void;
  guidedQuestions?: ScenarioQuestion[];
}

const Step3: React.FC<Step3Props> = ({ scenario, onFinish, guidedQuestions = [] }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState(''); // 实时转写的中间结果
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const initializedRef = useRef(false); // 跟踪是否已初始化

  // 初始化语音识别（只执行一次）
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      console.warn('Speech Recognition API not supported in this browser');
      return;
    }

    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.continuous = true; 
    recognitionRef.current.interimResults = true; 
    recognitionRef.current.lang = 'en-US';

    recognitionRef.current.onstart = () => {
      console.log('Speech recognition started');
    };

    recognitionRef.current.onresult = (event: any) => {
      console.log('Speech recognition result received', event);
      let finalTranscript = '';
      let interimText = '';
      
      // 处理所有识别结果
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          // 最终确定的文本
          finalTranscript += transcript;
        } else {
          // 中间实时识别的文本
          interimText += transcript;
        }
      }
      
      console.log('Final:', finalTranscript, 'Interim:', interimText);
      
      // 更新中间结果（实时显示）
      setInterimTranscript(interimText);
      
      // 将最终确定的文本添加到输入框
      if (finalTranscript) {
        setInput(prev => {
          const trimmed = prev.trim();
          return trimmed + (trimmed ? ' ' : '') + finalTranscript;
        });
        // 清空中间结果
        setInterimTranscript('');
      }
    };

    recognitionRef.current.onerror = (e: any) => {
      console.error('Speech recognition error:', e.error, e);
      setIsRecording(false);
      setInterimTranscript('');
    };
    
    recognitionRef.current.onend = () => {
      console.log('Speech recognition ended');
      // 不自动重启，让用户手动控制
      setIsRecording(false);
      setInterimTranscript('');
    };

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          // 可能已经停止，忽略错误
        }
      }
    };
  }, []); // 只初始化一次

  // 初始化对话（只执行一次）
  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      const init = async () => {
        setIsTyping(true);
        try {
          const text = await getNPCResponse([], scenario.title, scenario.npcRole, guidedQuestions);
          setMessages([{ role: 'npc', text }]);
          speak(text, 'Zephyr');
        } catch (e) {
          console.error(e);
        } finally {
          setIsTyping(false);
        }
      };
      init();
    }

    return () => {
      stopAll(); // 停止所有音频播放
    };
  }, [scenario, guidedQuestions]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const toggleRecording = () => {
    if (!recognitionRef.current) {
      console.error('Speech recognition not initialized');
      alert('您的浏览器不支持语音识别功能，请使用 Chrome 或 Edge 浏览器。');
      return;
    }

    if (isRecording) {
      console.log('Stopping speech recognition...');
      try {
        recognitionRef.current.stop();
      } catch (e) {
        console.error('Error stopping recognition:', e);
      }
      setIsRecording(false);
      setInterimTranscript('');
    } else {
      console.log('Starting speech recognition...');
      setIsRecording(true);
      setInterimTranscript('');
      try {
        recognitionRef.current.start();
      } catch (e: any) {
        console.error('Error starting recognition:', e);
        setIsRecording(false);
        if (e.message?.includes('already started')) {
          // 如果已经在运行，先停止再启动
          recognitionRef.current.stop();
          setTimeout(() => {
            try {
              recognitionRef.current.start();
              setIsRecording(true);
            } catch (err) {
              console.error('Retry failed:', err);
              alert('启动录音失败，请重试');
            }
          }, 100);
        } else {
          alert('启动录音失败：' + e.message);
        }
      }
    }
  };

  const handleSend = async () => {
    const userMsg = input.trim();
    if (!userMsg) return;
    
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      setInterimTranscript(''); // 清空中间结果
    }

    const newMessages: ChatMessage[] = [...messages, { role: 'user', text: userMsg }];
    setMessages(newMessages);
    setInput('');
    setInterimTranscript(''); // 清空中间结果
    setIsTyping(true);

    try {
      const npcText = await getNPCResponse(
        newMessages.map(m => ({ role: m.role, text: m.text })),
        scenario.title,
        scenario.npcRole,
        guidedQuestions
      );
      setMessages([...newMessages, { role: 'npc', text: npcText }]);
      speak(npcText, 'Zephyr');
    } catch (e) {
      console.error(e);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] animate-fadeIn">
      <div className="bg-orange-50 p-4 rounded-2xl mb-4 flex items-center gap-4 border border-orange-100 shrink-0">
        <div className="text-3xl leading-none flex-shrink-0">{scenario.icon}</div>
        <div className="flex-1">
          <h3 className="font-bold text-[#FF9600]">{scenario.npcRole}</h3>
          <p className="text-xs text-orange-400 italic">实战演练中 · 尝试用简单句完成沟通</p>
        </div>
        <button 
          onClick={() => onFinish(messages)} 
          className="bg-white text-orange-500 border-2 border-orange-100 px-4 py-2 rounded-xl text-sm font-bold duo-shadow hover:bg-orange-50 active:translate-y-1 transition-all"
        >
          结束对话
        </button>
      </div>

      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto space-y-4 px-2 py-4 scroll-smooth no-scrollbar"
      >
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className="flex flex-col max-w-[80%]">
              <div className={`p-4 rounded-2xl font-bold shadow-sm ${
                msg.role === 'user' 
                  ? 'bg-[#FF9600] text-white rounded-br-none shadow-orange-200' 
                  : 'bg-white border-2 border-gray-100 text-[#4B4B4B] rounded-bl-none'
              }`}>
                <ClickableText text={msg.text} />
              </div>
              {msg.role === 'npc' && (
                <button 
                  onClick={() => speak(msg.text, 'Zephyr')}
                  className="mt-1 self-start text-xs font-bold text-gray-400 hover:text-orange-400 flex items-center gap-1 transition-colors"
                >
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M11 5a1 1 0 011 1v8a1 1 0 01-2 0V6a1 1 0 011-1zM14 7a1 1 0 10-2 0v6a1 1 0 102 0V7zM6 8a1 1 0 00-1 1v2a1 1 0 002 0V9a1 1 0 00-1-1z" />
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-2 0a6 6 0 11-12 0 6 6 0 0112 0z" clipRule="evenodd" />
                  </svg>
                  重读
                </button>
              )}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-white border-2 border-gray-100 p-4 rounded-2xl rounded-bl-none flex gap-1 shadow-sm">
              <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce [animation-delay:0.2s]"></div>
              <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce [animation-delay:0.4s]"></div>
            </div>
          </div>
        )}
      </div>

      <div className="pt-4 flex flex-col gap-3 shrink-0">
        {isRecording && (
          <div className="flex items-center justify-center gap-2 text-red-500 font-bold text-sm animate-pulse mb-1">
            <span className="w-2 h-2 bg-red-500 rounded-full"></span>
            录音中... 请手动点击图标停止
          </div>
        )}
        <div className="flex gap-2 items-end justify-center">
          <div className="flex-1 bg-gray-100 rounded-2xl overflow-hidden focus-within:ring-2 focus-within:ring-[#FF9600] transition-all flex items-end relative">
            <textarea
              value={input + (interimTranscript ? ' ' + interimTranscript : '')}
              onChange={(e) => {
                // 只更新已确定的文本部分
                if (!isRecording) {
                  setInput(e.target.value);
                }
              }}
              placeholder="请输入或点击麦克风说话..."
              className="w-full p-4 bg-transparent outline-none font-bold resize-none h-[56px] min-h-[56px] max-h-32 leading-tight"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              readOnly={isRecording}
            />
            {interimTranscript && (
              <div className="absolute right-2 top-2 text-[10px] text-orange-500 font-bold">
                实时识别中...
              </div>
            )}
          </div>
          
          <div className="flex gap-2 h-[56px] items-center">
            <button 
              onClick={toggleRecording}
              className={`h-[56px] w-[56px] flex items-center justify-center rounded-2xl transition-all shadow-md active:translate-y-1 ${
                isRecording ? 'bg-red-500 text-white animate-pulse' : 'bg-orange-100 text-[#FF9600] hover:bg-orange-200'
              }`}
              title={isRecording ? "停止录音" : "开始录音"}
            >
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4z" />
                <path d="M5.5 8a.5.5 0 01.5.5 4.5 4.5 0 109 0a.5.5 0 011 0a5.5 5.5 0 01-11 0a.5.5 0 01.5-.5z" />
              </svg>
            </button>
            <button 
              onClick={handleSend}
              disabled={!input.trim() || isTyping}
              className="h-[56px] w-[56px] flex items-center justify-center bg-[#FF9600] text-white rounded-2xl shadow-md disabled:opacity-50 active:translate-y-1 transition-all"
            >
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Step3;


import React, { useState } from 'react';
import { Scenario, Difficulty, Theme } from '../types';
import { Button } from '../components/Layout';
import { THEMES } from '../constants';

interface HomeProps {
  scenarios: Scenario[];
  onStart: (s: Scenario, d: Difficulty) => void;
}

const Home: React.FC<HomeProps> = ({ scenarios, onStart }) => {
  const [activeThemeId, setActiveThemeId] = useState<string>(THEMES[0].id);
  const [selectedScenario, setSelectedScenario] = useState<Scenario | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>('ENTRY');

  const filteredScenarios = scenarios.filter(s => s.themeId === activeThemeId);

  const difficulties: { id: Difficulty; label: string; time: string; desc: string }[] = [
    { id: 'ENTRY', label: '入门', time: '40s', desc: '不急，慢慢说' },
    { id: 'INTERMEDIATE', label: '中级', time: '20s', desc: '正常对话节奏' },
    { id: 'ADVANCED', label: '高级', time: '10s', desc: '像母语者一样反应' }
  ];

  if (selectedScenario) {
    return (
      <div className="space-y-6 py-4 animate-fadeIn">
        <button onClick={() => setSelectedScenario(null)} className="text-[#FF9600] font-bold flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          返回选择
        </button>

        <div className="text-center space-y-2">
          <div className="text-6xl leading-none inline-block">{selectedScenario.icon}</div>
          <h2 className="text-2xl font-extrabold text-[#4B4B4B]">{selectedScenario.title}</h2>
          <p className="text-gray-500 text-sm px-4">{selectedScenario.description}</p>
        </div>

        <div className="space-y-3">
          <h4 className="font-bold text-gray-700 text-center text-sm">选择挑战难度</h4>
          <div className="grid grid-cols-1 gap-2">
            {difficulties.map((d) => (
              <button
                key={d.id}
                onClick={() => setDifficulty(d.id)}
                className={`p-3 border-2 rounded-2xl flex items-center justify-between transition-all ${
                  difficulty === d.id ? 'border-[#FF9600] bg-orange-50' : 'border-gray-100 bg-white hover:border-gray-200'
                }`}
              >
                <div className="text-left">
                  <div className="font-extrabold text-[#4B4B4B] text-sm">{d.label}</div>
                  <div className="text-[10px] text-gray-500">{d.desc}</div>
                </div>
                <div className="bg-orange-100 text-[#FF9600] px-2 py-0.5 rounded-full text-[10px] font-bold">
                  {d.time}
                </div>
              </button>
            ))}
          </div>
        </div>

        <Button onClick={() => onStart(selectedScenario, difficulty)}>
          开始训练
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 py-2">
      <div className="px-1">
        <h1 className="text-3xl font-extrabold text-[#4B4B4B]">准备开口说吗？</h1>
        <p className="text-gray-500 text-sm">选择主题，开启沉浸式实战</p>
      </div>

      {/* Theme Tabs - Horizontal Scroll (Hidden Scrollbar) */}
      <div className="flex overflow-x-auto gap-2 pb-2 px-1 no-scrollbar -mx-6 px-6">
        {THEMES.map((theme) => (
          <button
            key={theme.id}
            onClick={() => setActiveThemeId(theme.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-full whitespace-nowrap font-bold text-sm transition-all duo-shadow ${
              activeThemeId === theme.id 
                ? 'bg-[#FF9600] text-white' 
                : 'bg-white text-gray-500 border-2 border-gray-100'
            }`}
          >
            <span>{theme.icon}</span>
            <span>{theme.name}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3">
        {filteredScenarios.map((scenario) => (
          <button
            key={scenario.id}
            onClick={() => setSelectedScenario(scenario)}
            className="flex items-center p-4 bg-white border-2 border-gray-100 rounded-2xl hover:border-[#FF9600] hover:bg-orange-50 transition-all text-left duo-shadow group"
          >
            <div className="text-4xl mr-4 group-hover:scale-110 transition-transform leading-none flex-shrink-0">{scenario.icon}</div>
            <div className="flex-1">
              <h3 className="text-base font-bold text-[#4B4B4B]">{scenario.title}</h3>
              <p className="text-xs text-gray-400 line-clamp-1">{scenario.description}</p>
            </div>
            <div className="ml-2">
              <svg className="w-5 h-5 text-gray-300 group-hover:text-[#FF9600]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </button>
        ))}
      </div>

      <div className="bg-orange-50 p-4 rounded-2xl border-2 border-orange-100 mt-4">
        <h4 className="font-bold text-orange-700 text-xs flex items-center gap-2 mb-1">
          💡 为什么用这套流程？
        </h4>
        <p className="text-orange-600 text-[10px] leading-relaxed">
          我们不教语法。通过"识别 → 反应 → 实战"三段式流程，帮你激活大脑中沉睡的英语知识。
        </p>
      </div>
    </div>
  );
};

export default Home;
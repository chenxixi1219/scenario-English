
import React from 'react';
import { HistoryRecord } from '../types';

interface ReviewProps {
  records: HistoryRecord[];
  onSelect: (record: HistoryRecord) => void;
}

const Review: React.FC<ReviewProps> = ({ records, onSelect }) => {
  if (records.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center animate-fadeIn">
        <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-6">
          <svg className="w-12 h-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h3 className="text-xl font-extrabold text-[#4B4B4B]">暂无回顾记录</h3>
        <p className="text-gray-400 mt-2 font-bold">完成场景训练后，对话复盘将保存在这里</p>
      </div>
    );
  }

  const uniqueRecords = records.filter((record, index, self) =>
    index === self.findIndex((r) => r.id === record.id)
  );
  
  const sortedRecords = [...uniqueRecords].sort((a, b) => b.timestamp - a.timestamp);

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      <div className="space-y-1 px-1">
        <h2 className="text-3xl font-black text-[#4B4B4B]">回顾记录</h2>
        <p className="text-gray-500 font-bold">温故而知新，每一次开口都是进步</p>
      </div>

      <div className="grid gap-4">
        {sortedRecords.map((record) => {
          const date = new Date(record.timestamp);
          const dateStr = `${date.getMonth() + 1}/${date.getDate()} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
          
          return (
            <button
              key={record.id}
              onClick={() => onSelect(record)}
              className="w-full flex items-center p-5 bg-white border-2 border-gray-100 rounded-[32px] hover:border-[#FF9600] hover:bg-orange-50 transition-all text-left duo-shadow group active:translate-y-1"
            >
              <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center text-4xl group-hover:scale-110 transition-transform shadow-inner">
                {record.scenario.icon}
              </div>
              <div className="ml-4 flex-1">
                <h4 className="font-black text-lg text-[#4B4B4B] group-hover:text-[#FF9600] transition-colors">
                  {record.scenario.title}
                </h4>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider">{dateStr}</span>
                  <div className="w-1 h-1 bg-gray-200 rounded-full"></div>
                  <span className="text-[10px] font-black text-orange-400 uppercase tracking-widest">{record.history.length} 轮对话</span>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <div className="flex items-center gap-1 bg-orange-100 px-3 py-1 rounded-full border border-orange-200">
                   <span className="text-sm">💎</span>
                   <span className="font-black text-[#FF9600] text-sm tabular-nums">{record.coins || 0}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default Review;

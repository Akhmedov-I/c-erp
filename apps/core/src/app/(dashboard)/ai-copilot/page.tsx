'use client';
import { Bot, Sparkles } from 'lucide-react';
import { useState } from 'react';

export default function AICopilotPage() {
  const [query, setQuery] = useState('');

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Bot className="w-6 h-6 text-brand-400" /> AI Copilot
          </h1>
          <p className="text-slate-400 text-sm mt-1">RAG-ассистент на базе корпоративных данных PBG</p>
        </div>
        <span className="badge-amber flex items-center gap-1.5"><Sparkles className="w-3 h-3" /> Gemini AI</span>
      </div>

      <div className="glass p-6 rounded-2xl space-y-4">
        <div className="flex gap-3">
          <div className="w-8 h-8 rounded-full bg-brand-700 flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1 bg-white rounded-xl p-4 text-sm text-slate-700 leading-relaxed">
            Здравствуйте! Я AI Copilot системы PBG ERP. Задайте вопрос по любому модулю системы, нормативам (ШНК, ТК РУз), или попросите найти документы. Например:<br/><br/>
            <span className="text-brand-300">«Покажи статус бюджета проекта Навои–Бухара»</span><br/>
            <span className="text-brand-300">«Как оформить ЭСФ для субподрядчика?»</span><br/>
            <span className="text-brand-300">«Какие аттестации нужны для огневых работ?»</span>
          </div>
        </div>

        <div className="flex gap-2 mt-4">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Задайте вопрос системе..."
            className="input flex-1"
          />
          <button className="btn-primary px-5">
            <Sparkles className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-slate-600 text-center">AI Copilot с RAG — Фаза 7. Сейчас в разработке.</p>
      </div>
    </div>
  );
}

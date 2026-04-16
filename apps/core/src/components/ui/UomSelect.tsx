'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Check, ChevronDown, Plus } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const COMMON_UOMS = [
  { id: 'шт', label: 'шт', description: 'Штука' },
  { id: 'кг', label: 'кг', description: 'Килограмм' },
  { id: 'т', label: 'т', description: 'Тонна' },
  { id: 'м', label: 'м', description: 'Метр' },
  { id: 'м2', label: 'м2', description: 'Метр квадратный' },
  { id: 'м3', label: 'м3', description: 'Метр кубический' },
  { id: 'п.м.', label: 'п.м.', description: 'Погонный метр' },
  { id: 'компл', label: 'компл', description: 'Комплект' },
  { id: 'упак', label: 'упак', description: 'Упаковка' },
  { id: 'пачка', label: 'пачка', description: 'Пачка' },
  { id: 'рулон', label: 'рулон', description: 'Рулон' },
  { id: 'бухта', label: 'бухта', description: 'Бухта' },
  { id: 'мешок', label: 'мешок', description: 'Мешок' },
  { id: 'литр', label: 'л', description: 'Литр' },
  { id: 'рейс', label: 'рейс', description: 'Рейс' },
  { id: 'усл. ед', label: 'усл. ед', description: 'Условная единица' },
  { id: 'час', label: 'час', description: 'Час' },
  { id: 'смена', label: 'смена', description: 'Смена' },
];

interface UomSelectProps {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  placeholder?: string;
}

export function UomSelect({ value, onChange, required, placeholder = 'шт' }: UomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Filter based on the value currently typed or existing
  const filteredUoms = COMMON_UOMS.filter(uom => 
    uom.label.toLowerCase().includes(value.toLowerCase()) ||
    uom.description.toLowerCase().includes(value.toLowerCase())
  );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (uomLabel: string) => {
    onChange(uomLabel);
    setIsOpen(false);
  };

  return (
    <div className="relative w-full" ref={containerRef}>
      <div 
        className={cn(
          "input-field flex items-center justify-between group pr-2 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 transition-all",
          isOpen && "ring-2 ring-blue-500 border-blue-500 shadow-sm"
        )}
      >
        <input
          required={required}
          type="text"
          className="bg-transparent border-none outline-none w-full text-sm p-0 placeholder:text-slate-400 font-medium h-6"
          placeholder={placeholder}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onClick={() => setIsOpen(true)}
        />
        <ChevronDown className={cn(
          "flex-shrink-0 w-4 h-4 text-slate-400 transition-transform duration-200 pointer-events-none",
          isOpen && "rotate-180 text-blue-500"
        )} />
      </div>

      {isOpen && (
        <div className="absolute z-50 w-[240px] mt-1 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 slide-in-from-top-2 duration-150 origin-top">
          <div className="max-h-[220px] overflow-y-auto custom-scrollbar p-1">
            {filteredUoms.length > 0 ? (
              filteredUoms.map((uom) => (
                <button
                  key={uom.id}
                  type="button"
                  className={cn(
                    "w-full flex items-center justify-between px-3 py-2 text-sm rounded-lg text-left transition-colors",
                    value.toLowerCase() === uom.label.toLowerCase() 
                      ? "bg-blue-50 text-blue-700 font-medium" 
                      : "text-slate-700 hover:bg-slate-50"
                  )}
                  onClick={() => handleSelect(uom.label)}
                >
                  <div className="flex flex-col">
                    <span className="text-sm">{uom.label}</span>
                    <span className="text-[10px] text-slate-400 font-normal uppercase tracking-tight">{uom.description}</span>
                  </div>
                  {value.toLowerCase() === uom.label.toLowerCase() && <Check className="w-3.5 h-3.5" />}
                </button>
              ))
            ) : (
              <div className="px-3 py-4 text-center">
                <p className="text-xs text-slate-400">Нажмите Enter или выберите другое</p>
                <div 
                  className="mt-2 text-xs text-blue-600 font-semibold flex items-center justify-center gap-1 opacity-70"
                >
                  <Plus className="w-3 h-3" /> Своё: {value}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

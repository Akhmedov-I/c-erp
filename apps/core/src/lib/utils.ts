import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(
  amount: number,
  currency: string = 'UZS',
  locale: string = 'ru-UZ'
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(dateStr: string, locale: string = 'ru-RU'): string {
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(dateStr));
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();
}

export function calculateCPI(earnedValue: number, actualCost: number): number {
  if (actualCost === 0) return 0;
  return earnedValue / actualCost;
}

export function calculateSPI(earnedValue: number, plannedValue: number): number {
  if (plannedValue === 0) return 0;
  return earnedValue / plannedValue;
}

export function getHealthColor(value: number, threshold: { good: number; warning: number }): string {
  if (value >= threshold.good)   return 'text-emerald-400';
  if (value >= threshold.warning) return 'text-amber-400';
  return 'text-red-400';
}

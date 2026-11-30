import { Check } from 'lucide-react';

interface SelectionOptionCardProps<T extends string> {
  value: T;
  label: string;
  isSelected: boolean;
  onSelect: (value: T) => void;
}

export function SelectionOptionCard<T extends string>({
  value,
  label,
  isSelected,
  onSelect,
}: SelectionOptionCardProps<T>) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isSelected}
      onClick={() => onSelect(value)}
      className={`group flex min-h-[54px] w-full items-center gap-4 rounded-xl border px-4 py-3 text-left transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050B18] ${
        isSelected
          ? 'border-[#00C6E8]/60 bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white shadow-[0_10px_28px_-8px_rgba(0,198,232,0.5)]'
          : 'border-[#1C2E52] bg-[#0D1729] text-white hover:border-[#1261FF]/60 hover:bg-[#12203A]'
      }`}
    >
      {/* Radio Indicator Circle */}
      <span
        aria-hidden="true"
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-all duration-200 ${
          isSelected
            ? 'scale-100 bg-white shadow-sm'
            : 'border-2 border-[#334D7A] bg-transparent group-hover:border-[#00C6E8]/70'
        }`}
      >
        <Check
          className={`h-3.5 w-3.5 stroke-[3] text-[#1261FF] transition-all duration-200 ${
            isSelected ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
          }`}
        />
      </span>

      {/* Option Label */}
      <span
        className={`text-[15px] sm:text-[16px] leading-snug tracking-[0.005em] transition-colors duration-200 ${
          isSelected ? 'font-semibold text-white' : 'font-medium text-white'
        }`}
      >
        {label}
      </span>
    </button>
  );
}

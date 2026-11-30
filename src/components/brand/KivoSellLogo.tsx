import type { FC } from 'react';

interface KivoSellLogoProps {
  showWordmark?: boolean;
  size?: 'md' | 'lg';
}

export const KivoSellLogo: FC<KivoSellLogoProps> = ({
  showWordmark = true,
  size = 'lg',
}) => {
  const iconDimensions = size === 'lg' ? 'h-16 w-16' : 'h-12 w-12';

  return (
    <div className="flex flex-col items-center text-center select-none">
      {/* Geometric KivoSell Digital Catalogue Emblem */}
      <div
        className={`relative flex items-center justify-center rounded-2xl bg-gradient-to-br from-[#0F2142] to-[#081226] p-3 border border-cyan-400/20 shadow-[0_12px_36px_-10px_rgba(6,182,212,0.28)] ${iconDimensions}`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full"
        >
          <defs>
            <linearGradient
              id="kivosell-spine"
              x1="8"
              y1="6"
              x2="20"
              y2="42"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>
            <linearGradient
              id="kivosell-fold"
              x1="18"
              y1="8"
              x2="40"
              y2="40"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#22D3EE" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
          </defs>

          {/* Left catalogue spine forming vertical stem of K */}
          <rect
            x="9"
            y="8"
            width="8.5"
            height="32"
            rx="3.5"
            fill="url(#kivosell-spine)"
          />

          {/* Upper angled catalogue page */}
          <path
            d="M20.5 22.5L32.8 9.2C33.9 8.0 35.8 8.0 36.9 9.1L39.4 11.6C40.5 12.7 40.5 14.5 39.4 15.6L28.8 26.2L20.5 22.5Z"
            fill="url(#kivosell-fold)"
          />

          {/* Lower angled storefront ribbon */}
          <path
            d="M20.5 25.5L28.8 21.8L39.4 32.4C40.5 33.5 40.5 35.3 39.4 36.4L36.9 38.9C35.8 40.0 33.9 40.0 32.8 38.8L20.5 25.5Z"
            fill="#0EA5E9"
            fillOpacity="0.92"
          />

          {/* Crisp central geometric highlight */}
          <circle cx="24.5" cy="24" r="2.2" fill="#E0F2FE" />
        </svg>
      </div>

      {showWordmark && (
        <div className="mt-5 flex flex-col items-center">
          <h1 className="font-display text-3xl sm:text-[2.125rem] font-bold tracking-tight text-white">
            Kivo<span className="bg-gradient-to-r from-sky-400 to-cyan-300 bg-clip-text text-transparent">Sell</span>
          </h1>
          <p className="mt-1.5 text-sm sm:text-[15px] font-medium tracking-[0.02em] text-slate-400">
            Smart Digital Catalogue
          </p>
        </div>
      )}
    </div>
  );
};

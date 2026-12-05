import React from 'react';
import { DishId, DrinkId } from '../types/game';

interface DishIllustrationProps {
  dishId: DishId;
  className?: string;
  burnt?: boolean;
}

export const DishIllustration: React.FC<DishIllustrationProps> = ({
  dishId,
  className = 'w-12 h-12',
  burnt = false,
}) => {
  const filterClass = burnt ? 'brightness-50 contrast-125 grayscale-[40%]' : '';

  switch (dishId) {
    case 'classic_burger':
      return (
        <svg
          viewBox="0 0 64 64"
          className={`${className} ${filterClass}`}
          aria-hidden="true"
        >
          {/* Top bun */}
          <path
            d="M12 28 C12 14, 52 14, 52 28 Z"
            fill="#E09F5A"
            stroke="#5C3A1E"
            strokeWidth="2.2"
          />
          <circle cx="24" cy="21" r="1.4" fill="#FFF3D6" />
          <circle cx="33" cy="19" r="1.4" fill="#FFF3D6" />
          <circle cx="41" cy="22" r="1.4" fill="#FFF3D6" />
          {/* Lettuce */}
          <path
            d="M10 31 Q16 27 22 31 T34 31 T46 31 T54 31"
            fill="none"
            stroke="#22C55E"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {/* Cheese */}
          <polygon
            points="13,33 51,33 48,39 34,37 22,40 16,36"
            fill="#FBBF24"
          />
          {/* Patty */}
          <rect
            x="11"
            y="36"
            width="42"
            height="9"
            rx="4.5"
            fill={burnt ? '#292524' : '#7C3E26'}
            stroke="#3B1D11"
            strokeWidth="2"
          />
          {/* Bottom bun */}
          <path
            d="M13 46 L51 46 C51 52, 46 54, 32 54 C18 54, 13 52, 13 46 Z"
            fill="#D9924C"
            stroke="#5C3A1E"
            strokeWidth="2.2"
          />
        </svg>
      );

    case 'double_burger':
      return (
        <svg
          viewBox="0 0 64 64"
          className={`${className} ${filterClass}`}
          aria-hidden="true"
        >
          <path
            d="M12 23 C12 11, 52 11, 52 23 Z"
            fill="#E09F5A"
            stroke="#5C3A1E"
            strokeWidth="2.2"
          />
          <circle cx="25" cy="17" r="1.3" fill="#FFF3D6" />
          <circle cx="38" cy="17" r="1.3" fill="#FFF3D6" />
          <rect
            x="11"
            y="24"
            width="42"
            height="7.5"
            rx="3.5"
            fill={burnt ? '#292524' : '#7C3E26'}
            stroke="#3B1D11"
            strokeWidth="2"
          />
          <rect x="13" y="31.5" width="38" height="3.5" rx="1.5" fill="#FBBF24" />
          <rect
            x="11"
            y="35"
            width="42"
            height="8"
            rx="4"
            fill={burnt ? '#1C1917' : '#6A321D'}
            stroke="#3B1D11"
            strokeWidth="2"
          />
          <path
            d="M10 44 Q18 41 26 44 T42 44 T54 44"
            fill="none"
            stroke="#22C55E"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M13 46 L51 46 C51 52, 46 54, 32 54 C18 54, 13 52, 13 46 Z"
            fill="#D9924C"
            stroke="#5C3A1E"
            strokeWidth="2.2"
          />
        </svg>
      );

    case 'hotdog':
      return (
        <svg
          viewBox="0 0 64 64"
          className={`${className} ${filterClass}`}
          aria-hidden="true"
        >
          <rect
            x="8"
            y="25"
            width="48"
            height="20"
            rx="10"
            fill="#E5A55D"
            stroke="#5C3A1E"
            strokeWidth="2.2"
          />
          <rect
            x="6"
            y="29"
            width="52"
            height="11"
            rx="5.5"
            fill={burnt ? '#292524' : '#C24127'}
            stroke="#5A1C0E"
            strokeWidth="2"
          />
          <path
            d="M12 34 Q18 30 24 34 T36 34 T48 34 T53 33"
            fill="none"
            stroke="#FBBF24"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'kebda':
      return (
        <svg
          viewBox="0 0 64 64"
          className={`${className} ${filterClass}`}
          aria-hidden="true"
        >
          <path
            d="M10 34 C10 22, 54 22, 54 34 L50 48 C50 51, 14 51, 14 48 Z"
            fill="#EBD3AC"
            stroke="#6E4E2E"
            strokeWidth="2.2"
          />
          <ellipse
            cx="24"
            cy="33"
            rx="7"
            ry="4.5"
            fill={burnt ? '#292524' : '#6D2E25'}
          />
          <ellipse
            cx="36"
            cy="32"
            rx="8"
            ry="4.5"
            fill={burnt ? '#1C1917' : '#5E241C'}
          />
          <ellipse
            cx="43"
            cy="35"
            rx="6"
            ry="4"
            fill={burnt ? '#292524' : '#7A352A'}
          />
          <path
            d="M17 31 Q28 26 42 32"
            fill="none"
            stroke="#22C55E"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'kofta':
      return (
        <svg
          viewBox="0 0 64 64"
          className={`${className} ${filterClass}`}
          aria-hidden="true"
        >
          <ellipse
            cx="32"
            cy="36"
            rx="24"
            ry="15"
            fill="#F8FAFC"
            stroke="#CBD5E1"
            strokeWidth="2"
          />
          <rect
            x="15"
            y="24"
            width="34"
            height="8"
            rx="4"
            transform="rotate(-8 32 28)"
            fill={burnt ? '#292524' : '#7D3B26'}
            stroke="#3B1D11"
            strokeWidth="1.8"
          />
          <rect
            x="15"
            y="34"
            width="34"
            height="8"
            rx="4"
            transform="rotate(-8 32 38)"
            fill={burnt ? '#1C1917' : '#6A301D'}
            stroke="#3B1D11"
            strokeWidth="1.8"
          />
          <circle cx="45" cy="40" r="3" fill="#22C55E" />
          <circle cx="20" cy="41" r="2.5" fill="#EF4444" />
        </svg>
      );

    case 'steak':
      return (
        <svg
          viewBox="0 0 64 64"
          className={`${className} ${filterClass}`}
          aria-hidden="true"
        >
          <ellipse
            cx="32"
            cy="36"
            rx="25"
            ry="15"
            fill="#F8FAFC"
            stroke="#CBD5E1"
            strokeWidth="2"
          />
          <path
            d="M15 35 C15 24, 38 20, 48 29 C53 34, 49 44, 36 44 C22 44, 15 41, 15 35 Z"
            fill={burnt ? '#292524' : '#8B322C'}
            stroke="#421613"
            strokeWidth="2.2"
          />
          <line
            x1="23"
            y1="28"
            x2="31"
            y2="39"
            stroke="#421613"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <line
            x1="31"
            y1="26"
            x2="39"
            y2="38"
            stroke="#421613"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="44" cy="31" r="3.2" fill="#FDE047" />
        </svg>
      );
  }
};

export const DrinkIllustration: React.FC<{
  drinkId: DrinkId;
  className?: string;
}> = ({ drinkId, className = 'w-8 h-8' }) => {
  if (drinkId === 'none') return null;

  const fillMap: Record<Exclude<DrinkId, 'none'>, string> = {
    mango: '#F59E0B',
    lemon_mint: '#10B981',
    cola: '#991B1B',
  };

  return (
    <svg viewBox="0 0 40 48" className={className} aria-hidden="true">
      {/* Straw */}
      <path
        d="M24 14 L29 4 L34 5"
        fill="none"
        stroke="#DC2626"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Cup body */}
      <polygon
        points="9,14 31,14 27,42 13,42"
        fill={fillMap[drinkId]}
        stroke="#334155"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Rim */}
      <rect
        x="7.5"
        y="12"
        width="25"
        height="4"
        rx="2"
        fill="#FFFFFF"
        stroke="#334155"
        strokeWidth="1.8"
      />
      {drinkId === 'lemon_mint' && (
        <circle cx="20" cy="26" r="4" fill="#D1FAE5" opacity="0.85" />
      )}
    </svg>
  );
};

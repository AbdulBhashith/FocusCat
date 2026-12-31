import React from 'react';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import type { FoodId } from '@/domain/types';

interface FoodSvgProps {
  foodId: FoodId;
  size?: number;
}

export function FoodSvg({ foodId, size = 56 }: FoodSvgProps) {
  switch (foodId) {
    case 'food-milk':
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
          <Ellipse cx="32" cy="55" rx="16" ry="4" fill="#B8CBE0" opacity={0.45} />
          {/* Cute glass milk bottle */}
          <Path
            d="M24 14 H40 V22 L46 31 V50 C46 53 43 55 40 55 H24 C21 55 18 53 18 50 V31 L24 22 Z"
            fill="#FFFFFF"
            stroke="#6E99C0"
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
          {/* Milk fill inside */}
          <Path
            d="M20 35 C25 32 39 38 44 35 V49 C44 51.5 42 53 39.5 53 H24.5 C22 53 20 51.5 20 49 Z"
            fill="#F2F7FC"
          />
          {/* Sky label band */}
          <Rect x="20" y="38" width="24" height="10" rx="3" fill="#B9DDF6" />
          <Circle cx="32" cy="43" r="3.2" fill="#FFFFFF" />
          {/* Bottle cap */}
          <Rect x="22" y="9" width="20" height="7" rx="3.5" fill="#FF9870" stroke="#C8633C" strokeWidth={2} />
          <Path d="M24 31 V40" stroke="#D9ECFA" strokeWidth={2.4} strokeLinecap="round" />
        </Svg>
      );

    case 'food-salmon':
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
          <Ellipse cx="32" cy="51" rx="22" ry="6" fill="#E3C7B3" opacity={0.42} />
          {/* Plate */}
          <Ellipse cx="32" cy="44" rx="24" ry="11" fill="#FFFDF9" stroke="#DFCCB8" strokeWidth={2.2} />
          {/* Salmon fillet */}
          <Path
            d="M14 40 C14 29 24 21 38 22 C47 23 51 31 48 40 C43 46 21 46 14 40 Z"
            fill="#FF9875"
            stroke="#CC6242"
            strokeWidth={2.4}
            strokeLinejoin="round"
          />
          {/* Marble stripes */}
          <Path d="M21 30 Q26 36 22 42" stroke="#FFE1D4" strokeWidth={2.8} strokeLinecap="round" fill="none" />
          <Path d="M30 25 Q35 34 31 43" stroke="#FFE1D4" strokeWidth={2.8} strokeLinecap="round" fill="none" />
          <Path d="M39 26 Q43 34 40 42" stroke="#FFE1D4" strokeWidth={2.8} strokeLinecap="round" fill="none" />
          {/* Herb sprig */}
          <Path d="M44 22 Q50 16 53 23 Q47 26 44 22 Z" fill="#7CC491" stroke="#4B8E5F" strokeWidth={1.6} />
        </Svg>
      );

    case 'food-meat':
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
          <Ellipse cx="32" cy="52" rx="22" ry="5.5" fill="#DFC0C6" opacity={0.42} />
          {/* Bone sticking out left */}
          <Path d="M12 24 C8 22 8 28 11 30 C8 32 8 38 14 36 L24 34 L22 25 Z" fill="#FFFDF8" stroke="#BBA899" strokeWidth={2} strokeLinejoin="round" />
          {/* Juicy steak cut */}
          <Path
            d="M17 31 C17 20 28 14 41 16 C51 18 56 26 54 36 C52 46 40 50 28 48 C20 46 17 39 17 31 Z"
            fill="#E87A88"
            stroke="#B64E5D"
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
          <Path
            d="M23 31 C23 24 31 20 40 21 C47 22 49 28 48 35 C47 41 38 44 30 43 C25 42 23 37 23 31 Z"
            fill="#D46170"
          />
          {/* Bone marrow circle */}
          <Ellipse cx="31" cy="30" rx="5.5" ry="4.5" fill="#FFFBF5" stroke="#F8CED4" strokeWidth={2} />
          {/* Gloss shine */}
          <Path d="M40 24 Q45 25 46 31" stroke="#FBD3D9" strokeWidth={2.6} strokeLinecap="round" fill="none" />
        </Svg>
      );

    default:
      return null;
  }
}

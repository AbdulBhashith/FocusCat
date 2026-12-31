import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import type { ShopItemId } from '@/domain/types';

interface GardenDecorProps {
  itemId: ShopItemId;
  size?: number;
}

export function GardenDecorSvg({ itemId, size = 64 }: GardenDecorProps) {
  switch (itemId) {
    case 'toy-yarn':
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
          <Ellipse cx="30" cy="52" rx="18" ry="4" fill="#B69F88" opacity={0.3} />
          <Circle cx="30" cy="34" r="18" fill="#FF8A5B" stroke="#C95F35" strokeWidth={2.2} />
          <Path d="M16 26 Q32 32 45 24" stroke="#FFD6C2" strokeWidth={2.8} strokeLinecap="round" fill="none" />
          <Path d="M13 36 Q30 43 47 33" stroke="#FFD6C2" strokeWidth={2.8} strokeLinecap="round" fill="none" />
          <Path d="M20 46 Q32 41 42 46" stroke="#FFD6C2" strokeWidth={2.6} strokeLinecap="round" fill="none" />
          <Path d="M43 44 Q54 52 57 42 Q59 35 54 33" stroke="#FF8A5B" strokeWidth={3.2} strokeLinecap="round" fill="none" />
        </Svg>
      );

    case 'toy-feather':
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
          <Ellipse cx="30" cy="56" rx="16" ry="3.5" fill="#89B182" opacity={0.3} />
          <Path d="M16 54 L42 16" stroke="#C59C72" strokeWidth={4} strokeLinecap="round" />
          <Path d="M42 16 Q50 22 44 36" stroke="#F499AA" strokeWidth={2.2} fill="none" />
          <Path d="M44 34 Q36 28 38 44 Q48 44 44 34 Z" fill="#F499AA" stroke="#C66478" strokeWidth={1.6} />
          <Path d="M44 34 Q54 30 56 44 Q46 47 44 34 Z" fill="#A8D1F2" stroke="#5A91BE" strokeWidth={1.6} />
          <Circle cx="44" cy="34" r="3" fill="#F8C957" />
        </Svg>
      );

    case 'toy-mouse':
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
          <Ellipse cx="32" cy="49" rx="18" ry="4" fill="#B69F88" opacity={0.3} />
          <Path d="M44 41 Q56 44 55 34 Q54 27 49 28" stroke="#E892A2" strokeWidth={2.8} strokeLinecap="round" fill="none" />
          <Path d="M14 43 C14 30 25 23 36 24 C45 25 49 34 48 43 Z" fill="#B8B0C2" stroke="#6F667A" strokeWidth={2.2} />
          <Circle cx="24" cy="24" r="6.5" fill="#B8B0C2" stroke="#6F667A" strokeWidth={2} />
          <Circle cx="24" cy="24" r="3.4" fill="#F4B2BE" />
          <Circle cx="15" cy="41" r="3.2" fill="#F499AA" />
          <Circle cx="21" cy="34" r="2" fill="#3A2B24" />
        </Svg>
      );

    case 'toy-bellball':
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
          <Ellipse cx="32" cy="52" rx="15" ry="4" fill="#89B182" opacity={0.3} />
          <Circle cx="32" cy="34" r="17" fill="#F8C957" stroke="#C9921B" strokeWidth={2.4} />
          <Path d="M15 34 H49" stroke="#C9921B" strokeWidth={2.4} />
          <Circle cx="32" cy="34" r="5" fill="#FFFFFF" opacity={0.85} />
          <Circle cx="32" cy="42" r="2.8" fill="#8F6314" />
          <Path d="M32 42 V49" stroke="#8F6314" strokeWidth={2.4} strokeLinecap="round" />
        </Svg>
      );

    case 'toy-box':
      return (
        <Svg width={size} height={size} viewBox="0 0 76 68" fill="none">
          <Ellipse cx="38" cy="60" rx="28" ry="5" fill="#7DA678" opacity={0.32} />
          <Rect x="14" y="26" width="48" height="33" rx="4" fill="#DFBE98" stroke="#A67D52" strokeWidth={2.2} />
          <Path d="M14 26 L8 18 H68 L62 26 Z" fill="#EAD0B0" stroke="#A67D52" strokeWidth={2} strokeLinejoin="round" />
          <Path d="M26 59 V41 A12 12 0 0 1 50 41 V59 Z" fill="#6F5138" />
          <Rect x="22" y="16" width="8" height="10" rx="1.5" fill="#D4AC82" stroke="#A67D52" strokeWidth={1.6} />
          <Rect x="46" y="16" width="8" height="10" rx="1.5" fill="#D4AC82" stroke="#A67D52" strokeWidth={1.6} />
        </Svg>
      );

    case 'toy-tunnel':
      return (
        <Svg width={size} height={size} viewBox="0 0 80 56" fill="none">
          <Ellipse cx="40" cy="48" rx="32" ry="5" fill="#89B182" opacity={0.35} />
          <Path d="M18 14 H56 A18 18 0 0 1 56 48 H18 Z" fill="#8CCB9B" stroke="#4D8A5E" strokeWidth={2.2} />
          <Path d="M36 14 V48" stroke="#B6E4C1" strokeWidth={4} opacity={0.7} />
          <Ellipse cx="18" cy="31" rx="12" ry="17" fill="#5D9A6D" stroke="#4D8A5E" strokeWidth={2.2} />
          <Ellipse cx="18" cy="31" rx="8" ry="12" fill="#3B6947" />
          <Path d="M56 16 Q66 10 68 18" stroke="#F499AA" strokeWidth={2.6} strokeLinecap="round" fill="none" />
          <Circle cx="68" cy="20" r="3.5" fill="#F8C957" />
        </Svg>
      );

    case 'toy-scratcher':
      return (
        <Svg width={size} height={size} viewBox="0 0 68 78" fill="none">
          <Ellipse cx="34" cy="70" rx="20" ry="5" fill="#7DA678" opacity={0.32} />
          <Rect x="16" y="61" width="36" height="9" rx="4.5" fill="#D9B48F" stroke="#9C734B" strokeWidth={2} />
          <Rect x="26" y="20" width="16" height="43" rx="8" fill="#7DC490" stroke="#478558" strokeWidth={2.2} />
          <Path d="M26 42 H18 A6 6 0 0 1 12 36 V29" stroke="#7DC490" strokeWidth={9} strokeLinecap="round" fill="none" />
          <Path d="M42 48 H50 A6 6 0 0 0 56 42 V36" stroke="#7DC490" strokeWidth={9} strokeLinecap="round" fill="none" />
          <Circle cx="34" cy="17" r="5" fill="#F499AA" stroke="#C66478" strokeWidth={1.6} />
          <Circle cx="34" cy="17" r="2" fill="#F8C957" />
        </Svg>
      );

    case 'toy-butterflies':
      return (
        <Svg width={size} height={size} viewBox="0 0 68 68" fill="none">
          <Ellipse cx="34" cy="60" rx="18" ry="4" fill="#7DA678" opacity={0.32} />
          <Ellipse cx="34" cy="56" rx="16" ry="6" fill="#C9BBE6" stroke="#7D69AD" strokeWidth={2} />
          <Path d="M30 53 Q24 36 22 24" stroke="#9A89C4" strokeWidth={2} fill="none" />
          <Path d="M38 53 Q44 36 48 20" stroke="#9A89C4" strokeWidth={2} fill="none" />
          <G transform="translate(22, 22)">
            <Ellipse cx="-5" cy="-2" rx="5.5" ry="4" fill="#F7A1B3" />
            <Ellipse cx="5" cy="-2" rx="5.5" ry="4" fill="#F7A1B3" />
            <Circle cx="0" cy="-2" r="2" fill="#3A2B24" />
          </G>
          <G transform="translate(48, 18)">
            <Ellipse cx="-5" cy="-2" rx="5.5" ry="4" fill="#F8C957" />
            <Ellipse cx="5" cy="-2" rx="5.5" ry="4" fill="#F8C957" />
            <Circle cx="0" cy="-2" r="2" fill="#3A2B24" />
          </G>
        </Svg>
      );

    case 'dec-cushion':
      return (
        <Svg width={size} height={size} viewBox="0 0 72 56" fill="none">
          <Ellipse cx="36" cy="46" rx="28" ry="6" fill="#89B182" opacity={0.32} />
          <Path
            d="M12 34 C10 21 21 14 36 14 C51 14 62 21 60 34 C61 42 50 47 36 47 C22 47 11 42 12 34 Z"
            fill="#A8D1F2"
            stroke="#5E91BD"
            strokeWidth={2.3}
          />
          <Path d="M22 25 Q36 33 50 25" stroke="#DCEFFC" strokeWidth={3} strokeLinecap="round" fill="none" />
          <Circle cx="36" cy="30" r="3.2" fill="#5E91BD" opacity={0.45} />
          <Circle cx="13" cy="24" r="3.5" fill="#FFF8F0" />
          <Circle cx="59" cy="24" r="3.5" fill="#FFF8F0" />
        </Svg>
      );

    case 'dec-bowl':
      return (
        <Svg width={size} height={size} viewBox="0 0 68 52" fill="none">
          <Ellipse cx="34" cy="44" rx="22" ry="5" fill="#7DA678" opacity={0.32} />
          <Path d="M12 24 L16 40 Q34 48 52 40 L56 24 Z" fill="#FFFFFF" stroke="#6E99C0" strokeWidth={2.2} strokeLinejoin="round" />
          <Ellipse cx="34" cy="24" rx="22" ry="8" fill="#8CC5EB" stroke="#6E99C0" strokeWidth={2} />
          <Ellipse cx="28" cy="23" rx="7" ry="2.5" fill="#DCEFFC" opacity={0.85} />
          <Circle cx="34" cy="34" r="3" fill="#FF986B" />
        </Svg>
      );

    case 'dec-lantern':
      return (
        <Svg width={size} height={size} viewBox="0 0 60 76" fill="none">
          <Ellipse cx="30" cy="68" rx="14" ry="4" fill="#7EA678" opacity={0.35} />
          <Rect x="27" y="44" width="6" height="24" rx="2" fill="#B5936B" stroke="#7E5F3E" strokeWidth={1.8} />
          <Circle cx="30" cy="32" r="18" fill="#FFE8A3" opacity={0.45} />
          <Ellipse cx="30" cy="32" rx="13" ry="15" fill="#FFF3CC" stroke="#D19C49" strokeWidth={2} />
          <Path d="M18 26 Q30 30 42 26 M18 38 Q30 42 42 38" stroke="#EAB85E" strokeWidth={1.8} fill="none" />
          <Rect x="21" y="14" width="18" height="5" rx="2.5" fill="#8A6A4A" />
          <Rect x="22" y="44" width="16" height="5" rx="2.5" fill="#8A6A4A" />
          <Path d="M26 14 Q30 6 34 14" stroke="#8A6A4A" strokeWidth={2} fill="none" />
        </Svg>
      );

    case 'dec-flowers':
      return (
        <Svg width={size} height={size} viewBox="0 0 76 66" fill="none">
          <Ellipse cx="38" cy="58" rx="26" ry="5" fill="#7DA678" opacity={0.32} />
          <Rect x="14" y="34" width="48" height="22" rx="4" fill="#D9B38C" stroke="#9C734B" strokeWidth={2} />
          <Path d="M24 34 V20 M38 34 V16 M52 34 V22" stroke="#5FA06F" strokeWidth={3} strokeLinecap="round" />
          <Circle cx="24" cy="18" r="7" fill="#F499AA" />
          <Circle cx="38" cy="14" r="8" fill="#F8C957" />
          <Circle cx="52" cy="20" r="7" fill="#B8A4E3" />
          <Circle cx="24" cy="18" r="2.5" fill="#FFF6DE" />
          <Circle cx="38" cy="14" r="2.8" fill="#FFFDF8" />
          <Circle cx="52" cy="20" r="2.5" fill="#FFFDF8" />
        </Svg>
      );

    case 'dec-picnic':
      return (
        <Svg width={size} height={size} viewBox="0 0 84 54" fill="none">
          <Path d="M18 14 H66 L76 46 H8 Z" fill="#FFF3E4" stroke="#E0B89E" strokeWidth={2} strokeLinejoin="round" />
          <Path d="M22 24 H70 M15 36 H73" stroke="#FFB394" strokeWidth={5} opacity={0.65} />
          <Path d="M32 14 L26 46 M52 14 L58 46" stroke="#FFB394" strokeWidth={5} opacity={0.65} />
        </Svg>
      );

    case 'dec-cattree':
      return (
        <Svg width={size} height={size} viewBox="0 0 76 86" fill="none">
          <Ellipse cx="38" cy="79" rx="24" ry="5" fill="#7DA678" opacity={0.32} />
          <Rect x="14" y="70" width="48" height="9" rx="4.5" fill="#DFC3A2" stroke="#A6825C" strokeWidth={2} />
          <Rect x="24" y="34" width="9" height="37" rx="3" fill="#EBD7BC" stroke="#A6825C" strokeWidth={1.8} />
          <Path d="M25 44 H32 M25 53 H32 M25 62 H32" stroke="#C5A37B" strokeWidth={1.6} />
          <Rect x="44" y="48" width="8" height="23" rx="3" fill="#EBD7BC" stroke="#A6825C" strokeWidth={1.8} />
          <Rect x="36" y="44" width="26" height="8" rx="4" fill="#FDECE3" stroke="#D18E6D" strokeWidth={1.8} />
          <Rect x="12" y="24" width="34" height="12" rx="6" fill="#FDECE3" stroke="#D18E6D" strokeWidth={2} />
          <Path d="M16 25 V19 A3 3 0 0 1 19 16 H39 A3 3 0 0 1 42 19 V25" fill="#FFFFFF" stroke="#D18E6D" strokeWidth={1.8} />
          <Circle cx="52" cy="59" r="4" fill="#F8C957" />
          <Path d="M52 52 V56" stroke="#A6825C" strokeWidth={1.8} />
        </Svg>
      );

    case 'dec-bench':
      return (
        <Svg width={size} height={size} viewBox="0 0 84 62" fill="none">
          <Ellipse cx="42" cy="54" rx="30" ry="5" fill="#7DA678" opacity={0.32} />
          <Rect x="18" y="38" width="6" height="16" rx="2" fill="#8C6746" />
          <Rect x="60" y="38" width="6" height="16" rx="2" fill="#8C6746" />
          <Rect x="12" y="16" width="60" height="9" rx="3" fill="#D9AE84" stroke="#966A43" strokeWidth={1.8} />
          <Rect x="12" y="27" width="60" height="7" rx="3" fill="#CFA174" stroke="#966A43" strokeWidth={1.8} />
          <Rect x="10" y="36" width="64" height="8" rx="3" fill="#E3BA91" stroke="#966A43" strokeWidth={2} />
        </Svg>
      );

    case 'dec-bonsai':
      return (
        <Svg width={size} height={size} viewBox="0 0 80 86" fill="none">
          <Ellipse cx="40" cy="79" rx="24" ry="5" fill="#7EA678" opacity={0.34} />
          <Path d="M24 68 L28 79 H52 L56 68 Z" fill="#C9D8E6" stroke="#7A94AE" strokeWidth={2} strokeLinejoin="round" />
          <Path d="M40 69 C39 54 34 46 38 38 C42 30 48 30 48 25" stroke="#8F6A52" strokeWidth={8} strokeLinecap="round" fill="none" />
          <Path d="M37 49 L25 40" stroke="#8F6A52" strokeWidth={5} strokeLinecap="round" />
          <Circle cx="24" cy="36" r="14" fill="#FAD2DD" />
          <Circle cx="46" cy="24" r="16" fill="#F7BACB" />
          <Circle cx="34" cy="23" r="13" fill="#FDE1E9" />
          <Circle cx="56" cy="33" r="12" fill="#FAD2DD" />
          <Circle cx="26" cy="33" r="3" fill="#FFF8F0" />
          <Circle cx="48" cy="22" r="3.5" fill="#FFF8F0" />
          <Circle cx="38" cy="18" r="2.8" fill="#FFFFFF" />
          <Circle cx="20" cy="73" r="2.4" fill="#F7A1B3" />
          <Circle cx="61" cy="75" r="2.2" fill="#F7A1B3" />
        </Svg>
      );

    case 'dec-gazebo':
      return (
        <Svg width={size} height={size} viewBox="0 0 84 82" fill="none">
          <Ellipse cx="42" cy="73" rx="28" ry="6" fill="#7DA678" opacity={0.32} />
          <Path d="M42 12 L16 69 H68 Z" fill="#F2EEFB" stroke="#8A72BF" strokeWidth={2.2} strokeLinejoin="round" />
          <Path d="M42 12 L28 69 M42 12 L56 69" stroke="#C7B6E8" strokeWidth={3} />
          <Path d="M32 69 L42 39 L52 69 Z" fill="#5D4B7A" />
          <Circle cx="42" cy="10" r="4" fill="#F8C957" />
        </Svg>
      );

    case 'dec-fountain':
      return (
        <Svg width={size} height={size} viewBox="0 0 76 76" fill="none">
          <Ellipse cx="38" cy="68" rx="26" ry="5" fill="#7EA678" opacity={0.32} />
          <Ellipse cx="38" cy="54" rx="25" ry="11" fill="#D9D1C7" stroke="#9B8E82" strokeWidth={2.2} />
          <Ellipse cx="38" cy="52" rx="20" ry="7.5" fill="#8CC5EB" />
          <Rect x="32" y="29" width="12" height="23" rx="4" fill="#E3DCD3" stroke="#9B8E82" strokeWidth={2} />
          <Ellipse cx="38" cy="29" rx="14" ry="5" fill="#D9D1C7" stroke="#9B8E82" strokeWidth={2} />
          <Path d="M36 27 Q31 15 24 27 M40 27 Q45 15 52 27" stroke="#B6E1FA" strokeWidth={3} strokeLinecap="round" fill="none" />
          <Path d="M27 32 Q23 44 26 51 M49 32 Q53 44 50 51" stroke="#C7E8FC" strokeWidth={2.6} strokeLinecap="round" fill="none" />
          <G transform="translate(30, 50)">
            <Path d="M0 3 Q5 -1 10 3 Q5 7 0 3 Z" fill="#FF976B" />
          </G>
        </Svg>
      );

    default:
      return null;
  }
}

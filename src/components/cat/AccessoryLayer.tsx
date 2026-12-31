import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import type { AccessoryId } from '@/domain/types';

interface AccessoryLayerProps {
  accessoryId: AccessoryId | null | undefined;
}

export function AccessoryLayer({ accessoryId }: AccessoryLayerProps) {
  if (!accessoryId) return null;

  switch (accessoryId) {
    case 'acc-bowtie':
      return (
        <G>
          <Path d="M80 109 L63 101 Q60 109 63 117 Z" fill="#F2859B" stroke="#C96177" strokeWidth={1.6} strokeLinejoin="round" />
          <Path d="M80 109 L97 101 Q100 109 97 117 Z" fill="#F2859B" stroke="#C96177" strokeWidth={1.6} strokeLinejoin="round" />
          <Path d="M68 106 L74 109 M92 106 L86 109" stroke="#FCD3DC" strokeWidth={1.5} strokeLinecap="round" />
          <Rect x="74.5" y="103.5" width="11" height="11" rx="4" fill="#F7A1B3" stroke="#C96177" strokeWidth={1.6} />
        </G>
      );

    case 'acc-scarf':
      return (
        <G>
          <Path
            d="M52 102 Q80 116 108 102 Q112 111 106 116 Q80 127 54 116 Q48 111 52 102 Z"
            fill="#7CC491"
            stroke="#4E8F60"
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          <Path d="M58 109 Q80 120 102 109" stroke="#B6E2C2" strokeWidth={2.6} strokeLinecap="round" fill="none" />
          <Path d="M91 114 L103 114 L106 135 Q98 139 90 135 Z" fill="#7CC491" stroke="#4E8F60" strokeWidth={1.7} strokeLinejoin="round" />
          <Path d="M92 122 H104 M91.5 129 H104.5" stroke="#EAF6EC" strokeWidth={2.2} strokeLinecap="round" />
        </G>
      );

    case 'acc-bandana':
      return (
        <G>
          <Path
            d="M53 103 Q80 115 107 103 L80 131 Z"
            fill="#FF986B"
            stroke="#CC5E35"
            strokeWidth={1.9}
            strokeLinejoin="round"
          />
          <Circle cx="74" cy="115" r="2.2" fill="#FFF3DC" />
          <Circle cx="86" cy="115" r="2.2" fill="#FFF3DC" />
          <Circle cx="80" cy="122" r="2.2" fill="#FFF3DC" />
          <Path d="M58 107 Q80 117 102 107" stroke="#FFD7C4" strokeWidth={2} strokeLinecap="round" fill="none" />
        </G>
      );

    case 'acc-glasses':
      return (
        <G>
          <Circle cx="64.5" cy="76" r="11.5" fill="#FFFDF8" fillOpacity={0.28} stroke="#B5802C" strokeWidth={2.6} />
          <Circle cx="95.5" cy="76" r="11.5" fill="#FFFDF8" fillOpacity={0.28} stroke="#B5802C" strokeWidth={2.6} />
          <Path d="M76 75.5 Q80 72 84 75.5" stroke="#B5802C" strokeWidth={2.6} strokeLinecap="round" fill="none" />
          <Path d="M53 73 L46 70" stroke="#B5802C" strokeWidth={2.4} strokeLinecap="round" />
          <Path d="M107 73 L114 70" stroke="#B5802C" strokeWidth={2.4} strokeLinecap="round" />
          <Path d="M59 71 L62 69" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.8} />
          <Path d="M90 71 L93 69" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.8} />
        </G>
      );

    case 'acc-sunglasses':
      return (
        <G>
          <Path d="M50 69 H74 C74 82 70 86 62 86 C54 86 50 82 50 69 Z" fill="#3A2B24" stroke="#241914" strokeWidth={2} />
          <Path d="M86 69 H110 C110 82 106 86 98 86 C90 86 86 82 86 69 Z" fill="#3A2B24" stroke="#241914" strokeWidth={2} />
          <Path d="M74 72 Q80 69 86 72" stroke="#F8C957" strokeWidth={3} strokeLinecap="round" fill="none" />
          <Path d="M44 71 L50 70 M110 70 L116 71" stroke="#3A2B24" strokeWidth={2.6} strokeLinecap="round" />
          <Path d="M55 72 L60 72 M55 76 L58 76 M91 72 L96 72" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" opacity={0.45} />
        </G>
      );

    case 'acc-crown':
      return (
        <G>
          <Path d="M52 46 Q80 39 108 46" stroke="#7CC491" strokeWidth={5} strokeLinecap="round" fill="none" />
          <G transform="translate(61, 43)">
            <Circle cx="-4.5" cy="0" r="3.4" fill="#FFFFFF" />
            <Circle cx="4.5" cy="0" r="3.4" fill="#FFFFFF" />
            <Circle cx="0" cy="-4.5" r="3.4" fill="#FFFFFF" />
            <Circle cx="0" cy="4.5" r="3.4" fill="#FFFFFF" />
            <Circle cx="0" cy="0" r="3.5" fill="#F8C957" />
          </G>
          <G transform="translate(80, 39)">
            <Circle cx="-5.5" cy="0" r="4" fill="#FFFDF8" />
            <Circle cx="5.5" cy="0" r="4" fill="#FFFDF8" />
            <Circle cx="0" cy="-5.5" r="4" fill="#FFFDF8" />
            <Circle cx="0" cy="5.5" r="4" fill="#FFFDF8" />
            <Circle cx="-3.8" cy="-3.8" r="3.2" fill="#FFFDF8" />
            <Circle cx="3.8" cy="-3.8" r="3.2" fill="#FFFDF8" />
            <Circle cx="0" cy="0" r="4.2" fill="#FF9E5B" />
          </G>
          <G transform="translate(99, 43)">
            <Circle cx="-4.5" cy="0" r="3.4" fill="#FFFFFF" />
            <Circle cx="4.5" cy="0" r="3.4" fill="#FFFFFF" />
            <Circle cx="0" cy="-4.5" r="3.4" fill="#FFFFFF" />
            <Circle cx="0" cy="4.5" r="3.4" fill="#FFFFFF" />
            <Circle cx="0" cy="0" r="3.5" fill="#F8C957" />
          </G>
        </G>
      );

    case 'acc-leaf':
      return (
        <G transform="translate(80, 42)">
          <Path d="M0 4 Q0 -13 15 -16 Q14 2 0 4 Z" fill="#6FB886" stroke="#3F7850" strokeWidth={2} />
          <Path d="M0 4 Q-2 -12 -15 -14 Q-13 2 0 4 Z" fill="#90D4A3" stroke="#3F7850" strokeWidth={2} />
          <Circle cx="0" cy="4" r="3.2" fill="#4E8F60" />
        </G>
      );

    case 'acc-beret':
      return (
        <G>
          <Path d="M77 25 L82 17" stroke="#6E58A3" strokeWidth={4} strokeLinecap="round" />
          <Ellipse
            cx="77"
            cy="37"
            rx="31"
            ry="13"
            fill="#A992DB"
            stroke="#6E58A3"
            strokeWidth={2.2}
            transform="rotate(-8 77 37)"
          />
          <Ellipse cx="68" cy="33" rx="14" ry="4" fill="#D4C6F2" opacity={0.6} transform="rotate(-8 68 33)" />
        </G>
      );

    case 'acc-beanie':
      return (
        <G>
          <Circle cx="80" cy="18" r="8" fill="#FFF2E6" stroke="#D1643F" strokeWidth={1.8} />
          <Path d="M50 47 Q52 21 80 21 Q108 21 110 47 Z" fill="#FF8A5B" stroke="#CC5D33" strokeWidth={2} strokeLinejoin="round" />
          <Path d="M63 26 Q62 36 60 44 M80 22 V43 M97 26 Q98 36 100 44" stroke="#F8B091" strokeWidth={2} strokeLinecap="round" fill="none" />
          <Rect x="46" y="42" width="68" height="12" rx="6" fill="#F27649" stroke="#C5542B" strokeWidth={2} />
          <Path d="M56 44 V52 M68 44 V52 M80 44 V52 M92 44 V52 M104 44 V52" stroke="#F8AE90" strokeWidth={1.8} strokeLinecap="round" />
        </G>
      );

    case 'acc-headphones':
      return (
        <G>
          <Path
            d="M36 74 C36 42 56 32 80 32 C104 32 124 42 124 74"
            stroke="#5D92BE"
            strokeWidth={6}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M62 34 Q80 28 98 34"
            stroke="#9AD0EE"
            strokeWidth={5.5}
            strokeLinecap="round"
            fill="none"
          />
          <Rect x="28" y="64" width="14" height="26" rx="7" fill="#7EB8E8" stroke="#477EAE" strokeWidth={2.2} />
          <Rect x="118" y="64" width="14" height="26" rx="7" fill="#7EB8E8" stroke="#477EAE" strokeWidth={2.2} />
          <Rect x="32" y="70" width="4" height="14" rx="2" fill="#D4ECFD" />
          <Rect x="124" y="70" width="4" height="14" rx="2" fill="#D4ECFD" />
        </G>
      );

    case 'acc-chef':
      return (
        <G>
          <Circle cx="62" cy="27" r="13" fill="#FFFDF9" stroke="#DFCBB4" strokeWidth={2} />
          <Circle cx="98" cy="27" r="13" fill="#FFFDF9" stroke="#DFCBB4" strokeWidth={2} />
          <Circle cx="80" cy="21" r="15" fill="#FFFDF9" stroke="#DFCBB4" strokeWidth={2} />
          <Path d="M58 31 H102 L104 49 H56 Z" fill="#FFFDF9" />
          <Rect x="54" y="43" width="52" height="10" rx="4" fill="#F6EBDC" stroke="#D7C0A6" strokeWidth={1.8} />
          <Path d="M70 31 V40 M80 28 V40 M90 31 V40" stroke="#EFE0CD" strokeWidth={1.8} strokeLinecap="round" />
        </G>
      );

    case 'acc-wizard':
      return (
        <G>
          <Ellipse cx="80" cy="48" rx="37" ry="10" fill="#6F59A8" stroke="#4B397A" strokeWidth={2.2} />
          <Path
            d="M52 46 L82 6 L108 46 Z"
            fill="#8770C2"
            stroke="#4B397A"
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
          <Path d="M60 40 Q80 46 100 40" stroke="#F8C957" strokeWidth={5} fill="none" strokeLinecap="round" />
          <Circle cx="81" cy="25" r="3.4" fill="#F8C957" />
          <Circle cx="72" cy="35" r="2.2" fill="#FFF2B8" />
          <Circle cx="91" cy="34" r="2" fill="#FFF2B8" />
        </G>
      );

    default:
      return null;
  }
}

export function AccessoryPreview({ accessoryId, size = 56 }: { accessoryId: AccessoryId; size?: number }) {
  const viewBox =
    accessoryId === 'acc-bowtie'
      ? '52 94 56 32'
      : accessoryId === 'acc-scarf'
        ? '42 96 76 48'
        : accessoryId === 'acc-bandana'
          ? '46 96 68 42'
          : accessoryId === 'acc-glasses' || accessoryId === 'acc-sunglasses'
            ? '38 56 84 42'
            : accessoryId === 'acc-headphones'
              ? '20 20 120 82'
              : accessoryId === 'acc-crown'
                ? '44 26 72 30'
                : accessoryId === 'acc-leaf'
                  ? '56 18 48 36'
                  : accessoryId === 'acc-beret'
                    ? '38 10 84 48'
                    : accessoryId === 'acc-beanie'
                      ? '38 6 84 54'
                      : accessoryId === 'acc-wizard'
                        ? '36 0 88 64'
                        : '44 2 72 58';

  return (
    <Svg width={size} height={size} viewBox={viewBox} fill="none">
      <AccessoryLayer accessoryId={accessoryId} />
      <Ellipse cx="0" cy="0" rx="0" ry="0" opacity={0} />
    </Svg>
  );
}

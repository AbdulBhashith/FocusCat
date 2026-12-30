import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
  accent?: string;
}

export function FishIcon({ size = 20, color = '#6EAEE0', accent = '#B9DDF6' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
      <Path
        d="M19.5 14C22.4 11.4 25 9.8 25.6 10.6C26.2 11.5 25.6 13.1 25.6 14C25.6 14.9 26.2 16.5 25.6 17.4C25 18.2 22.4 16.6 19.5 14Z"
        fill={color}
      />
      <Path
        d="M2.6 14C2.6 9.8 7.5 6.8 12.8 6.8C17.2 6.8 20.6 10 21.8 14C20.6 18 17.2 21.2 12.8 21.2C7.5 21.2 2.6 18.2 2.6 14Z"
        fill={color}
      />
      <Path
        d="M5.4 12.3C7.2 9.9 10.1 8.8 13.4 9.1C11 10.4 9.3 12.1 8.4 14C9.3 15.9 11 17.6 13.4 18.9C10.1 19.2 7.2 18.1 5.4 15.7C4.8 14.9 4.8 13.1 5.4 12.3Z"
        fill={accent}
        opacity={0.75}
      />
      <Circle cx="7.8" cy="12.6" r="1.45" fill="#3A2B24" />
      <Circle cx="7.4" cy="12.1" r="0.5" fill="#FFFFFF" />
      <Path
        d="M11.6 10.8C12.7 12.5 12.7 15.5 11.6 17.2"
        stroke="#FFFFFF"
        strokeWidth={1.3}
        strokeLinecap="round"
        opacity={0.65}
      />
    </Svg>
  );
}

export function FlameIcon({ size = 18, color = '#FF8A5B', accent = '#FFD166' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12.3 2.5C12.6 6.2 9.5 7.7 8.4 10.6C7.8 9.8 7.5 8.7 7.6 7.8C5.4 9.6 4.4 12.1 4.4 14.3C4.4 18.6 7.8 21.8 12 21.8C16.4 21.8 19.6 18.5 19.6 14C19.6 9.3 16.5 5.4 12.3 2.5Z"
        fill={color}
      />
      <Path
        d="M12 11.3C12 13.5 9.8 14.5 9.8 16.9C9.8 18.6 10.9 19.8 12.4 19.8C14.1 19.8 15.3 18.4 15.3 16.5C15.3 14.3 13.8 12.6 12 11.3Z"
        fill={accent}
      />
    </Svg>
  );
}

export function PawIcon({ size = 20, color = '#FF8A5B' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="6.2" cy="10.2" r="2.1" fill={color} />
      <Circle cx="10.1" cy="6.6" r="2.2" fill={color} />
      <Circle cx="14.7" cy="6.8" r="2.2" fill={color} />
      <Circle cx="18.1" cy="10.6" r="2.0" fill={color} />
      <Path
        d="M12.2 11.3C9 11.3 6.7 13.8 6.7 16.5C6.7 18.7 8.4 19.9 10.2 19.9C11.1 19.9 11.7 19.5 12.2 19.5C12.8 19.5 13.5 19.9 14.4 19.9C16.2 19.9 17.7 18.6 17.7 16.4C17.7 13.7 15.4 11.3 12.2 11.3Z"
        fill={color}
      />
    </Svg>
  );
}

export function HeartIcon({ size = 18, color = '#F499AA' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 20.4C12 20.4 4.2 15.2 4.2 9.4C4.2 6.8 6.2 4.8 8.7 4.8C10.2 4.8 11.4 5.6 12 6.7C12.6 5.6 13.8 4.8 15.3 4.8C17.8 4.8 19.8 6.8 19.8 9.4C19.8 15.2 12 20.4 12 20.4Z"
        fill={color}
      />
    </Svg>
  );
}

export function SparkleIcon({ size = 18, color = '#F8C957' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2.4L14.2 9.2L21 11.4L14.2 13.6L12 20.4L9.8 13.6L3 11.4L9.8 9.2L12 2.4Z"
        fill={color}
      />
    </Svg>
  );
}

export function LeafIcon({ size = 18, color = '#7CC491', accent = '#4E8F60' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 19C5 10.5 11.2 4.5 19.5 4.5C19.5 12.8 13.5 19 5 19Z"
        fill={color}
      />
      <Path
        d="M5.6 18.4C9.4 14.5 12.8 11.1 16.5 7.5"
        stroke={accent}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function YarnBallIcon({ size = 24, color = '#FF8A5B', accent = '#FDECE3' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
      <Circle cx="13" cy="14" r="9.5" fill={color} />
      <Path d="M6.2 9.5C9.5 11 14 10.8 19.5 8" stroke={accent} strokeWidth={1.7} strokeLinecap="round" />
      <Path d="M4.8 14.8C9.8 16.6 15.8 16.3 21.8 13.2" stroke={accent} strokeWidth={1.7} strokeLinecap="round" />
      <Path d="M7.6 20.2C11.5 18 15.5 18 20.2 19.2" stroke={accent} strokeWidth={1.7} strokeLinecap="round" />
      <Path d="M18.2 21.4C21.5 23.2 24.4 22.8 25.4 20.2" stroke={color} strokeWidth={2.1} strokeLinecap="round" />
    </Svg>
  );
}

export function EmptyBoxIcon({ size = 24, color = '#B39DE0' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="4" y="6" width="16" height="14" rx="4" fill={color} opacity={0.35} />
      <Path d="M8 10H16" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

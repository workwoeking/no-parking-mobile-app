import React from 'react';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

interface BrandLogoProps {
  size?: number;
}

export function BrandLogo({ size = 76 }: BrandLogoProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 108 108" fill="none">
      <Defs>
        <LinearGradient id="spGrad" x1="0" y1="0" x2="108" y2="108" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#2563EB" />
          <Stop offset="1" stopColor="#1E3A8A" />
        </LinearGradient>
      </Defs>
      <Rect x="4" y="4" width="100" height="100" rx="28" fill="url(#spGrad)" />
      {/* QR scanner corner accents */}
      <Path
        d="M24 34V26C24 24.8954 24.8954 24 26 24H34"
        stroke="rgba(255,255,255,0.75)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <Path
        d="M74 24H82C83.1046 24 84 24.8954 84 26V34"
        stroke="rgba(255,255,255,0.75)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <Path
        d="M84 74V82C84 83.1046 83.1046 84 82 84H74"
        stroke="rgba(255,255,255,0.75)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <Path
        d="M34 84H26C24.8954 84 24 83.1046 24 82V74"
        stroke="rgba(255,255,255,0.75)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {/* Bold Parking 'P' Emblem */}
      <Path
        d="M40 76V33H56.5C65.6 33 71.5 38.4 71.5 46.6C71.5 54.8 65.6 60.2 56.5 60.2H49.2V76H40ZM49.2 52.4H55.8C60.1 52.4 62.6 50.2 62.6 46.6C62.6 43 60.1 40.8 55.8 40.8H49.2V52.4Z"
        fill="#FFFFFF"
      />
    </Svg>
  );
}

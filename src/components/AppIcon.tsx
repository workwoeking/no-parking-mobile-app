import React from 'react';
import Svg, { Path, Rect, Circle, Line } from 'react-native-svg';

export type IconName =
  | 'dashboard'
  | 'car'
  | 'scan'
  | 'plus'
  | 'phone'
  | 'search'
  | 'qr'
  | 'download'
  | 'print'
  | 'share'
  | 'refresh'
  | 'edit'
  | 'trash'
  | 'logout'
  | 'chevron-right'
  | 'chevron-down'
  | 'user'
  | 'users'
  | 'shield'
  | 'check'
  | 'x'
  | 'flash'
  | 'minus'
  | 'bike'
  | 'three-wheeler'
  | 'truck'
  | 'alert-circle';

interface AppIconProps {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export function AppIcon({
  name,
  size = 22,
  color = '#0F172A',
  strokeWidth = 2,
}: AppIconProps) {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  switch (name) {
    case 'dashboard':
      return (
        <Svg {...props}>
          <Rect x="3" y="3" width="7" height="9" rx="1.5" />
          <Rect x="14" y="3" width="7" height="5" rx="1.5" />
          <Rect x="14" y="12" width="7" height="9" rx="1.5" />
          <Rect x="3" y="16" width="7" height="5" rx="1.5" />
        </Svg>
      );
    case 'car':
      return (
        <Svg {...props}>
          <Path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
          <Circle cx="7" cy="17" r="2" />
          <Path d="M9 17h6" />
          <Circle cx="17" cy="17" r="2" />
        </Svg>
      );
    case 'scan':
      return (
        <Svg {...props}>
          <Path d="M3 7V5a2 2 0 0 1 2-2h2" />
          <Path d="M17 3h2a2 2 0 0 1 2 2v2" />
          <Path d="M21 17v2a2 2 0 0 1-2 2h-2" />
          <Path d="M7 21H5a2 2 0 0 1-2-2v-2" />
          <Line x1="7" y1="12" x2="17" y2="12" />
        </Svg>
      );
    case 'plus':
      return (
        <Svg {...props}>
          <Line x1="12" y1="5" x2="12" y2="19" />
          <Line x1="5" y1="12" x2="19" y2="12" />
        </Svg>
      );
    case 'phone':
      return (
        <Svg {...props}>
          <Path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
        </Svg>
      );
    case 'search':
      return (
        <Svg {...props}>
          <Circle cx="11" cy="11" r="8" />
          <Line x1="21" y1="21" x2="16.65" y2="16.65" />
        </Svg>
      );
    case 'qr':
      return (
        <Svg {...props}>
          <Rect x="3" y="3" width="6" height="6" rx="1" />
          <Rect x="15" y="3" width="6" height="6" rx="1" />
          <Rect x="3" y="15" width="6" height="6" rx="1" />
          <Path d="M15 15h2v2h-2z" />
          <Path d="M19 15h2v6h-6v-2" />
        </Svg>
      );
    case 'download':
      return (
        <Svg {...props}>
          <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <Path d="M7 10l5 5 5-5" />
          <Line x1="12" y1="15" x2="12" y2="3" />
        </Svg>
      );
    case 'print':
      return (
        <Svg {...props}>
          <Path d="M6 9V2h12v7" />
          <Path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
          <Rect x="6" y="14" width="12" height="8" />
        </Svg>
      );
    case 'share':
      return (
        <Svg {...props}>
          <Circle cx="18" cy="5" r="3" />
          <Circle cx="6" cy="12" r="3" />
          <Circle cx="18" cy="19" r="3" />
          <Line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
          <Line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
        </Svg>
      );
    case 'refresh':
      return (
        <Svg {...props}>
          <Path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
          <Path d="M21 3v5h-5" />
          <Path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
          <Path d="M3 21v-5h5" />
        </Svg>
      );
    case 'edit':
      return (
        <Svg {...props}>
          <Path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
          <Path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
        </Svg>
      );
    case 'trash':
      return (
        <Svg {...props}>
          <Path d="M3 6h18" />
          <Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
          <Path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        </Svg>
      );
    case 'logout':
      return (
        <Svg {...props}>
          <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <Path d="M16 17l5-5-5-5" />
          <Line x1="21" y1="12" x2="9" y2="12" />
        </Svg>
      );
    case 'chevron-right':
      return (
        <Svg {...props}>
          <Path d="M9 18l6-6-6-6" />
        </Svg>
      );
    case 'chevron-down':
      return (
        <Svg {...props}>
          <Path d="M6 9l6 6 6-6" />
        </Svg>
      );
    case 'user':
      return (
        <Svg {...props}>
          <Path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <Circle cx="12" cy="7" r="4" />
        </Svg>
      );
    case 'users':
      return (
        <Svg {...props}>
          <Path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <Circle cx="9" cy="7" r="4" />
          <Path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <Path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </Svg>
      );
    case 'shield':
      return (
        <Svg {...props}>
          <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </Svg>
      );
    case 'check':
      return (
        <Svg {...props}>
          <Path d="M20 6L9 17l-5-5" />
        </Svg>
      );
    case 'x':
      return (
        <Svg {...props}>
          <Line x1="18" y1="6" x2="6" y2="18" />
          <Line x1="6" y1="6" x2="18" y2="18" />
        </Svg>
      );
    case 'flash':
      return (
        <Svg {...props}>
          <Path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
        </Svg>
      );
    case 'minus':
      return (
        <Svg {...props}>
          <Line x1="5" y1="12" x2="19" y2="12" />
        </Svg>
      );
    case 'bike':
      return (
        <Svg {...props}>
          <Circle cx="5.5" cy="17.5" r="3.5" />
          <Circle cx="18.5" cy="17.5" r="3.5" />
          <Path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm-3 11.5V14l-3-3 4-3 2 3h2" />
        </Svg>
      );
    case 'three-wheeler':
      return (
        <Svg {...props}>
          <Path d="M4 16V9a4 4 0 0 1 4-4h6l4 5v6H4z" />
          <Path d="M10 5v5h7" />
          <Circle cx="7" cy="17.5" r="2" />
          <Circle cx="17" cy="17.5" r="2" />
        </Svg>
      );
    case 'truck':
      return (
        <Svg {...props}>
          <Path d="M1 3h15v13H1z" />
          <Path d="M16 8h4l3 3v5h-7V8z" />
          <Circle cx="5.5" cy="18.5" r="2.5" />
          <Circle cx="18.5" cy="18.5" r="2.5" />
        </Svg>
      );
    case 'alert-circle':
      return (
        <Svg {...props}>
          <Circle cx="12" cy="12" r="10" />
          <Line x1="12" y1="8" x2="12" y2="12" />
          <Line x1="12" y1="16" x2="12.01" y2="16" />
        </Svg>
      );
  }
}

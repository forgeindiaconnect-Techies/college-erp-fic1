import { Dimensions, PixelRatio } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export const isSmallPhone = SCREEN_WIDTH < 360;
export const isTablet = SCREEN_WIDTH >= 600;

export const wp = (percentage: number): number =>
  Math.round((SCREEN_WIDTH * percentage) / 100);

export const hp = (percentage: number): number =>
  Math.round((SCREEN_HEIGHT * percentage) / 100);

export const rf = (size: number): number => {
  const scale = Math.min(Math.max(SCREEN_WIDTH / 390, 0.85), 1.25);
  return Math.round(PixelRatio.roundToNearestPixel(size * scale));
};

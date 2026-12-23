import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Rect } from 'react-native-svg';
import { colors, radii } from '../theme/tokens';

interface ReedLogoProps {
  size?: 'sm' | 'md' | 'lg';
  withDot?: boolean;
}

export function ReedLogo({ size = 'md', withDot = false }: ReedLogoProps) {
  const boxSize = size === 'lg' ? 64 : size === 'sm' ? 28 : 34;
  const svgSize = size === 'lg' ? 32 : size === 'sm' ? 16 : 18;

  return (
    <View
      style={[
        styles.box,
        {
          width: boxSize,
          height: boxSize,
          borderRadius: size === 'lg' ? radii.lg : radii.sm,
        },
      ]}
    >
      <Svg width={svgSize} height={svgSize} viewBox="0 0 32 32" fill="none">
        <Rect x="6" y="7" width="20" height="3" rx="1" fill="#FFFFFF" />
        <Rect x="6" y="14.5" width="14" height="3" rx="1" fill="#C1ECD4" />
        <Rect x="6" y="22" width="18" height="3" rx="1" fill="#FFFFFF" />
        {withDot && <Circle cx="24.5" cy="16" r="2.2" fill={colors.accent} />}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.primaryContainer,
  },
});

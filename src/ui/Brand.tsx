import React from 'react';
import { Platform, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import MaskedView from '@react-native-masked-view/masked-view';
import { Asset } from 'expo-asset';
import { Image } from 'expo-image';
import Svg, { Path } from 'react-native-svg';
import { color, text } from './theme';

const marks = {
  large: { width: 93.077, height: 120, drawingHeight: 122.396,
    mask: require('../../assets/brand/mark-large-mask.svg'), drawing: require('../../assets/brand/mark-large.svg') },
  small: { width: 24.414, height: 31.475, drawingHeight: 32.104,
    mask: require('../../assets/brand/mark-small-mask.svg'), drawing: require('../../assets/brand/mark-small.svg') },
};

export function BrandMark({ size }: { size: keyof typeof marks }) {
  const { width, height, drawingHeight, mask, drawing } = marks[size];
  const shape = { width, height };
  const content = <Image source={drawing} style={{ width, height: drawingHeight, top: (height - drawingHeight) / 2 }} />;
  if (Platform.OS === 'web') {
    const web = { ...shape, maskImage: `url("${Asset.fromModule(mask).uri}")`, maskSize: 'contain', maskRepeat: 'no-repeat' };
    return <View style={web as ViewStyle}>{content}</View>;
  }
  return <MaskedView style={shape} maskElement={<Image style={shape} source={mask} />}>{content}</MaskedView>;
}

export function Wordmark({large = false}: {large?: boolean}) {
  return (
    <Svg width={large ? 92 : 55} height={large ? 40 : 24} viewBox="0 0 92 40" fill="#000" accessible={large} accessibilityLabel="이사찜">
      <Path fillRule="evenodd" d="M11.36 0C5.1 0 0 4.6 0 10.7V29.3C0 35.4 5.1 40 11.36 40S22.75 35.4 22.75 29.3V10.7C22.75 4.6 17.62 0 11.36 0ZM11.36 3.6C15.62 3.6 18.75 6.74 18.75 10.7V29.3C18.75 33.26 15.62 36.4 11.36 36.4S4 33.26 4 29.3V10.7C4 6.74 7.1 3.6 11.36 3.6Z" />
      <Path d="M24.75 0H28.75V40H24.75ZM39.25 0H43.25V12C43.25 22.35 45.9 31 51.25 37.62L47.94 40Q43.35 33.94 41.25 26.85Q39.15 33.94 34.56 40L31.25 37.62C36.6 31 39.25 22.35 39.25 12ZM53.25 0H57.25V18.25H60V21.75H57.25V40H53.25Z" />
      <Path d="M62.38 0H73.25V3.6H69.88V11.9Q69.88 16.85 73.52 19.91L70.7 22.75Q69 21.35 67.88 19Q66.7 21.35 65 22.75L62.22 19.91Q65.88 16.85 65.88 11.9V3.6H62.38ZM74.38 0H85.25V3.6H81.88V11.9Q81.88 16.85 85.52 19.91L82.7 22.75Q81 21.35 79.88 19Q78.7 21.35 77 22.75L74.22 19.91Q77.88 16.85 77.88 11.9V3.6H74.38ZM87.25 0H91.25V22.75H87.25Z" />
      <Path fillRule="evenodd" d="M62.38 24.75H91.25V40H62.38ZM66.38 28.38V36.38H87.25V28.38Z" />
    </Svg>
  );
}

export function PartnerBrand() {
  return (
    <View accessible accessibilityLabel="이사찜 파트너스" style={styles.brand}>
      <BrandMark size="small" />
      <Wordmark />
      <View style={styles.line} />
      <Text style={[text.navTitle, { color: color.body }]}>파트너스</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { height: 64, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8 },
  line: { width: 1, height: 20, backgroundColor: '#EEE' },
});

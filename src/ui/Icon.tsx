import React from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';

const icons = {
  'arrow-right': [require('../../assets/icons/arrow-right.svg'), 16, 16],
  'arrow-right-small': [require('../../assets/icons/arrow-right-small.svg'), 13.27, 13.27],
  'avatar-person': [require('../../assets/icons/avatar-person.svg'), 20, 24],
  back: [require('../../assets/icons/back.svg'), 8, 14],
  bell: [require('../../assets/icons/bell.svg'), 18, 19.5],
  'bell-menu': [require('../../assets/icons/bell-menu.svg'), 18, 19.5],
  'bell-small': [require('../../assets/icons/bell-small.svg'), 13.99, 16],
  calendar: [require('../../assets/icons/calendar.svg'), 22, 22],
  chat: [require('../../assets/icons/chat.svg'), 24, 24],
  check: [require('../../assets/icons/check.svg'), 12.67, 9.33],
  'check-badge': [require('../../assets/icons/check-badge.svg'), 40, 40],
  'check-large': [require('../../assets/icons/check-large.svg'), 34.5, 25],
  'chevron-down': [require('../../assets/icons/chevron-down.svg'), 14, 8],
  'chevron-right': [require('../../assets/icons/chevron-right.svg'), 6.6, 11.6],
  clear: [require('../../assets/icons/clear.svg'), 9.6, 9.6],
  clock: [require('../../assets/icons/clock.svg'), 38, 38],
  flag: [require('../../assets/icons/flag.svg'), 18, 19],
  home: [require('../../assets/icons/home.svg'), 20, 22],
  'image-add': [require('../../assets/icons/image-add.svg'), 21, 21],
  info: [require('../../assets/icons/info.svg'), 16, 16],
  list: [require('../../assets/icons/list.svg'), 21, 21],
  mail: [require('../../assets/icons/mail.svg'), 16, 13],
  megaphone: [require('../../assets/icons/megaphone.svg'), 16, 13.7],
  mic: [require('../../assets/icons/mic.svg'), 14, 20],
  minus: [require('../../assets/icons/minus.svg'), 16, 2],
  more: [require('../../assets/icons/more.svg'), 16, 4],
  person: [require('../../assets/icons/person.svg'), 20, 24],
  plus: [require('../../assets/icons/plus.svg'), 16, 16],
  prohibited: [require('../../assets/icons/prohibited.svg'), 20, 20],
  question: [require('../../assets/icons/question.svg'), 16, 16],
  receipt: [require('../../assets/icons/receipt.svg'), 17, 15],
  retry: [require('../../assets/brand/retry.svg'), 24, 24],
  search: [require('../../assets/icons/search.svg'), 20, 20],
  'sign-out': [require('../../assets/icons/sign-out.svg'), 20, 16.4],
} as const;

export type IconName = keyof typeof icons;

interface Props {
  name: IconName;
  /** 아이콘이 차지하는 칸의 크기. 그림은 디자인의 원래 크기로 가운데에 놓인다. */
  size?: number;
  color?: string;
}

export function Icon({ name, size = 24, color }: Props) {
  const [source, width, height] = icons[name];
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Image source={source} style={{ width, height }} tintColor={color} />
    </View>
  );
}

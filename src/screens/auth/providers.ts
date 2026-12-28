import { getLastProvider } from '../../auth/tokenStorage';

export const PROVIDERS = [
  { id: 'apple', name: 'Apple', background: '#000', foreground: '#FFF', logo: require('../../../assets/brand/apple.svg'), width: 17.3, height: 21.26 },
  { id: 'kakao', name: '카카오', background: '#FEE500', foreground: '#000000E6', logo: require('../../../assets/brand/kakao.svg'), width: 20, height: 18.34 },
  { id: 'naver', name: '네이버', background: '#1EC800', foreground: '#FFF', logo: require('../../../assets/brand/naver.svg'), width: 24, height: 24 },
  { id: 'google', name: 'Google', background: '#F6F6F6', foreground: '#000', logo: require('../../../assets/brand/google.svg'), width: 20, height: 20 },
] as const;

export type Provider = typeof PROVIDERS[number];

export const lastProvider = (): Provider | undefined => {
  const id = getLastProvider();
  return PROVIDERS.find(provider => provider.id === id);
};

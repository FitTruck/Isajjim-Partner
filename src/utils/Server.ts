import { Platform } from 'react-native';

const DEFAULT_DOMAIN = Platform.OS === 'web' ? 'http://localhost:8080' : 'https://isajjim-api.kro.kr';

export const BACKEND_DOMAIN = process.env.EXPO_PUBLIC_BACKEND_DOMAIN || DEFAULT_DOMAIN;

import { isAxiosError } from 'axios';

const NETWORK_ERROR = '인터넷 연결을 확인하고 다시 시도해 주세요';
const UNKNOWN_ERROR = '잠시 후 다시 시도해 주세요';

export class UnsupportedPhotoError extends Error {
  constructor() {
    super('지원하지 않는 사진 형식이에요. JPG/JPEG, PNG, WebP, HEIC, HEIF, GIF, AVIF 중에서 선택해 주세요');
  }
}

export function errorCode(error: unknown): string | undefined {
  const code = isAxiosError(error) ? error.response?.data?.code : undefined;
  return typeof code === 'string' ? code : undefined;
}

export const isOffline = (error: unknown): boolean => isAxiosError(error) && !error.response;

export function errorMessage(error: unknown): string {
  if (error instanceof UnsupportedPhotoError) return error.message;
  if (isOffline(error)) return NETWORK_ERROR;
  const message = isAxiosError(error) ? error.response?.data?.message : undefined;
  return typeof message === 'string' && message ? message : UNKNOWN_ERROR;
}

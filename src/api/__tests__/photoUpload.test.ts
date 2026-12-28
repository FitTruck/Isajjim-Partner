import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import api from '../axiosInstance';
import { errorMessage } from '../errors';
import { uploadPhoto } from '../photoUpload';

jest.mock('../axiosInstance', () => ({
  post: jest.fn(async () => ({
    data: { data: { urls: [{ presignedUrl: 'https://signed', fileUrl: 'https://photo' }] } },
  })),
}));

beforeEach(() => {
  jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('bytes'));
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

it.each([
  { photo: { fileName: null, mimeType: 'image/png' }, extension: 'png', type: 'image/png' },
  { photo: { mimeType: 'image/heic' }, extension: 'heic', type: 'image/heic' },
  { photo: { fileName: 'old.HEIC', mimeType: 'image/jpeg' }, extension: 'jpg', type: 'image/jpeg' },
  { photo: { fileName: '등록증.JPEG' }, extension: 'jpeg', type: 'image/jpeg' },
  { photo: { fileName: 'photo.HEIF' }, extension: 'heif', type: 'image/heif' },
  { photo: { fileName: 'photo.webp' }, extension: 'webp', type: 'image/webp' },
  { photo: { fileName: 'photo.gif' }, extension: 'gif', type: 'image/gif' },
  { photo: { uri: 'file:///photo.avif?cache=1' }, extension: 'avif', type: 'image/avif' },
  { photo: { fileName: '등록증', uri: 'file:///image.PNG' }, extension: 'png', type: 'image/png' },
])('서명 요청에 .$extension, PUT 헤더에 $type 사용 ($photo)', async ({ photo, extension, type }) => {
  await expect(uploadPhoto('CHAT', { uri: 'file:///photo', ...photo })).resolves.toBe('https://photo');
  expect(api.post).toHaveBeenCalledWith('/api/v1/presigned-url', {
    folder: 'CHAT', fileNames: [expect.stringMatching(new RegExp(`\\.${extension}$`, 'i'))],
  });
  expect(fetch).toHaveBeenCalledWith('https://signed', expect.objectContaining({
    method: 'PUT', headers: { 'Content-Type': type },
  }));
});

it.each([
  { fileName: 'photo.jpg', mimeType: 'image/svg+xml' },
  { fileName: 'photo.bmp' },
  { fileName: null },
])('형식을 지원하지 않거나 알 수 없으면 서명 요청 전에 안내한다 (%j)', async photo => {
  const result = uploadPhoto('BUSINESS_REGISTRATION', { uri: 'file:///photo', ...photo });
  await expect(result.catch(errorMessage)).resolves.toContain('지원하지 않는 사진 형식');
  expect(api.post).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
});

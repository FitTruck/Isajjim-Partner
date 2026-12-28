import type { ImagePickerAsset } from 'expo-image-picker';
import api from './axiosInstance';
import { UnsupportedPhotoError } from './errors';
import { uploadFile } from './uploadFile';

type Folder = 'CHAT' | 'BUSINESS_REGISTRATION';
type Photo = Pick<ImagePickerAsset, 'uri' | 'fileName' | 'mimeType'>;

// 서버는 파일명에서 확장자만 가져와 PUT의 Content-Type을 서명한다.
const PHOTO_FORMATS = [
  ['jpg', 'image/jpeg'], ['jpeg', 'image/jpeg'], ['png', 'image/png'], ['webp', 'image/webp'],
  ['heic', 'image/heic'], ['heif', 'image/heif'], ['gif', 'image/gif'], ['avif', 'image/avif'],
] as const;

function photoFormat({ mimeType, fileName, uri }: Photo) {
  const type = mimeType?.trim().toLowerCase();
  if (type) return PHOTO_FORMATS.find(([, mime]) => mime === type);

  const suffix = /\.([a-z0-9]+)$/i;
  const match = fileName?.match(suffix) ?? uri.split(/[?#]/, 1)[0].match(suffix);
  const extension = match?.[1].toLowerCase();
  return PHOTO_FORMATS.find(([ext]) => ext === extension);
}

/** 사진을 올리고 서버에 저장할 주소를 돌려준다. */
export async function uploadPhoto(folder: Folder, photo: Photo): Promise<string> {
  const format = photoFormat(photo);
  if (!format) throw new UnsupportedPhotoError();
  const [extension, mimeType] = format;
  const fileNames = [`photo.${extension}`];
  const response = await api.post('/api/v1/presigned-url', { folder, fileNames });
  const { presignedUrl, fileUrl } = response.data.data.urls[0];
  await uploadFile(presignedUrl, photo.uri, mimeType);
  return fileUrl;
}

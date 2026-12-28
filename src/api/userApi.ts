import api from './axiosInstance';

export interface Me { name: string; profileImageUrl?: string }

export async function getMe(): Promise<Me> {
  return (await api.get('/api/v1/users/me')).data.data;
}

export async function withdraw(): Promise<void> {
  await api.delete('/api/v1/users/withdrawal');
}

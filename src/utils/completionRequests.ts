import AsyncStorage from '@react-native-async-storage/async-storage';
import { getMyUserId } from '../auth/tokenStorage';

// 완료를 요청해도 서버의 예약 상태는 그대로다. 요청을 보냈는지는 기기에 적어 둔다.
const key = () => 'completionRequested:' + (getMyUserId() ?? 'guest');

async function read(): Promise<number[]> {
  try {
    const saved = JSON.parse(await AsyncStorage.getItem(key()) ?? '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export async function wasCompletionRequested(quoteRequestId: number): Promise<boolean> {
  return (await read()).includes(quoteRequestId);
}

export async function saveCompletionRequested(quoteRequestId: number): Promise<void> {
  const ids = await read();
  if (!ids.includes(quoteRequestId)) await AsyncStorage.setItem(key(), JSON.stringify([...ids, quoteRequestId].slice(-100)));
}

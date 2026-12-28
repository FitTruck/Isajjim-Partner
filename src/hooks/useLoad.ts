import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

export interface Loaded<T> {
  data: T | undefined;
  /** 보여줄 데이터가 하나도 없을 때의 오류. 새로 고치다 난 오류는 가진 데이터를 가리지 않는다. */
  error: unknown;
  refreshing: boolean;
  /** 사용자가 당겨서 새로 고칠 때. */
  refresh: () => void;
  reload: () => Promise<void>;
}

/** 화면이 보일 때마다 불러온다. key가 바뀌면 가진 데이터를 버리고 새로 불러온다. */
export function useLoad<T>(load: () => Promise<T>, key: string | number = ''): Loaded<T> {
  const [state, setState] = useState<{ key: string | number; data?: T; error?: unknown }>({ key });
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(load);
  useEffect(() => { latest.current = load; });
  const attempt = useRef(0);

  const reload = useCallback(async () => {
    const current = ++attempt.current;
    try {
      const data = await latest.current();
      if (current === attempt.current) setState({ key, data });
    } catch (error) {
      if (current !== attempt.current) return;
      setState(previous => previous.key === key && previous.data !== undefined ? previous : { key, error });
    }
  }, [key]);

  useFocusEffect(useCallback(() => {
    void reload();
    return () => { attempt.current++; };
  }, [reload]));

  const refresh = useCallback(() => {
    setRefreshing(true);
    void reload().finally(() => setRefreshing(false));
  }, [reload]);

  const current = state.key === key ? state : { key };
  return { data: current.data, error: current.error, refreshing, refresh, reload };
}

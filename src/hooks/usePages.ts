import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

export interface PageResult<T> { items: T[]; last: boolean; total?: number }

interface State<T> { key: string; items?: T[]; page: number; last: boolean; total?: number; error?: unknown }

const empty = <T,>(key: string): State<T> => ({ key, page: 0, last: false });

/** 스크롤하면 이어서 불러오는 목록. 화면이 다시 보이면 첫 쪽부터 새로 받는다. */
export function usePages<T>(load: (page: number) => Promise<PageResult<T>>, idOf: (item: T) => number, key = '') {
  const [state, setState] = useState<State<T>>(() => empty(key));
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const latest = useRef({ load, idOf });
  useEffect(() => { latest.current = { load, idOf }; });
  const attempt = useRef(0);
  const more = useRef(false);

  const reload = useCallback(async () => {
    const current = ++attempt.current;
    more.current = false;
    setLoadingMore(false);
    try {
      const { items, last, total } = await latest.current.load(0);
      if (current === attempt.current) setState({ key, items, last, total, page: 0 });
    } catch (error) {
      if (current !== attempt.current) return;
      setState(previous => previous.key === key && previous.items ? previous : { ...empty<T>(key), error });
    }
  }, [key]);

  useFocusEffect(useCallback(() => {
    void reload();
    return () => { attempt.current++; more.current = false; };
  }, [reload]));

  const loadMore = useCallback(async () => {
    if (more.current || state.key !== key || !state.items || state.last) return;
    more.current = true;
    setLoadingMore(true);
    const current = attempt.current;
    const page = state.page + 1;
    try {
      const { items, last, total } = await latest.current.load(page);
      if (current !== attempt.current) return;
      setState(previous => {
        // 그사이 새 항목이 생기면 쪽 경계가 밀려 같은 항목이 다시 온다.
        const known = new Set((previous.items ?? []).map(latest.current.idOf));
        const fresh = items.filter(item => !known.has(latest.current.idOf(item)));
        return { key, items: [...(previous.items ?? []), ...fresh], last, total, page };
      });
    } catch {
      // 다음에 끝까지 스크롤하면 같은 쪽을 다시 요청한다.
    } finally {
      if (current === attempt.current) {
        more.current = false;
        setLoadingMore(false);
      }
    }
  }, [key, state]);

  const refresh = useCallback(() => {
    setRefreshing(true);
    void reload().finally(() => setRefreshing(false));
  }, [reload]);

  const current = state.key === key ? state : empty<T>(key);
  return { items: current.items, total: current.total, error: current.error, refreshing, loadingMore, refresh, reload, loadMore };
}

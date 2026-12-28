import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '../api/errors';
import { showAlert } from '../utils/alert';

/**
 * 버튼으로 실행하는 요청. 끝날 때까지 두 번 눌러도 한 번만 보낸다.
 * onError가 true를 돌려주면 처리한 오류로 보고 기본 안내를 띄우지 않는다.
 */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  const run = useCallback(async (action: () => Promise<void>, onError?: (error: unknown) => boolean | void) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      await action();
    } catch (error) {
      if (mounted.current && !onError?.(error)) showAlert('처리하지 못했어요', errorMessage(error));
    } finally {
      running.current = false;
      if (mounted.current) setBusy(false);
    }
  }, []);

  return { busy, run };
}

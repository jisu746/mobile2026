// 복사 버튼 공용 처리. 웹에서는 Alert 창이 뜨지 않아 결과를 화면에 표시한다
import { useEffect, useState } from 'react';
import * as Clipboard from 'expo-clipboard';

export function useCopy(text: string) {
  const [result, setResult] = useState<'' | 'done' | 'failed'>('');
  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(''), 2000);
    return () => clearTimeout(timer);
  }, [result]);
  const copy = () =>
    Clipboard.setStringAsync(text).then(
      (ok) => setResult(ok ? 'done' : 'failed'),
      () => setResult('failed'),
    );
  return { result, copy };
}

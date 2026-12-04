import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { errMsg } from '../utils';

// Carrega dados sempre que a tela ganha foco (volta de formulário, etc.)
export function useLoad<T>(fn: () => Promise<T>, deps: any[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try { setError(''); setData(await fn()); } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
  }, deps); // eslint-disable-line
  useFocusEffect(useCallback(() => { load(); }, [load]));
  return { data, loading, error, reload: load };
}

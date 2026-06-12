import { useState, useEffect, useCallback } from 'react';

interface UseDataState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

interface UseDataReturn<T> extends UseDataState<T> {
  refetch: () => Promise<void>;
}

export function useData<T>(
  fetcher: () => Promise<T>,
  deps: unknown[] = []
): UseDataReturn<T> {
  const [state, setState] = useState<UseDataState<T>>({
    data: null,
    loading: true,
    error: null,
  });

  const refetch = useCallback(async () => {
    setState(s => ({ ...s, loading: true }));
    try {
      const result = await fetcher();
      setState({ data: result, loading: false, error: null });
    } catch (err) {
      setState({
        data: null,
        loading: false,
        error: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  }, [fetcher]);

  useEffect(() => {
    refetch();
  }, deps);

  return { ...state, refetch };
}

// Mutation hook for POST/PUT/DELETE operations
interface UseMutationReturn<T> {
  mutate: () => Promise<T>;
  loading: boolean;
  error: string | null;
}

export function useMutation<T>(
  mutator: () => Promise<T>,
  onSuccess?: (data: T) => void
): UseMutationReturn<T> {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutate = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await mutator();
      onSuccess?.(result);
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [mutator, onSuccess]);

  return { mutate, loading, error };
}

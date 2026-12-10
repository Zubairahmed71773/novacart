import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../api/client';

/**
 * Small helper for loading data:
 *   const { data, loading, error, reload } = useFetch(() => productApi.get(slug), [slug]);
 */
export default function useFetch(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(fetcher, deps);

  const run = useCallback(() => {
    let active = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    load()
      .then((data) => active && setState({ data, loading: false, error: null }))
      .catch((err) => active && setState({ data: null, loading: false, error: getErrorMessage(err) }));
    return () => {
      active = false;
    };
  }, [load]);

  useEffect(() => run(), [run]);

  return { ...state, reload: run, setData: (data) => setState((s) => ({ ...s, data })) };
}

import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../services/api.client';

export function useThreads({ responsibility, segment, isUnread, isImportant, search, page = 1, accountId }) {
  const [threads, setThreads] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, pages: 1, limit: 20 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchThreads = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (responsibility) params.set('responsibility', responsibility);
      if (segment) params.set('segment', segment);
      if (typeof isUnread === 'boolean') params.set('isUnread', String(isUnread));
      if (typeof isImportant === 'boolean') params.set('isImportant', String(isImportant));
      if (search && search.trim()) params.set('search', search.trim());
      if (accountId) params.set('accountId', accountId);
      if (page) params.set('page', String(page));

      const queryString = params.toString() ? `?${params.toString()}` : '';
      const response = await apiRequest(`/threads${queryString}`);

      // apiRequest returns the envelope's data field
      setThreads(Array.isArray(response) ? response : response.threads || []);
      if (response.pagination) {
        setMeta(response.pagination);
      }
    } catch (err) {
      setError(err.message || 'Failed to load threads');
    } finally {
      setLoading(false);
    }
  }, [responsibility, segment, isUnread, isImportant, search, page, accountId]);

  useEffect(() => {
    fetchThreads();
  }, [fetchThreads]);

  return {
    threads,
    setThreads,
    meta,
    loading,
    error,
    refreshThreads: fetchThreads,
  };
}

import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../services/api.client';

export function useDashboardMetrics(accountId) {
  const [metrics, setMetrics] = useState({
    total: 0,
    unread: 0,
    important: 0,
    actionRequired: 0,
    waitingForResponse: 0,
    assistantToReply: 0,
    clientToReply: 0,
    needsReview: 0,
    noReplyNeeded: 0,
    upcomingMeetings: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchMetrics = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const query = accountId ? `?accountId=${accountId}` : '';
      const data = await apiRequest(`/dashboard/metrics${query}`);
      setMetrics(data);
    } catch (err) {
      setError(err.message || 'Failed to load metrics');
    } finally {
      setLoading(false);
    }
  }, [accountId]);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  return {
    metrics,
    loading,
    error,
    refreshMetrics: fetchMetrics,
  };
}

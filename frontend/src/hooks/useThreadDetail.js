import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../services/api.client';

export function useThreadDetail(threadId, onThreadUpdated) {
  const [thread, setThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [updating, setUpdating] = useState(false);

  const fetchDetail = useCallback(async () => {
    if (!threadId) {
      setThread(null);
      setMessages([]);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await apiRequest(`/threads/${threadId}`);
      setThread(data.thread);
      setMessages(data.messages || []);
    } catch (err) {
      setError(err.message || 'Failed to load thread conversation');
    } finally {
      setLoading(false);
    }
  }, [threadId]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const classify = async (replyResponsibility, segments, reasonNote) => {
    if (!threadId) return;
    try {
      setUpdating(true);
      const updated = await apiRequest(`/threads/${threadId}/classify`, {
        method: 'PATCH',
        body: { replyResponsibility, segments, reasonNote },
      });
      setThread(updated);
      onThreadUpdated?.(updated);
      return updated;
    } finally {
      setUpdating(false);
    }
  };

  const toggleUnread = async () => {
    if (!thread) return;
    const newStatus = !thread.isUnread;
    const updated = await apiRequest(`/threads/${threadId}/status`, {
      method: 'PATCH',
      body: { isUnread: newStatus },
    });
    setThread(updated);
    onThreadUpdated?.(updated);
    return updated;
  };

  const toggleImportant = async () => {
    if (!thread) return;
    const newStatus = !thread.isImportant;
    const updated = await apiRequest(`/threads/${threadId}/status`, {
      method: 'PATCH',
      body: { isImportant: newStatus },
    });
    setThread(updated);
    onThreadUpdated?.(updated);
    return updated;
  };

  const reanalyze = async () => {
    if (!threadId) return;
    try {
      setUpdating(true);
      const data = await apiRequest(`/threads/${threadId}/reanalyze`, {
        method: 'POST',
        body: { forceOverride: true },
      });
      setThread(data.thread);
      onThreadUpdated?.(data.thread);
      return data.thread;
    } finally {
      setUpdating(false);
    }
  };

  return {
    thread,
    messages,
    loading,
    error,
    updating,
    refreshDetail: fetchDetail,
    classify,
    toggleUnread,
    toggleImportant,
    reanalyze,
  };
}

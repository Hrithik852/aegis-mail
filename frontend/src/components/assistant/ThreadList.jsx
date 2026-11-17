import React from 'react';
import { ThreadListItem } from './ThreadListItem';
import { ThreadListSkeleton } from '../ui/Skeleton';
import { EmptyState } from '../ui/EmptyState';
import { CheckCircle2 } from 'lucide-react';

export function ThreadList({
  threads = [],
  selectedThreadId,
  onSelectThread,
  loading = false,
  filterContext = 'Inbox',
}) {
  if (loading && threads.length === 0) {
    return <ThreadListSkeleton />;
  }

  if (threads.length === 0) {
    return (
      <EmptyState
        icon={CheckCircle2}
        title="All caught up!"
        description={`No conversations found matching ${filterContext}. Everything in this view has been handled.`}
      />
    );
  }

  return (
    <div className="flex-1 overflow-y-auto divide-y divide-white/[0.04]">
      {threads.map((thread) => (
        <ThreadListItem
          key={thread._id}
          thread={thread}
          isSelected={selectedThreadId === thread._id}
          onClick={() => onSelectThread(thread._id)}
        />
      ))}
    </div>
  );
}

export default ThreadList;

import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMarkAllRead, useMarkRead, useNotificationSocket, useNotifications } from '../hooks/useNotifications';
import { timeAgo } from '../utils/format';
import { BellIcon } from './icons';

export default function NotificationBell() {
  useNotificationSocket();
  const navigate = useNavigate();
  const { data } = useNotifications();
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Close on outside click and on Escape
  useEffect(() => {
    if (!open) return;
    const onClick = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const unread = data?.unreadCount ?? 0;

  function openItem(n) {
    if (!n.read) markRead.mutate(n.id);
    setOpen(false);
    if (n.link.startsWith('/')) navigate(n.link);
    else if (n.link.startsWith('https://github.com/')) window.open(n.link, '_blank', 'noopener,noreferrer');
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications (${unread} unread)`}
        aria-expanded={open}
        className="btn btn-secondary px-3 py-1.5 relative"
      >
        <BellIcon />
        {unread > 0 && (
          <span className="absolute -right-1.5 -top-1.5 min-w-[1.25rem] rounded-full bg-primary px-1 text-center text-xs font-medium text-on-primary">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="card absolute -right-14 z-40 sm:right-0 mt-2 w-80 max-w-[90vw] shadow-lg">
          <div className="flex items-center justify-between border-b border-line px-3 py-2">
            <h2 className="text-sm font-bold">Notifications</h2>
            <button
              onClick={() => markAll.mutate()}
              disabled={unread === 0 || markAll.isPending}
              className="link text-xs disabled:opacity-40"
            >
              Mark all read
            </button>
          </div>

          {data?.items.length === 0 && (
            <p className="p-4 text-sm text-ink-muted">
              Nothing yet. Follow an organization to hear about its new beginner-friendly issues. We check GitHub about every 15 minutes.
            </p>
          )}

          <ul className="max-h-96 overflow-y-auto">
            {data?.items.map((n) => (
              <li key={n.id}>
                <button
                  onClick={() => openItem(n)}
                  className={`block w-full border-b border-line px-3 py-2 text-left text-sm last:border-0 hover:bg-sunken ${
                    n.read ? 'text-ink-muted' : 'font-medium'
                  }`}
                >
                  {/* Plain text on purpose: React escapes it */}
                  <span className="block break-words">{n.message}</span>
                  <span className="text-xs font-normal text-ink-muted">{timeAgo(n.createdAt)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
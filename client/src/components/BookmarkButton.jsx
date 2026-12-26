import { useAddBookmark, useRemoveBookmark } from '../hooks/useBookmarks';
import { useAuth } from '../context/AuthContext';

// `issue` needs: repoFullName, number, bookmarkId (null when not bookmarked)
export default function BookmarkButton({ issue }) {
  const { user } = useAuth();
  const add = useAddBookmark();
  const remove = useRemoveBookmark();
  if (!user) return null;
  const bookmarked = Boolean(issue.bookmarkId);
  const pending = add.isPending || remove.isPending;

  const toggle = () =>
    bookmarked ? remove.mutate(issue.bookmarkId) : add.mutate({ repo: issue.repoFullName, number: issue.number });

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={bookmarked}
      className={`rounded-md border px-3 py-1 text-xs disabled:opacity-60 ${
        bookmarked
          ? 'border-primary bg-primary-soft text-primary'
          : 'border-line-strong bg-surface hover:bg-sunken'
      }`}
    >
      {bookmarked ? 'Bookmarked' : 'Bookmark'}
    </button>
  );
}

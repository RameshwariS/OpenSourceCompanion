const STATE_STYLES = {
  open: 'bg-primary-soft text-primary',
  merged: 'bg-primary text-on-primary',
  closed: 'bg-sunken-strong text-ink',
};

const REVIEW_LABELS = {
  approved: ['Approved', 'text-primary'],
  changes_requested: ['Changes requested', 'text-warning'],
  none: ['Awaiting review', 'text-ink-muted'],
};

export function PullRequestState({ state, draft }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${STATE_STYLES[state]}`}>
      {draft ? 'Draft' : state}
    </span>
  );
}

export function ReviewStatus({ status }) {
  if (!status) return null;
  const [label, color] = REVIEW_LABELS[status];
  return <span className={`text-xs ${color}`}>{label}</span>;
}
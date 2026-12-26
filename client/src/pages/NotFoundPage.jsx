import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl">
      <EmptyState heading="h1" title="We couldn’t find that page" description="The link may be old, or the address may have a typo.">
        <Link to="/" className="btn btn-primary">
          Back to home
        </Link>
      </EmptyState>
    </div>
  );
}

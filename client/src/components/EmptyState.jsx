import ContourLines from './ContourLines';
import RedPanda from './RedPanda';

/** `heading` is "h1" where this is the whole page */
export default function EmptyState({ title, description, heading: Heading = 'h2', children }) {
  return (
    <div className="card overflow-hidden text-center">
      {/* The lines stay inside this picture, so there are none behind the text below it */}
      <div className="relative flex justify-center pt-6">
        <ContourLines className="absolute inset-0 h-full w-full" />
        <RedPanda className="relative h-28 w-28" />
      </div>
      <div className="border-t border-line px-6 py-8">
        <Heading className="text-xl font-bold">{title}</Heading>
        {description && <p className="mx-auto mt-1 max-w-lg text-sm text-ink-muted">{description}</p>}
        {children && <div className="mt-4">{children}</div>}
      </div>
    </div>
  );
}

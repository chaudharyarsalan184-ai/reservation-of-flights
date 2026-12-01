import { ButtonLink } from '@/components/ui/button';

// Fuller 404 (search box + popular routes) arrives with the search widget in Phase 4/5.
export default function NotFound() {
  return (
    <div className="container-page flex min-h-[70dvh] flex-col items-start justify-center py-20">
      <p className="text-sm font-semibold text-primary">Error 404</p>
      <h1 className="mt-2 text-h1">We couldn&apos;t find that page</h1>
      <p className="mt-4 max-w-xl text-lead text-fg-muted">
        The link may be out of date, or the page may have moved.
      </p>
      <ButtonLink href="/" className="mt-8" variant="primary">
        Go to the home page
      </ButtonLink>
    </div>
  );
}

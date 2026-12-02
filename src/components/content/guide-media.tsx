import Image from 'next/image';
import { PlaneGlyph } from '@/components/home/hero-sky';
import { cn } from '@/lib/cn';
import type { ResolvedImage } from '@/lib/images.server';

/**
 * Cover art for blog posts: the post's photo, or a branded sky panel while no licensed photo has
 * been supplied. Fills its parent, so the parent sets the aspect ratio and the corner radius.
 */
export function GuideCover({
  image,
  sizes,
  priority,
  label,
  className,
}: {
  image: ResolvedImage | null;
  sizes: string;
  priority?: boolean;
  /** Short text shown on the placeholder (topic name). */
  label?: string;
  className?: string;
}) {
  if (image) {
    return (
      <Image
        src={image.src}
        alt={image.alt}
        fill
        sizes={sizes}
        priority={priority}
        fetchPriority={priority ? 'high' : undefined}
        placeholder="blur"
        blurDataURL={image.blurDataURL}
        className={cn('object-cover', className)}
      />
    );
  }
  return (
    <div
      aria-hidden
      className={cn(
        'absolute inset-0 overflow-hidden bg-band bg-[radial-gradient(70%_90%_at_85%_0%,rgb(30_107_255/0.55),transparent_60%),radial-gradient(45%_60%_at_0%_100%,rgb(255_91_58/0.22),transparent_60%)]',
        className,
      )}
    >
      <PlaneGlyph className="absolute -right-6 -bottom-8 size-[46%] -rotate-[20deg] text-white/10" />
      <span className="absolute top-4 left-4 h-px w-16 bg-white/30" />
      {label ? (
        <span className="absolute bottom-4 left-4 text-xs font-semibold tracking-wide text-sky-200 uppercase">
          {label}
        </span>
      ) : null}
    </div>
  );
}

/** Photo credit shown over the bottom-right corner of a cover image. */
export function CoverCredit({ credit }: { credit?: string }) {
  if (!credit) return null;
  return (
    <figcaption className="absolute right-3 bottom-3 max-w-[85%] truncate rounded-full bg-navy-950/60 px-2.5 py-1 text-[0.6875rem] text-white/90 backdrop-blur-sm">
      {credit}
    </figcaption>
  );
}

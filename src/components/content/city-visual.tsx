import Image from 'next/image';
import { cn } from '@/lib/cn';
import type { ImageSlot } from '@/lib/content/schema';
import { resolveImage } from '@/lib/images.server';

const GRADIENTS = [
  'from-sky-400 to-navy-700',
  'from-coral-400 to-navy-800',
  'from-sky-300 to-sky-700',
  'from-navy-400 to-navy-900',
];

/**
 * Photo for a content image slot, or a branded gradient placeholder (decorative, aria-hidden)
 * until the photo is supplied. The container's aspect ratio reserves the space (no layout shift);
 * `priority` only for the above-the-fold (LCP) image, everything else lazy-loads.
 */
export function CityVisual({
  image,
  label,
  index = 0,
  sizes,
  priority,
  className,
  showCredit,
}: {
  image?: ImageSlot | null;
  label: string;
  index?: number;
  sizes: string;
  priority?: boolean;
  className?: string;
  showCredit?: boolean;
}) {
  const img = resolveImage(image);
  return (
    <div className={cn('relative overflow-hidden bg-navy-800', className)}>
      {img ? (
        <>
          <Image
            src={img.src}
            alt={img.alt}
            fill
            sizes={sizes}
            priority={priority}
            fetchPriority={priority ? 'high' : undefined}
            placeholder="blur"
            blurDataURL={img.blurDataURL}
            className="object-cover"
          />
          {showCredit && img.credit ? (
            <span className="absolute right-2 bottom-2 rounded bg-navy-950/60 px-1.5 py-0.5 text-[0.6875rem] text-white">
              {img.credit}
            </span>
          ) : null}
        </>
      ) : (
        <div
          aria-hidden
          data-placeholder={label}
          className={cn('absolute inset-0 bg-gradient-to-br', GRADIENTS[index % GRADIENTS.length])}
        />
      )}
    </div>
  );
}

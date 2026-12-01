import Image from 'next/image';
import { cn } from '@/lib/cn';
import { imageIfPresent } from '@/lib/images.server';

const GRADIENTS = [
  'from-sky-400 to-navy-700',
  'from-coral-400 to-navy-800',
  'from-sky-300 to-sky-700',
  'from-navy-400 to-navy-900',
];

/**
 * City photo when supplied (Phase 6), otherwise a branded gradient placeholder.
 * `priority` for above-the-fold (LCP) usage only.
 */
export function CityVisual({
  image,
  label,
  index = 0,
  sizes,
  priority,
  className,
}: {
  image?: { src: string; alt: string } | null;
  label: string;
  index?: number;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  const img = imageIfPresent(image);
  return (
    <div className={cn('relative overflow-hidden bg-navy-800', className)}>
      {img ? (
        <Image
          src={img.src}
          alt={img.alt}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
        />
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

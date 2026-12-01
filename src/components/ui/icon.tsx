import type { SVGProps } from 'react';
import type { IconName } from './icon-paths';

export type { IconName } from './icon-paths';

/**
 * Icon referencing the SVG sprite rendered once by <IconSprite /> in the root layout.
 * Path data is never repeated per icon (smaller HTML and RSC payload) and never ships
 * in client bundles. Decorative by default (aria-hidden); pass `title` to label it.
 */
export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName;
  size?: number;
  title?: string;
}

export function Icon({ name, size = 20, title, className, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      className={className}
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      focusable="false"
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <use href={`#i-${name}`} />
    </svg>
  );
}

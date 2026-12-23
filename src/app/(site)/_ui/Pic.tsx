import type { CSSProperties } from 'react';
import { widthsFor, type Asset } from '@/lib/media';

interface PicProps {
  asset: Asset;
  alt: string;
  sizes: string;
  /** Load immediately: only for images visible on first paint. */
  eager?: boolean;
  priority?: 'high' | 'low';
  className?: string;
  style?: CSSProperties;
}

/** Responsive image for files stored in the database. */
export default function Pic({ asset, alt, sizes, eager, priority, className, style }: PicProps) {
  const widths = asset.external ? [] : widthsFor(asset.width);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already resized and cached by /media
    <img
      src={asset.external ? asset.base : `${asset.base}-${widths[widths.length - 1]}.webp`}
      srcSet={widths.length > 1 ? widths.map((w) => `${asset.base}-${w}.webp ${Math.min(w, asset.width)}w`).join(', ') : undefined}
      sizes={widths.length > 1 ? sizes : undefined}
      width={asset.width}
      height={asset.height}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={priority}
      decoding="async"
      className={className}
      style={{ backgroundColor: asset.tint, ...style }}
    />
  );
}

import type { ComponentProps } from 'react';

type Source = { src: string; width: number; height: number };
type Props = Omit<ComponentProps<'img'>, 'src' | 'srcSet' | 'alt'> & {
  sources: Source[];
  alt: string;
  density?: boolean;
};

export default function StaticImage({ sources, density, alt, width, height, ...props }: Props) {
  const primary = sources.at(-1);
  if (!primary) throw new Error('Static image needs at least one source');
  const srcSet = sources.map(({ src, width }, index) =>
    `${src} ${density ? `${index + 1}x` : `${width}w`}`,
  ).join(', ');

  // Generated variants are served directly by the static host.
  // eslint-disable-next-line @next/next/no-img-element
  return <img {...props} alt={alt} src={primary.src} srcSet={sources.length > 1 ? srcSet : undefined} width={width ?? primary.width} height={height ?? primary.height} />;
}

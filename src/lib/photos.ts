import type { ImageMetadata } from 'astro';

const files = import.meta.glob<{ default: ImageMetadata }>('../photos/*.{jpg,jpeg,png,webp,avif}', {
  eager: true,
});

/** A photo from src/photos/ by file name. A wrong name stops the build instead of showing a broken picture. */
export function photo(name: string): ImageMetadata {
  const found = files[`../photos/${name}`];
  if (!found) throw new Error(`No photo src/photos/${name}. Check the name in src/data/site.json.`);
  return found.default;
}

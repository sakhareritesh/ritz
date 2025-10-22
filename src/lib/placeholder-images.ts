// To resolve a Next.js/Turbopack issue with JSON imports, we use require() here.
const data = require('./placeholder-images.json');

export type ImagePlaceholder = {
  id: string;
  description: string;
  imageUrl: string;
  imageHint: string;
};

export const PlaceHolderImages: ImagePlaceholder[] = data.placeholderImages;

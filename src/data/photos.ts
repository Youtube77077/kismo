export const photos = {
  'sneaker-black-pink': require('@assets/products/sneaker-black-pink.jpg'),
  'sneaker-red-suede': require('@assets/products/sneaker-red-suede.jpg'),
  'watch-two-tone': require('@assets/products/watch-two-tone.jpg'),
  'card-graded-red': require('@assets/products/card-graded-red.jpg'),
} as const;

export type PhotoKey = keyof typeof photos;

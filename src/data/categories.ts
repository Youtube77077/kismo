import {
  Armchair,
  Bike,
  Footprints,
  Gem,
  Layers,
  Music,
  Palette,
  Shirt,
  Smartphone,
  Sparkles,
  ToyBrick,
  Watch,
  type LucideIcon,
} from 'lucide-react-native';

import type { ArtKey } from '@/sim/types';

export type CategoryId =
  | 'clothing'
  | 'shoes'
  | 'accessories'
  | 'collectibles'
  | 'tech'
  | 'home'
  | 'beauty'
  | 'sports'
  | 'toys'
  | 'music'
  | 'art'
  | 'luxury';

export type Category = {
  id: CategoryId;
  label: string;
  hint: string;
  icon: LucideIcon;
  art: ArtKey;
  subs: { id: string; label: string }[];
};

export const categories: Category[] = [
  {
    id: 'collectibles',
    label: 'Collectibles',
    hint: 'Cards, comics, coins',
    icon: Layers,
    art: 'slab',
    subs: [
      { id: 'sports-cards', label: 'Sports cards' },
      { id: 'tcg', label: 'Trading card games' },
      { id: 'sealed', label: 'Sealed boxes' },
      { id: 'comics', label: 'Comics' },
      { id: 'coins', label: 'Coins & stamps' },
      { id: 'memorabilia', label: 'Signed memorabilia' },
      { id: 'antiques', label: 'Antiques' },
    ],
  },
  {
    id: 'clothing',
    label: 'Clothing',
    hint: 'Streetwear, vintage, designer',
    icon: Shirt,
    art: 'hoodie',
    subs: [
      { id: 'hoodies', label: 'Hoodies' },
      { id: 'jackets', label: 'Jackets' },
      { id: 'tops', label: 'Tops & tees' },
      { id: 'jeans', label: 'Jeans' },
      { id: 'dresses', label: 'Dresses' },
      { id: 'vintage', label: 'Vintage' },
    ],
  },
  {
    id: 'shoes',
    label: 'Shoes',
    hint: 'Sneakers, boots and more',
    icon: Footprints,
    art: 'sneaker-high',
    subs: [
      { id: 'sneakers', label: 'Sneakers' },
      { id: 'runners', label: 'Runners' },
      { id: 'boots', label: 'Boots' },
      { id: 'designer-shoes', label: 'Designer' },
    ],
  },
  {
    id: 'accessories',
    label: 'Accessories',
    hint: 'Watches, bags, jewellery',
    icon: Watch,
    art: 'watch-diver',
    subs: [
      { id: 'watches', label: 'Watches' },
      { id: 'bags', label: 'Bags' },
      { id: 'jewellery', label: 'Jewellery' },
      { id: 'sunglasses', label: 'Sunglasses' },
      { id: 'hats', label: 'Hats' },
    ],
  },
  {
    id: 'tech',
    label: 'Tech',
    hint: 'Phones, audio, gaming',
    icon: Smartphone,
    art: 'headphones',
    subs: [
      { id: 'audio', label: 'Audio' },
      { id: 'gaming', label: 'Gaming' },
      { id: 'cameras', label: 'Cameras' },
      { id: 'phones', label: 'Phones' },
      { id: 'computers', label: 'Computers' },
    ],
  },
  {
    id: 'home',
    label: 'Home',
    hint: 'Decor, lighting, furniture',
    icon: Armchair,
    art: 'lamp',
    subs: [
      { id: 'lighting', label: 'Lighting' },
      { id: 'decor', label: 'Decor' },
      { id: 'furniture', label: 'Furniture' },
      { id: 'kitchen', label: 'Kitchen' },
    ],
  },
  {
    id: 'beauty',
    label: 'Beauty',
    hint: 'Fragrance, skincare, makeup',
    icon: Sparkles,
    art: 'perfume',
    subs: [
      { id: 'fragrance', label: 'Fragrance' },
      { id: 'skincare', label: 'Skincare' },
      { id: 'makeup', label: 'Makeup' },
    ],
  },
  {
    id: 'sports',
    label: 'Sports',
    hint: 'Bikes, fitness, outdoor',
    icon: Bike,
    art: 'skateboard',
    subs: [
      { id: 'skate', label: 'Skate' },
      { id: 'cycling', label: 'Cycling' },
      { id: 'fitness', label: 'Fitness' },
      { id: 'jerseys', label: 'Jerseys' },
    ],
  },
  {
    id: 'toys',
    label: 'Toys & hobbies',
    hint: 'Figures, bricks, models',
    icon: ToyBrick,
    art: 'figure',
    subs: [
      { id: 'figures', label: 'Figures' },
      { id: 'bricks', label: 'Building sets' },
      { id: 'models', label: 'Models' },
    ],
  },
  {
    id: 'music',
    label: 'Music',
    hint: 'Vinyl, instruments, gear',
    icon: Music,
    art: 'vinyl',
    subs: [
      { id: 'vinyl', label: 'Vinyl' },
      { id: 'instruments', label: 'Instruments' },
      { id: 'merch', label: 'Band merch' },
    ],
  },
  {
    id: 'art',
    label: 'Art & handmade',
    hint: 'Prints, ceramics, one-offs',
    icon: Palette,
    art: 'print',
    subs: [
      { id: 'prints', label: 'Prints' },
      { id: 'ceramics', label: 'Ceramics' },
      { id: 'handmade', label: 'Handmade' },
    ],
  },
  {
    id: 'luxury',
    label: 'Luxury',
    hint: 'Grails and high-end pieces',
    icon: Gem,
    art: 'ring',
    subs: [
      { id: 'luxury-watches', label: 'Watches' },
      { id: 'luxury-bags', label: 'Bags' },
      { id: 'fine-jewellery', label: 'Fine jewellery' },
    ],
  },
];

export const categoryById = (id: CategoryId) => categories.find((c) => c.id === id)!;
export const categoryLabel = (id: CategoryId) => categories.find((c) => c.id === id)?.label ?? id;
export const categoryIcon = (id: CategoryId) => categories.find((c) => c.id === id)?.icon ?? Gem;
export const subLabel = (cat: CategoryId, sub: string) =>
  categories.find((c) => c.id === cat)?.subs.find((s) => s.id === sub)?.label ?? sub;

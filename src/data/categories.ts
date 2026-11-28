import {
  Footprints,
  Gem,
  Layers,
  Shirt,
  Smartphone,
  Watch,
  type LucideIcon,
} from 'lucide-react-native';

import type { Category } from '@/sim/types';

export const categories: { id: Category; label: string; hint: string; icon: LucideIcon }[] = [
  { id: 'sneakers', label: 'Sneakers', hint: 'Grails, collabs, deadstock', icon: Footprints },
  { id: 'watches', label: 'Watches', hint: 'Vintage and modern', icon: Watch },
  { id: 'cards', label: 'Cards', hint: 'Graded slabs and sealed boxes', icon: Layers },
  { id: 'fashion', label: 'Fashion', hint: 'Archive pieces and bags', icon: Shirt },
  { id: 'tech', label: 'Tech', hint: 'Sealed gadgets and audio', icon: Smartphone },
];

export const categoryLabel = (c: Category) => categories.find((x) => x.id === c)?.label ?? c;
export const categoryIcon = (c: Category) => categories.find((x) => x.id === c)?.icon ?? Gem;

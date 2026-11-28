import { useSyncExternalStore } from 'react';

import * as mock from './mock';
import type { AdminService, DrawService, UserService, WalletService } from './types';

export const services: {
  draws: DrawService;
  wallet: WalletService;
  user: UserService;
  admin: AdminService;
} = mock;

export function useDraws() {
  return useSyncExternalStore(
    services.draws.subscribe,
    services.draws.getSnapshot,
    services.draws.getSnapshot,
  );
}

export function useWallet() {
  return useSyncExternalStore(
    services.wallet.subscribe,
    services.wallet.getSnapshot,
    services.wallet.getSnapshot,
  );
}

export function useUser() {
  return useSyncExternalStore(
    services.user.subscribe,
    services.user.getSnapshot,
    services.user.getSnapshot,
  );
}

export function usePlatform() {
  return useSyncExternalStore(
    services.admin.subscribe,
    services.admin.getSnapshot,
    services.admin.getSnapshot,
  );
}

export * from './types';

export function useReady() {
  return useSyncExternalStore(
    services.user.subscribe,
    services.user.isReady,
    services.user.isReady,
  );
}

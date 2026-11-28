import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { haptics } from '@/lib/haptics';
import { services } from '@/services';
import { ME } from '@/sim/types';
import { useApp } from '@/store';

import { toast } from './Toast';

export function SimulatorDriver() {
  const last = useRef(0);
  useEffect(() => {
    last.current = Date.now();
    let active = AppState.currentState !== 'background';
    const sub = AppState.addEventListener('change', (s) => {
      active = s === 'active';
      last.current = Date.now();
    });
    const id = setInterval(() => {
      const now = Date.now();
      const dt = now - last.current;
      last.current = now;
      if (active && useApp.getState().hydrated) useApp.getState().step(dt);
    }, 250);
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, []);

  useEffect(
    () =>
      services.draws.onEvents((events) => {
        const snap = services.draws.getSnapshot();
        for (const e of events) {
          const draw = snap.draws[e.drawId];
          if (!draw) continue;
          const focused = useApp.getState().world.focusedId === (draw.showId ?? draw.id);
          const mineAsBuyer = draw.holders.some((h) => h.buyer === ME);
          if (e.type === 'live' && draw.showId) {
            const follows = useApp.getState().user.follows;
            if (follows.includes(`creator:${draw.creatorId}`)) {
              const show = snap.shows[draw.showId];
              const creator = snap.creators[draw.creatorId];
              haptics.light();
              toast(`${creator?.name.split(' ')[0] ?? 'Someone you follow'} is live now`, {
                body: show?.title ?? draw.item.title,
              });
            }
            continue;
          }
          if (e.type === 'winner' && e.winner === ME && !focused) {
            haptics.success();
            toast('You won!', { body: `Ticket #${e.ticket} · ${draw.item.title}` });
          } else if (e.type === 'winner' && draw.creatorId === ME && !focused) {
            toast('Your draw is done', {
              body: `${draw.ticketsSold} tickets sold · ${draw.item.title}`,
            });
          } else if (e.type === 'refunded' && (mineAsBuyer || draw.creatorId === ME)) {
            toast('Draw refunded', {
              body: `Everyone got their coins back · ${draw.item.title}`,
              tone: 'info',
            });
          } else if (e.type === 'delivery' && e.stage === 'paid' && draw.creatorId === ME) {
            toast('You got paid', { body: `Delivery confirmed · ${draw.item.title}` });
          }
        }
      }),
    [],
  );
  return null;
}

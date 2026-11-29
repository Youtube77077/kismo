import type { ChatEntry, Friend, Thread } from '@/store/user';

const replies = {
  firstContact: [
    'Hey! Thanks for reaching out 🙌 What can I help with?',
    'Hi! Happy to chat. Ask me anything about the items.',
    'Hey, thanks for the message! I’m live most evenings, come say hi.',
  ],
  ongoing: [
    'Sounds good!',
    'Yes, it ships within 3 days, fully insured.',
    'Good question. I’ll show it up close in my next live.',
    'Haha, love that. Good luck in the next draw!',
    'Totally, everything is checked before it ships.',
  ],
};

let counter = 0;
export function newEntryId() {
  counter += 1;
  return `e${Date.now().toString(36)}${counter}`;
}

export function pickReply(thread: Thread): string {
  const theirs = thread.messages.filter((m) => m.from === 'them').length;
  const pool = theirs === 0 ? replies.firstContact : replies.ongoing;
  return pool[(thread.messages.length + thread.personId.length) % pool.length]!;
}

export function threadFor(threads: Thread[], personId: string): Thread | undefined {
  return threads.find((t) => t.personId === personId);
}

export function withMessage(thread: Thread, entry: ChatEntry, unread = 0): Thread {
  return {
    ...thread,
    messages: [...thread.messages, entry].slice(-200),
    unread: thread.unread + unread,
    updatedAt: entry.ts,
  };
}

export function isFriend(friends: Friend[], personId: string) {
  return friends.some((f) => f.id === personId && f.status === 'friends');
}

export function unreadCount(threads: Thread[]) {
  return threads.filter((t) => t.status !== 'request-in').reduce((n, t) => n + t.unread, 0);
}

export function requestCount(threads: Thread[]) {
  return threads.filter((t) => t.status === 'request-in').length;
}

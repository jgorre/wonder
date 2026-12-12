import { selftest } from './engine/selftest';
import { motionTest } from './spike/v1/motion';
import type { Topic } from './engine/types';

/**
 * The topic registry. Any folder under /topics with an index.ts that exports `topic`
 * is picked up automatically: adding a topic never touches engine code.
 */
const modules = import.meta.glob<{ topic: Topic }>('../topics/*/index.ts', { eager: true });

export const topics: Topic[] = [
  ...Object.values(modules).map((m) => m.topic),
  // The engine's self-test (canvas scenes) runs with the checks, which use the dev server.
  // It is hidden from the home page and is not in the production build.
  ...(import.meta.env.DEV ? [selftest] : []),
  // The v1 motion test: two pilot shots in the new art direction, as real shots. Hidden, dev only.
  ...(import.meta.env.DEV ? [motionTest] : []),
];

export const findTopic = (slug: string) => topics.find((t) => t.content.slug === slug);

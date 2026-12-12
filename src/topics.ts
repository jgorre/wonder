import type { Topic } from './engine/types';

/**
 * The topic registry. Any folder under /topics with an index.ts that exports `topic`
 * is picked up automatically: adding a topic never touches engine code.
 */
const modules = import.meta.glob<{ topic: Topic }>('../topics/*/index.ts', { eager: true });

export const topics: Topic[] = Object.values(modules).map((m) => m.topic);

export const findTopic = (slug: string) => topics.find((t) => t.content.slug === slug);

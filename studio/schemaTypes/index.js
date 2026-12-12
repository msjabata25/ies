import { article, codeBlock } from './article';
import { event } from './event';
import { homeStats } from './homeStats';

export const schemaTypes = [event, article, codeBlock, homeStats];

/** Document types that exist exactly once. */
export const SINGLETONS = new Set(['homeStats']);

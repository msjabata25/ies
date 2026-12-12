import { event } from './event';
import { homeStats } from './homeStats';

export const schemaTypes = [event, homeStats];

/** Document types that exist exactly once. */
export const SINGLETONS = new Set(['homeStats']);

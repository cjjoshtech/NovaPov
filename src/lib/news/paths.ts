/**
 * Public address of a story. Articles are switched off for now, so every kind lives under /news
 * (old /articles/ links forward there). `kind` is kept so callers don't change when Articles return.
 */
export const storyPath = (_kind: string, slug: string) => `/news/${slug}`;

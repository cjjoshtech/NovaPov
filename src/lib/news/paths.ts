/** Public address of a story, by content format. */
export const storyPath = (kind: string, slug: string) => `/${kind === "article" ? "articles" : "news"}/${slug}`;

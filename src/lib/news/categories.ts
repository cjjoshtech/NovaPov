import type { Category } from "@/lib/news/types";

/** The four main sections (Technology, Science, Culture, Gaming). */
export const mainCategories = (all: Category[]) => all.filter((c) => !c.parent_id);

export const childrenOf = (all: Category[], id: string) => all.filter((c) => c.parent_id === id);

/** A main category's stories include everything under its sub-categories. */
export const categoryIdsFor = (all: Category[], category: Category) => [category.id, ...childrenOf(all, category.id).map((c) => c.id)];

/** The main section a category belongs to (itself if it is a main one). */
export const mainOf = (all: Category[], category: Category) => (category.parent_id ? all.find((c) => c.id === category.parent_id) ?? category : category);

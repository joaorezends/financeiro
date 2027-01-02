import type { Category } from "@/lib/categories";

export const categoryLabel = (name: string, parentName?: string | null) =>
  parentName ? `${parentName} / ${name}` : name;

/** Cada categoria principal seguida das suas: "Lazer", "Lazer / Restaurante". */
export function toCategoryOptions(categories: Category[]) {
  return categories
    .filter((category) => !category.parentId)
    .flatMap((parent) => [
      { value: parent.id, label: parent.name },
      ...categories
        .filter((child) => child.parentId === parent.id)
        .map((child) => ({ value: child.id, label: categoryLabel(child.name, parent.name) })),
    ]);
}

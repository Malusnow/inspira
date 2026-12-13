import type { ResponsiveColumnCount } from "./columns"

export interface MasonryColumn<T> {
  height: number
  items: T[]
}

// 像素间距必须与下方 gap-5 一致，用于布局和高度估算。
export const MASONRY_GAP_PX = 20
export const MASONRY_GAP_CLASS = "gap-5"

export function distributeIntoMasonryColumns<T>(
  items: T[],
  columnCount: ResponsiveColumnCount,
  estimateHeight: (item: T) => number,
  gap = MASONRY_GAP_PX
): MasonryColumn<T>[] {
  const columns = Array.from({ length: columnCount }, () => ({
    height: 0,
    items: [] as T[]
  }))

  for (const item of items) {
    const shortestColumn = columns.reduce((shortest, column) =>
      column.height < shortest.height ? column : shortest
    )

    shortestColumn.items.push(item)
    shortestColumn.height += estimateHeight(item) + gap
  }

  return columns
}

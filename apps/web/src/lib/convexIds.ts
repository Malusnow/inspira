import type { Id } from "../../../../convex/_generated/dataModel"

/** 只做 TypeScript 类型转换，不验证 ID 是否存在或是否属于当前用户。 */
export function toInspirationId(id: string) {
  return id as Id<"inspirations">
}

export function toWorkspaceId(id: string) {
  return id as Id<"workspaces">
}

export function toMediaAssetId(id: string) {
  return id as Id<"mediaAssets">
}

export function toStorageId(id: string) {
  return id as Id<"_storage">
}

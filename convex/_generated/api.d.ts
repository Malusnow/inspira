/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as captures from "../captures.js";
import type * as insights from "../insights.js";
import type * as inspirations from "../inspirations.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_captures from "../lib/captures.js";
import type * as lib_inspirations from "../lib/inspirations.js";
import type * as lib_insights from "../lib/insights.js";
import type * as lib_media from "../lib/media.js";
import type * as lib_workspaces from "../lib/workspaces.js";
import type * as media from "../media.js";
import type * as workspaces from "../workspaces.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  captures: typeof captures;
  insights: typeof insights;
  inspirations: typeof inspirations;
  "lib/auth": typeof lib_auth;
  "lib/captures": typeof lib_captures;
  "lib/inspirations": typeof lib_inspirations;
  "lib/insights": typeof lib_insights;
  "lib/media": typeof lib_media;
  "lib/workspaces": typeof lib_workspaces;
  media: typeof media;
  workspaces: typeof workspaces;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};

// Cloudflare Workers build settings for @opennextjs/cloudflare.
// - Page cache (ISR) lives in Workers KV
// - "revalidatePath" tags live in D1, so admin publishes refresh pages at once
// - Background revalidation runs in-process (memory queue)
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";

export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache,
  tagCache: d1NextTagCache,
  queue: memoryQueue,
});

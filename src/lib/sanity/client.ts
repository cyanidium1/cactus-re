import { createClient } from "@sanity/client";

export const SANITY_PROJECT_ID = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "e3a1f8cg";
export const SANITY_DATASET = "production";

/**
 * Read-only client. Reads go through Sanity's API CDN: fresh within seconds of a
 * publish, so pages render on request and no ISR timer or webhook is needed.
 */
export const sanity = createClient({
  projectId: SANITY_PROJECT_ID,
  dataset: SANITY_DATASET,
  apiVersion: "2024-01-08",
  useCdn: true,
  perspective: "published",
});

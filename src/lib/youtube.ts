export function youtubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = /(?:youtu\.be\/|v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})/.exec(url);
  return m ? m[1] : null;
}

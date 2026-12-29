/** Our CDN can cut any photo to size; other hosts are used as they are. */
export function photoUrl(src: string, w: number, h: number): string {
  if (!src.includes("gumlet.io")) return src;
  return `${src.split("?")[0]}?w=${w}&h=${h}&q=70&format=auto&fit=crop`;
}

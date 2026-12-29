/** Our CDN can cut any photo to size; other hosts are used as they are. */
export function photoUrl(src: string, w: number, h: number): string {
  if (!src.includes("gumlet.io")) return src;
  return `${src.split("?")[0]}?w=${w}&h=${h}&q=70&format=auto&fit=crop`;
}

/**
 * The whole photo, never cropped. The API's own links ask the CDN for a fixed
 * 16:9 cut, which slices posters made in any other shape. Give a width or a
 * height; the other side follows the photo.
 */
export function wholePhotoUrl(src: string, size: { w: number } | { h: number }): string {
  if (!src.includes("gumlet.io")) return src;
  const side = "w" in size ? `w=${size.w}` : `h=${size.h}`;
  return `${src.split("?")[0]}?${side}&q=75&format=auto`;
}

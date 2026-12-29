/**
 * The backend decides the address of every photo it sends (its IMAGE_BASE_URL). This setting
 * is only for the few photos written into the website itself, such as the city pictures.
 */
export const IMAGE_BASE_URL = (process.env.NEXT_PUBLIC_IMAGE_BASE_URL || "https://image-synctrip.gumlet.io").replace(/\/+$/, "");
export const IMAGE_HOST = IMAGE_BASE_URL.replace(/^https?:\/\//, "");

const OUR_HOSTS = new Set([IMAGE_HOST, "synctrip.gumlet.io", "image-synctrip.gumlet.io"]);

/** True for a photo our image service can resize. */
export const isOurImageHost = (host: string) => OUR_HOSTS.has(host);

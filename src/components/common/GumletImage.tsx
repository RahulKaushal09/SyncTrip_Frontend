"use client";

import React, { useEffect, useRef, useState } from "react";
import Image, { ImageProps } from "next/image";
import { isOurImageHost } from "@/constants/images";
import ImageNotFound from "../../assets/images/ImageNotFound.png";

function normalizeUrl(url: string) {
    if (!url) return "";

    // Fix missing slash after protocol
    if (url.startsWith("https:/") && !url.startsWith("https://")) {
        return url.replace("https:/", "https://");
    }

    if (url.startsWith("http:/") && !url.startsWith("http://")) {
        return url.replace("http:/", "http://");
    }

    return url;
}
function extractHostname(url: string) {
    if (!url) return "";
    if (typeof url !== "string") return "";
    return url.replace(/^https?:\/\//, "").split("/")[0];
}

const SIZE_PARAMS = ["w", "h", "q", "dpr", "format", "fit", "sharp"];
const STEP = 160;

/**
 * One size per link. API links often arrive with a size already on them; with two,
 * Gumlet ignores both and sends the full-size JPEG. Widths go up in steps so screens
 * of nearly the same width share one cached copy.
 */
function sizedUrl(url: string, width: number, height: number, dpr: number, whole: boolean) {
    if (!isOurImageHost(extractHostname(url))) return url;
    try {
        const u = new URL(url);
        SIZE_PARAMS.forEach((p) => u.searchParams.delete(p));
        const w = Math.min(1600, Math.ceil((width * Math.min(dpr, 2)) / STEP) * STEP);
        const h = Math.max(1, Math.round((w * height) / width));
        // "contain" shows the whole photo, so only its width is set.
        const params = whole
            ? { w, q: 75, format: "auto" }
            : { w, h, q: 75, format: "auto", fit: "crop", sharp: 1 };
        Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, String(v)));
        return u.toString();
    } catch {
        return url;
    }
}

const ORIGIN_HOSTS = [
    "synctrip.in",
    "www.synctrip.in",
    "synctrip-image-storage.s3.amazonaws.com",
];

// 1. ADD CUSTOM PROPS HERE
interface GumletImageProps extends Omit<ImageProps, "src"> {
    src?: string;
    containerStyle?: React.CSSProperties;
    containerClassName?: string;
}

export default function GumletImage({
    src,
    alt = "Image",
    containerStyle,       // 2. DESTRUCTURE THEM HERE
    containerClassName,
    ...rest
}: GumletImageProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const loaded = useRef({ src: "", width: 0, ratio: 0 });
    const whole = rest.style?.objectFit === "contain";
    const [finalUrl, setFinalUrl] = useState<string | null>(null);
    // const [boxWidth, setBoxWidth] = useState(0);
    // const [boxHeight, setBoxHeight] = useState(0);

    useEffect(() => {
        if (!src) {
            return;
        }

        const cleanSrc = normalizeUrl(src);

        // const hostname = extractHostname(cleanSrc);
        // const matchedHost = ORIGIN_HOSTS.find((h) => hostname === h);

        const updatedUrl = cleanSrc;

        // if (matchedHost) {
        //     updatedUrl =
        //         matchedHost !== ORIGIN_HOSTS[2]
        //             ? cleanSrc.replace(`${matchedHost}/AllImages`, GUMLET_HOST)
        //             : cleanSrc.replace(matchedHost, GUMLET_HOST);
        // }

        const updateSize = () => {
            if (!containerRef.current) return;

            const rect = containerRef.current.getBoundingClientRect();
            const width = rect.width || window.innerWidth;
            const height = rect.height || width;
            // setBoxWidth(width);
            // setBoxHeight(height);

            // Small layout changes and shrinking keep the photo that is already loaded.
            const last = loaded.current;
            const ratio = height / width;
            const sameShape = whole || Math.abs(ratio - last.ratio) < last.ratio * 0.15;
            if (last.src === src && width <= last.width * 1.1 && sameShape) return;
            loaded.current = { src, width, ratio };

            setFinalUrl(sizedUrl(updatedUrl, width, height, Math.ceil(window.devicePixelRatio || 1), whole));
        };

        updateSize();

        const observer = new ResizeObserver(updateSize);
        if (containerRef.current) {
            observer.observe(containerRef.current);
        }

        return () => observer.disconnect();
    }, [src, whole]);

    const { width, height, ...otherProps } = rest;
    if (!finalUrl) return (
        <div
            ref={containerRef}
            className={containerClassName}
            style={{ width: "100%", position: "relative", ...containerStyle }}
        >

        </div>
    );

    return (
        // 3. APPLY THEM TO THE PARENT DIV
        <div
            ref={containerRef}
            className={containerClassName}
            style={{ width: "100%", position: "relative", ...containerStyle }}
        >
            {!finalUrl ? (
                <Image
                    src={ImageNotFound}
                    alt="Placeholder"
                    style={{ objectFit: "cover" }}
                    fill // Note: Added fill here too so the placeholder matches behavior!
                />
            ) : (
                <Image
                    src={finalUrl}
                    alt={alt}
                    // width={boxWidth}
                    // height={boxHeight}
                    {...(width ? {} : { fill: true })}
                    sizes="100vw"
                    unoptimized
                    style={{ objectFit: "cover" }} // Good default when using fill: true
                    {...rest}
                />
            )}
        </div>
    );
}
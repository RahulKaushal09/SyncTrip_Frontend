"use client";

/** Share one show: copy link, WhatsApp, and a QR anyone can scan to open this exact show. */
import { useEffect, useState } from "react";
import QRCode from "qrcode";

export default function ShareShow({ url, text }: { url: string; text: string }) {
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  useEffect(() => {
    QRCode.toDataURL(url, { margin: 1, width: 360, color: { dark: "#16324F", light: "#FFFFFF" } }).then(setQr).catch(() => setQr(""));
  }, [url]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* ignore */ }
  };
  return (
    <div className="share-show">
      <button type="button" className="sbtn sbtn-light" onClick={copy}>{copied ? "Link copied" : "Copy link"}</button>
      <a className="sbtn sbtn-light" href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`} target="_blank" rel="noreferrer">WhatsApp</a>
      <button type="button" className="sbtn sbtn-light" onClick={() => setShowQr((v) => !v)}>{showQr ? "Hide QR" : "QR code"}</button>
      {showQr && qr && (
        <div className="share-qr">
          <img src={qr} alt="QR code for this show" width={180} height={180} />
          <small>Scan to open this show</small>
        </div>
      )}
    </div>
  );
}

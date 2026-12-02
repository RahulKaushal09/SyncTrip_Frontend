"use client";

/** Share one show: copy link, WhatsApp, and a QR anyone can scan to open this exact show. */
import React, { useEffect, useState } from "react";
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
  const I = {
    link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
    chat: <path d="M4 20l1.3-3.9A8 8 0 1 1 8 19.1L4 20z" />,
    qr: <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2M14 18h2v2M18 18h2v2" />,
  };
  const Icon = ({ d }: { d: React.ReactNode }) => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
  );
  return (
    <div className="share-show">
      <span className="share-label">Invite a friend</span>
      <div className="share-bar">
        <button type="button" onClick={copy}><Icon d={I.link} />{copied ? "Copied" : "Copy link"}</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`} target="_blank" rel="noreferrer"><Icon d={I.chat} />WhatsApp</a>
        <button type="button" className={showQr ? "on" : ""} onClick={() => setShowQr((v) => !v)}><Icon d={I.qr} />QR code</button>
      </div>
      {showQr && qr && (
        <div className="share-qr">
          <img src={qr} alt="QR code for this show" width={168} height={168} />
          <small>Scan to open this show</small>
        </div>
      )}
    </div>
  );
}

import React, { useState, useEffect } from "react";
import { QrCode } from "lucide-react";

export function normalizeQrSrc(raw) {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("data:") || trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  return `data:image/png;base64,${trimmed}`;
}

export default function VisitorQrImage({
  src,
  accessCode = "",
  size = 180,
  rounded = 8,
  className = "",
}) {
  const [hasError, setHasError] = useState(false);
  const normalizedSrc = normalizeQrSrc(src);

  useEffect(() => {
    setHasError(false);
  }, [normalizedSrc]);

  if (!normalizedSrc || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-50 text-slate-400 rounded-lg ${className}`}
        style={{ width: size, height: size }}
        aria-label={accessCode ? `Mã QR ${accessCode}` : "Mã QR"}
      >
        <QrCode size={Math.max(18, Math.round(size * 0.42))} className="opacity-60" />
      </div>
    );
  }

  return (
    <img
      src={normalizedSrc}
      alt={accessCode ? `Mã QR ${accessCode}` : "Mã QR"}
      onError={() => setHasError(true)}
      className={className}
      style={{
        width: size,
        height: size,
        objectFit: "contain",
        display: "block",
        borderRadius: rounded,
      }}
    />
  );
}

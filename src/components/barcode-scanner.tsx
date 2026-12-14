"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Button } from "@/components/ui";
import { playScanBeep, vibrateScan } from "@/lib/scan-feedback";

async function pickBackCameraId(): Promise<string | { facingMode: string }> {
  try {
    const cameras = await Html5Qrcode.getCameras();
    if (!cameras.length) return { facingMode: "environment" };

    const back = cameras.find((c) =>
      /back|rear|environment|world/i.test(c.label || ""),
    );
    return (back ?? cameras[cameras.length - 1]).id;
  } catch {
    return { facingMode: "environment" };
  }
}

const scanConfig = {
  fps: 10,
  qrbox: { width: 280, height: 150 },
  aspectRatio: 1.777,
  // Prevent selfie-style mirror so left/right matches the real product
  disableFlip: true,
};

export function BarcodeScannerModal({
  open,
  onClose,
  onScan,
}: {
  open: boolean;
  onClose: () => void;
  onScan: (code: string) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [captured, setCaptured] = useState<string | null>(null);
  const [mirror, setMirror] = useState(true);
  const [rotate180, setRotate180] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const handledRef = useRef(false);
  const onScanRef = useRef(onScan);
  const onCloseRef = useRef(onClose);
  const regionId = "einventory-qr-reader";

  onScanRef.current = onScan;
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) {
      setCaptured(null);
      return;
    }
    handledRef.current = false;
    setError(null);
    setCaptured(null);
    setStarting(true);
    setMirror(true);
    setRotate180(false);

    let cancelled = false;
    let closeTimer: ReturnType<typeof setTimeout> | undefined;
    const scanner = new Html5Qrcode(regionId);
    scannerRef.current = scanner;

    async function stop() {
      const s = scannerRef.current;
      scannerRef.current = null;
      if (!s) return;
      try {
        if (s.isScanning) await s.stop();
        s.clear();
      } catch {
        /* already stopped */
      }
    }

    function onDecoded(decoded: string) {
      if (handledRef.current || cancelled) return;
      handledRef.current = true;
      const code = decoded.trim();
      playScanBeep();
      vibrateScan();
      setCaptured(code);
      onScanRef.current(code);
      void stop();
      closeTimer = setTimeout(() => {
        if (!cancelled) onCloseRef.current();
      }, 650);
    }

    (async () => {
      try {
        const camera = await pickBackCameraId();
        await scanner.start(camera, scanConfig, onDecoded, () => undefined);
        if (!cancelled) setStarting(false);
      } catch (e) {
        if (cancelled) return;
        try {
          await scanner.start(
            { facingMode: "environment" },
            scanConfig,
            onDecoded,
            () => undefined,
          );
          if (!cancelled) setStarting(false);
        } catch (e2) {
          if (cancelled) return;
          setStarting(false);
          setError(
            e2 instanceof Error
              ? e2.message
              : e instanceof Error
                ? e.message
                : "Camera permission denied or unavailable.",
          );
        }
      }
    })();

    return () => {
      cancelled = true;
      if (closeTimer) clearTimeout(closeTimer);
      void stop();
    };
  }, [open]);

  const videoTransform = [
    mirror ? "scaleX(-1)" : "scaleX(1)",
    rotate180 ? "rotate(180deg)" : "rotate(0deg)",
  ].join(" ");

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-3 sm:items-center">
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl bg-[var(--surface)]">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <div>
            <p className="font-semibold">Scan barcode</p>
            <p className="text-xs text-[var(--muted)]">
              {captured
                ? "Got it — you can put the product down"
                : "Back camera · Flip if view looks reversed"}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={!!captured}
          >
            Close
          </Button>
        </div>

        <div className="relative space-y-3 p-4">
          <div className="relative overflow-hidden rounded-xl bg-black">
            <div
              id={regionId}
              className="barcode-video-host"
              style={
                {
                  opacity: captured ? 0.35 : 1,
                  "--barcode-video-transform": videoTransform,
                } as CSSProperties
              }
            />
            {captured ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[var(--accent-deep)]/90 px-4 text-center text-white">
                <p className="text-3xl font-bold">Scanned</p>
                <p className="mt-2 break-all font-mono text-sm opacity-95">
                  {captured}
                </p>
                <p className="mt-3 text-xs opacity-90">
                  Loading details… put product away
                </p>
              </div>
            ) : null}
          </div>

          {!captured ? (
            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                className="flex-1"
                onClick={() => setMirror((m) => !m)}
              >
                {mirror ? "Flip: on" : "Flip: off"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="flex-1"
                onClick={() => setRotate180((r) => !r)}
              >
                {rotate180 ? "Rotate: 180°" : "Rotate: 0°"}
              </Button>
            </div>
          ) : null}

          {starting && !captured ? (
            <p className="text-center text-sm text-[var(--muted)]">
              Opening back camera…
            </p>
          ) : null}
          {error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          ) : !captured ? (
            <p className="text-center text-xs text-[var(--muted)]">
              If left/right looks wrong, tap <strong>Flip</strong>. If upside
              down, tap <strong>Rotate</strong>.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

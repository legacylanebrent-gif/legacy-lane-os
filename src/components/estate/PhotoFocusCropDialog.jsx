import React, { useEffect, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, Crop } from 'lucide-react';
import { cropToUrl } from '@/lib/cropPhoto';

/** A selection must cover at least this share of the photo's width and height. */
const MIN_SHARE = 0.04;
const BUTTON = 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs font-medium text-slate-700 disabled:opacity-50';

/**
 * Isolate one item in a photo. The box starts from `initialBox` or from the AI's
 * suggestion (`suggest`), and the operator can drag a new one before confirming.
 * Boxes are fractions of the whole photo.
 */
export default function PhotoFocusCropDialog({
  open, photo, busy, onClose, onConfirm, suggest, initialBox,
  confirmLabel = 'Analyze this area', allowWholePhoto = true,
}) {
  const [box, setBox] = useState(null);
  const [suggesting, setSuggesting] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const stageRef = useRef(null);
  const dragRef = useRef(null);
  const drawnRef = useRef(false);

  useEffect(() => {
    if (!open) return undefined;
    let current = true;
    drawnRef.current = false;
    dragRef.current = null;
    setBox(initialBox || null);
    setError('');
    setWorking(false);
    setSuggesting(!initialBox && !!suggest);
    if (!initialBox && suggest) {
      suggest()
        // The operator's own drawing always wins over a late suggestion.
        .then(found => { if (current && found && !drawnRef.current) setBox(found); })
        .catch(() => { if (current) setError('The AI could not suggest a crop. Drag a box yourself.'); })
        .finally(() => { if (current) setSuggesting(false); });
    }
    return () => { current = false; };
  }, [open]);

  const point = event => {
    const bounds = stageRef.current.getBoundingClientRect();
    return {
      x: Math.min(Math.max((event.clientX - bounds.left) / bounds.width, 0), 1),
      y: Math.min(Math.max((event.clientY - bounds.top) / bounds.height, 0), 1),
    };
  };

  const start = event => {
    if (working) return;
    event.preventDefault();
    drawnRef.current = true;
    dragRef.current = point(event);
    setBox({ ...dragRef.current, w: 0, h: 0 });
    stageRef.current.setPointerCapture?.(event.pointerId);
  };

  const move = event => {
    const from = dragRef.current;
    if (!from) return;
    event.preventDefault();
    const at = point(event);
    setBox({ x: Math.min(from.x, at.x), y: Math.min(from.y, at.y), w: Math.abs(at.x - from.x), h: Math.abs(at.y - from.y) });
  };

  const end = () => { dragRef.current = null; };
  const selected = !!box && box.w >= MIN_SHARE && box.h >= MIN_SHARE;

  const confirm = async () => {
    setWorking(true);
    setError('');
    try {
      const url = await cropToUrl(photo.url, box);
      const round = n => Number(n.toFixed(3));
      await onConfirm?.({ url, x: round(box.x), y: round(box.y), w: round(box.w), h: round(box.h) });
    } catch (e) {
      setError(e?.message || 'The cropped area could not be prepared.');
    } finally {
      setWorking(false);
    }
  };

  const percent = n => `${n * 100}%`;

  return (
    <Dialog open={open} onOpenChange={value => { if (!value && !working) onClose?.(); }}>
      <DialogContent className="max-w-lg p-4">
        <DialogHeader>
          <DialogTitle className="text-base flex items-center gap-1.5">
            <Crop className="w-4 h-4 text-cyan-700" /> Crop to one item
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-600">
            Only the boxed area is used. Check the box, or drag a new one around the item.
          </DialogDescription>
        </DialogHeader>

        <div className="flex justify-center rounded-lg border border-slate-200 bg-slate-100">
          {/* The stage hugs the image so box fractions match the picture exactly. */}
          <div
            ref={stageRef}
            className="relative w-fit max-w-full select-none cursor-crosshair"
            style={{ touchAction: 'none' }}
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
          >
            <img src={photo?.url} alt="" draggable={false} className="block w-auto h-auto max-w-full max-h-[55vh]" />
            {box && box.w > 0 && box.h > 0 && (
              <div
                className="absolute border-2 border-cyan-500 bg-cyan-400/20 pointer-events-none"
                style={{ left: percent(box.x), top: percent(box.y), width: percent(box.w), height: percent(box.h) }}
              />
            )}
          </div>
        </div>

        {suggesting && (
          <p className="flex items-center gap-1.5 text-xs text-slate-600">
            <Loader2 className="w-3 h-3 animate-spin" /> AI is suggesting a crop…
          </p>
        )}
        {error && <p className="text-xs text-red-700">{error}</p>}

        <div className="flex flex-wrap gap-2 pt-1">
          {allowWholePhoto && (
            <button type="button" disabled={busy || working} onClick={() => onConfirm?.(null)} className={BUTTON}>
              Whole photo
            </button>
          )}
          <button
            type="button"
            disabled={!selected || busy || working}
            onClick={confirm}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-cyan-600 text-xs font-semibold text-white disabled:opacity-40"
          >
            {working ? <Loader2 className="w-3 h-3 animate-spin" /> : <Crop className="w-3 h-3" />}
            {working ? 'Preparing the crop…' : confirmLabel}
          </button>
          <button type="button" disabled={working} onClick={() => onClose?.()} className={BUTTON}>Cancel</button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
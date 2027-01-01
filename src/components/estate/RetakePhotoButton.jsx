import React, { useRef, useState } from 'react';
import { Camera, Loader2 } from 'lucide-react';

/** Opens the camera and swaps this photo's picture, keeping everything saved on it. */
export default function RetakePhotoButton({ onRetake, disabled, className }) {
  const input = useRef(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const pick = async event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setSaving(true);
    setError('');
    try {
      await onRetake(file);
    } catch (e) {
      setError(e.response?.data?.error || e.message || 'Could not replace the photo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <button type="button" disabled={disabled || saving} onClick={() => input.current.click()} className={className}>
        {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
        {saving ? 'Replacing photo…' : 'Retake Photo'}
      </button>
      <input ref={input} type="file" accept="image/*" capture="environment" className="hidden" onChange={pick} />
      {error && <p className="w-full text-xs text-red-600" role="alert">{error}</p>}
    </>
  );
}
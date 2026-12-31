import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export default function Step2PromptDialog({ open, singleCount, groupPhotos, onRun, onClose }) {
  const [picked, setPicked] = useState([]);
  useEffect(() => { if (open) setPicked([]); }, [open]);

  const total = singleCount + picked.length;
  const toggle = id => setPicked(list => (list.includes(id) ? list.filter(x => x !== id) : [...list, id]));

  return (
    <Dialog open={open} onOpenChange={value => { if (!value) onClose(); }}>
      <DialogContent className="max-w-sm max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base">Step 2: web search</DialogTitle>
          <DialogDescription className="text-xs">
            {singleCount} single-item photo{singleCount === 1 ? '' : 's'} will be searched. Each photo uses one search credit.
          </DialogDescription>
        </DialogHeader>

        {groupPhotos.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">
              Add multiple-item photos (optional). Each one you tick is searched as a single item.
            </p>
            <div className="grid grid-cols-3 gap-2 max-h-64 overflow-y-auto">
              {groupPhotos.map(photo => {
                const id = photo.pipeline.id;
                return (
                  <label key={id} className={`relative aspect-square rounded-lg overflow-hidden border-2 cursor-pointer ${picked.includes(id) ? 'border-cyan-600' : 'border-slate-200'}`}>
                    <img src={photo.url} alt={photo.name || 'Multiple items'} loading="lazy" className="w-full h-full object-cover" />
                    <input type="checkbox" checked={picked.includes(id)} onChange={() => toggle(id)} className="absolute top-1 left-1 h-4 w-4 accent-cyan-600" />
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <Button disabled={!total} onClick={() => onRun(picked)} className="w-full bg-cyan-600 hover:bg-cyan-700 text-white">
          Run Step 2 on {total} photo{total === 1 ? '' : 's'}
        </Button>
        <Button variant="outline" onClick={onClose} className="w-full">Not now</Button>
      </DialogContent>
    </Dialog>
  );
}
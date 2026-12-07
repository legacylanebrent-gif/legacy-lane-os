import React from 'react';
import { ExternalLink } from 'lucide-react';

export default function HeyGenAuthorizationNotice({ authorizationUrl }) {
  if (!authorizationUrl) return null;
  return (
    <div role="status" className="rounded-md border border-border bg-muted px-3 py-3 text-sm text-foreground space-y-2">
      <p>Complete HeyGen sign-in in the separate tab, then return here. If no tab opened, use this link.</p>
      <a href={authorizationUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium underline">
        Open HeyGen sign-in <ExternalLink className="w-3 h-3" />
      </a>
    </div>
  );
}
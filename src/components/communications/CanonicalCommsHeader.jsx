import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import CommunicationsProvider from '@/components/communications/CommunicationsProvider';
import MessageIcon from '@/components/communications/MessageIcon';
import NotificationBell from '@/components/communications/NotificationBell';
import MobileCommunicationsSurface from '@/components/communications/MobileCommunicationsSurface';

// Canonical communications chrome: the message icon, the notification bell with
// its desktop popover, and the shared inbox. Every call goes through the local
// proxy, which is the only path to the gateway and never accepts an identity
// from the browser.
export default function CanonicalCommsHeader({ user }) {
  const [open, setOpen] = useState(false);

  const invoke = (operation, payload) => base44.functions.invoke('houszuComms', { operation, ...payload });
  const onAuthorize = () => { window.location.href = '/CommunicationsConnect'; };
  const onLogout = async () => {
    await base44.functions.invoke('houszuCommsAuth', { action: 'end_session' }).catch(() => null);
  };

  return (
    <CommunicationsProvider user={user} invoke={invoke} onAuthorize={onAuthorize} onLogout={onLogout}>
      <div className="hz-comm-surface flex items-center gap-0.5 rounded-md border border-border px-1">
        <MessageIcon onOpen={() => setOpen(true)} />
        <NotificationBell />
      </div>
      <MobileCommunicationsSurface open={open} onOpenChange={setOpen} />
    </CommunicationsProvider>
  );
}
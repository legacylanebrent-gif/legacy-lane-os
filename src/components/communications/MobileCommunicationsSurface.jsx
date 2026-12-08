import React from 'react';
import {Dialog,DialogContent,DialogHeader,DialogTitle} from '@/components/ui/dialog';
import CommunicationsSurface from '@/components/communications/CommunicationsSurface';
export default function MobileCommunicationsSurface({open,onOpenChange}){return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="hz-comm-surface h-[90dvh] max-w-full p-0 sm:max-w-3xl"><DialogHeader className="px-4 pt-4"><DialogTitle>Communications</DialogTitle></DialogHeader><CommunicationsSurface/></DialogContent></Dialog>;}
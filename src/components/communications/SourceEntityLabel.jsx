import React from 'react';
import {appLabel} from '@/components/communications/communicationsClient';
export default function SourceEntityLabel({appKey}){return <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{appLabel(appKey)}</span>;}
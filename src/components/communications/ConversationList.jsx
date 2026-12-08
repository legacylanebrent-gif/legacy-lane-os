import React from 'react';
import moment from 'moment';
import SourceEntityLabel from '@/components/communications/SourceEntityLabel';
import UnreadBadge from '@/components/communications/UnreadBadge';
export default function ConversationList({conversations=[],activeId,onSelect,loading,error}){
 if(error)return <p role="alert" className="p-4 text-destructive">{error}</p>;
 if(loading&&!conversations.length)return <p role="status" className="p-4">Loading conversations…</p>;
 if(!conversations.length)return <div className="p-8 text-center text-muted-foreground"><h3>No conversations yet</h3><p className="text-xs">Your authorized conversations appear here.</p></div>;
 return <ul aria-label="Conversations" className="divide-y divide-border">{conversations.map(c=><li key={c.id}><button type="button" aria-current={c.id===activeId?'true':undefined} onClick={()=>onSelect(c.id)} className={'flex w-full gap-3 px-4 py-3 text-left hover:bg-muted '+(c.id===activeId?'bg-accent':'')}><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><p className="truncate text-sm font-semibold">{c.title||'Conversation'}</p><SourceEntityLabel appKey={c.app_key}/></div><p className="truncate text-xs text-muted-foreground">{c.last_message_preview||'No messages yet'}</p><p className="text-[11px] text-muted-foreground">{c.last_message_at?moment(c.last_message_at).fromNow():'New'}{c.context_label?' · '+c.context_label:''}</p></div><UnreadBadge count={c.unread_count}/></button></li>)}</ul>;}
import React from 'react';
import moment from 'moment';
import {useAuth} from '@/components/communications/useAuth';
import useConversationThread from '@/components/communications/useConversationThread';
import SourceEntityLabel from '@/components/communications/SourceEntityLabel';
import MessageComposer from '@/components/communications/MessageComposer';
import MessageAttachments from '@/components/communications/MessageAttachments';
export default function ConversationView({conversationId}){
 const {canonicalUserId}=useAuth(),thread=useConversationThread(conversationId);
 if(!conversationId)return <p className="p-8 text-center text-muted-foreground">Choose a conversation to read and reply.</p>;
 if(thread.loading)return <p role="status" className="p-4">Loading conversation…</p>;
 return <div className="flex h-full min-h-0 flex-col"><header className="flex justify-between gap-3 border-b border-border bg-card px-4 py-3"><div className="min-w-0"><h2 className="truncate text-sm font-semibold">{thread.conversation?.title||'Conversation'}</h2><p className="truncate text-[11px] text-muted-foreground">{thread.conversation?.participants?.map(p=>p.name||'Member').join(' · ')}</p></div><SourceEntityLabel appKey={thread.conversation?.app_key}/></header>
 {thread.error&&<p role="alert" className="p-3 text-destructive">{thread.error}</p>}
 <div role="log" aria-live="polite" className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-muted/30 p-4">{thread.hasMore&&<button onClick={thread.loadMore} className="text-xs text-primary">Load older messages</button>}{!thread.messages.length&&<p className="text-center text-muted-foreground">No messages yet.</p>}{thread.messages.map(m=>{const mine=m.sender_id===canonicalUserId;return <div key={m.id} className={'flex '+(mine?'justify-end':'justify-start')}><div className={'max-w-[80%] rounded-2xl px-3 py-2 text-sm '+(mine?'bg-primary text-primary-foreground':'bg-card text-foreground shadow-sm')}>{!mine&&<p className="text-[10px] font-semibold uppercase opacity-70">{m.sender_name||'Member'}</p>}<p className="whitespace-pre-wrap break-words">{m.body}</p><MessageAttachments message={m}/><p className="mt-1 text-[10px] opacity-70">{moment(m.source_timestamp||m.created_date).format('MMM D, h:mm A')}</p></div></div>;})}</div><MessageComposer onSend={thread.send} sending={thread.sending} disabled={!thread.conversation}/></div>;}
import React from 'react';
import {MessageSquare} from 'lucide-react';
import {useCommunications} from '@/components/communications/CommunicationsProvider';
import UnreadBadge from '@/components/communications/UnreadBadge';
export default function MessageIcon({onOpen}){const {user,unread,onAuthorize}=useCommunications();return <button type="button" aria-label={user?'Messages, '+unread.messages+' unread':'Sign in to see messages'} onClick={user?onOpen:onAuthorize} className="relative rounded-lg p-2 text-muted-foreground hover:bg-muted"><MessageSquare className="h-5 w-5"/><span className="absolute -right-1 -top-1"><UnreadBadge count={user?unread.messages:0}/></span></button>;}
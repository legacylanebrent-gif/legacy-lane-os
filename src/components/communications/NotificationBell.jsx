import React from 'react';
import {Bell} from 'lucide-react';
import {useCommunications} from '@/components/communications/CommunicationsProvider';
import DesktopPopover from '@/components/communications/DesktopPopover';
import UnreadBadge from '@/components/communications/UnreadBadge';
import NotificationFeed from '@/components/communications/NotificationFeed';
export default function NotificationBell(){const {user,unread,onAuthorize}=useCommunications();const trigger=<button type="button" onClick={!user?onAuthorize:undefined} aria-label={user?'Notifications, '+unread.notifications+' unread':'Sign in to see notifications'} className="relative rounded-lg p-2 text-muted-foreground hover:bg-muted"><Bell className="h-5 w-5"/><span className="absolute -right-1 -top-1"><UnreadBadge count={user?unread.notifications:0}/></span></button>;return user?<DesktopPopover trigger={trigger} label="Notifications"><NotificationFeed/></DesktopPopover>:trigger;}
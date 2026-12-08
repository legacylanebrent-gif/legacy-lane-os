import {useCallback,useEffect,useRef,useState} from 'react';
import {useCommunications} from '@/components/communications/CommunicationsProvider';
export default function useConversationThread(id){
  const {client,key,revision,refresh}=useCommunications(),[state,setState]=useState({}),[error,setError]=useState(null),[sending,setSending]=useState(false),epoch=useRef(0),pending=useRef(null);
  const load=useCallback(async(cursor)=>{const generation=epoch.current;if(!key||!id)return;
    try {const [thread,page]=await Promise.all([client.getConversation(id),client.listMessages({conversation_id:id,cursor,limit:40})]);
      if(generation!==epoch.current)return;setState(old=>({owner:key,id,conversation:thread.conversation,messages:cursor?[...page.messages,...old.messages]:page.messages,cursor:page.next_cursor,hasMore:page.has_more}));setError(null);
      if(!cursor)await client.markConversationRead(id);
    }catch(e){if(generation===epoch.current)setError(e.message);}
  },[key,id,client]);
  useEffect(()=>{epoch.current+=1;setState({});pending.current=null;setError(null);load();return()=>{epoch.current+=1;};},[load]);
  useEffect(()=>{load();},[revision,load]);
  const send=async(body)=>{if(sending)return {ok:false};setSending(true);const generation=epoch.current;
    pending.current=pending.current?.body===body?pending.current:{body,id:crypto.randomUUID()};
    try{await client.sendMessage({conversation_id:id,body,idempotency_key:pending.current.id});if(generation!==epoch.current)return {ok:false};pending.current=null;await load();await refresh();return {ok:true};}
    catch(e){if(generation===epoch.current)setError(e.message);return {ok:false};}finally{if(generation===epoch.current)setSending(false);}
  };
  const visible=state.owner===key&&state.id===id?state:{};
  return {...visible,messages:visible.messages||[],loading:!!id&&!visible.conversation&&!error,error,sending,send,loadMore:()=>load(visible.cursor)};
}
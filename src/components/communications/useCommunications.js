import {useCallback,useEffect,useRef,useState} from 'react';
import {useCommunications} from '@/components/communications/CommunicationsProvider';
export {useCommunications} from '@/components/communications/CommunicationsProvider';
export function usePage(operation,params,field){
  const {client,key,revision}=useCommunications(),[state,setState]=useState({items:[],owner:null}),[error,setError]=useState(null),[loading,setLoading]=useState(false),generation=useRef(0);
  const serialized=JSON.stringify(params);
  const load=useCallback(async(cursor)=>{
    const version=generation.current;if(!key)return;setLoading(true);
    try {const page=await client.call(operation,{...JSON.parse(serialized),cursor});if(version!==generation.current)return;
      setState(old=>({owner:key,items:cursor ? [...old.items,...(page[field]||[])] : page[field]||[],cursor:page.next_cursor,hasMore:page.has_more}));setError(null);
    }catch(e){if(version===generation.current)setError(e.message);}finally{if(version===generation.current)setLoading(false);}
  },[client,key,serialized,operation,field]);
  useEffect(()=>{generation.current+=1;setState({items:[],owner:null});setError(null);load();return()=>{generation.current+=1;};},[load,revision]);
  return {items:state.owner===key?state.items:[],loading,error,hasMore:state.owner===key&&state.hasMore,loadMore:()=>load(state.cursor),refresh:()=>load()};
}
export function useConversationList(){return usePage('conversations_list',{limit:25},'conversations');}
export function useNotificationFeed(){const page=usePage('notifications_list',{limit:25},'notifications');return {...page,notifications:page.items};}
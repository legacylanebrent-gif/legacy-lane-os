import React, {createContext,useCallback,useContext,useEffect,useMemo,useRef,useState} from 'react';
import {createCommunicationsClient} from '@/components/communications/communicationsClient';
const Context=createContext(null);
const EMPTY={messages:0,notifications:0,total:0};
export default function CommunicationsProvider({user,invoke,onAuthorize,onLogout,subscribe,children}) {
  const client=useMemo(()=>createCommunicationsClient(invoke),[invoke]);
  const key=user?.id || null, epoch=useRef(0);
  const [state,setState]=useState({owner:null,unread:EMPTY,config:null,identity:null});
  const [error,setError]=useState(null),[revision,setRevision]=useState(0),[loading,setLoading]=useState(false);
  const refresh=useCallback(async()=>{
    const generation=epoch.current;
    if(!key) return;
    setLoading(true);
    try {
      const [configuration,data]=await Promise.all([client.config(),client.bootstrap()]);
      if(generation!==epoch.current) return;
      setState({owner:key,config:configuration.config,unread:data.unread,identity:data.identity});setError(null);setRevision(v=>v+1);
    } catch(e) { if(generation===epoch.current)setError(e.message); }
    finally {if(generation===epoch.current)setLoading(false);}
  },[key,client]);
  useEffect(()=>{epoch.current+=1;setState({owner:null,unread:EMPTY,config:null,identity:null});setError(null);refresh();return()=>{epoch.current+=1;};},[key,refresh]);
  const poll=state.owner===key ? state.config?.polling?.unread_seconds : null;
  useEffect(()=>{
    if(!key || !poll)return;
    const sync=()=>{if(document.visibilityState!=='hidden')refresh();};
    const timer=setInterval(sync,Math.max(30,poll)*1000),unsub=subscribe?.(sync);
    window.addEventListener('focus',sync);window.addEventListener('online',sync);document.addEventListener('visibilitychange',sync);
    return()=>{clearInterval(timer);unsub?.();window.removeEventListener('focus',sync);window.removeEventListener('online',sync);document.removeEventListener('visibilitychange',sync);};
  },[key,poll,refresh,subscribe]);
  const logout=async()=>{epoch.current+=1;setState({owner:null,unread:EMPTY,config:null,identity:null});setError(null);await onLogout();};
  const safe=state.owner===key ? state : {unread:EMPTY,config:null,identity:null};
  return <Context.Provider value={{...safe,client,user,key,loading,error,revision,refresh,onAuthorize,logout}}>{children}</Context.Provider>;
}
export function useCommunications(){const value=useContext(Context);if(!value)throw new Error('Mount CommunicationsProvider');return value;}
import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';

export default function useHeyGenAuthorization({ load, describeError, setBusy, setError, setNotice }) {
  const [authorizationUrl, setAuthorizationUrl] = useState(null);

  useEffect(() => {
    if (!authorizationUrl) return;
    let active = true;
    let refreshing = false;
    const refresh = async () => {
      if (document.visibilityState === 'hidden' || refreshing) return;
      refreshing = true;
      try {
        const result = await load();
        if (active && result?.connection?.status === 'connected') {
          setAuthorizationUrl(null);
          setNotice({ tone: 'ok', text: 'HeyGen account connected.' });
        } else if (active && result?.connection?.status && result.connection.status !== 'authorization_pending') {
          setAuthorizationUrl(null);
        }
      } finally {
        refreshing = false;
      }
    };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      active = false;
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [authorizationUrl, load, setNotice]);

  const connect = async () => {
    // Open synchronously from the click, before awaiting the server. HeyGen forbids
    // framing, so never navigate the app preview's iframe to its sign-in page.
    const signInTab = window.open('about:blank', '_blank');
    if (signInTab) signInTab.opener = null;
    setBusy('connect');
    setError(null);
    setNotice(null);
    setAuthorizationUrl(null);
    try {
      const response = await base44.functions.invoke('heygenOAuthStart', {});
      if (!response.data?.authorizeUrl) {
        if (signInTab && !signInTab.closed) signInTab.close();
        setError({ code: 'no_authorize_url', message: 'HeyGen did not return an authorization URL.' });
        return;
      }
      setAuthorizationUrl(response.data.authorizeUrl);
      if (signInTab && !signInTab.closed) signInTab.location.replace(response.data.authorizeUrl);
      await load();
    } catch (err) {
      if (signInTab && !signInTab.closed) signInTab.close();
      setError(describeError(err));
    } finally {
      setBusy(null);
    }
  };

  return { connect, authorizationUrl };
}
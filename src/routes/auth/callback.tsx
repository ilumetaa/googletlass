import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
export const Route=createFileRoute('/auth/callback')({head:()=>({meta:[{title:'Verify account — SMASHDOWN'},{name:'description',content:'Verify your SMASHDOWN account and set a new password.'},{property:'og:title',content:'Verify account — SMASHDOWN'},{property:'og:description',content:'Secure access to your SMASHDOWN profile and scores.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),component:Callback});
function Callback(){
  const [ready,setReady]=useState(false),[password,setPassword]=useState(''),[message,setMessage]=useState('VERIFYING YOUR EMAIL...'),[busy,setBusy]=useState(false),[saved,setSaved]=useState(false);
  useEffect(()=>{
    let active=true;
    async function verify(){
      const params=new URLSearchParams(window.location.search);
      const token=params.get('token_hash'), type=params.get('type');
      if(token && (type==='recovery' || type==='signup' || type==='email')) {const {error}=await supabase.auth.verifyOtp({token_hash:token,type});if(error){if(active)setMessage('THIS EMAIL LINK HAS EXPIRED. REQUEST ANOTHER FROM THE GAME.');return;}}
      const code=params.get('code');if(code) await supabase.auth.exchangeCodeForSession(code);
      const {data}=await supabase.auth.getSession();
      if(!active) return;
      if(!data.session){setMessage('OPEN THE VERIFICATION LINK FROM YOUR EMAIL.');return;}
      const response=await fetch('/api/auth/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({access_token:data.session.access_token,refresh_token:data.session.refresh_token})});
      const result=await response.json();
      if(!active)return;
      setReady(result.ok===true);setMessage(result.ok ? 'EMAIL VERIFIED. CHOOSE YOUR PASSWORD.' : result.error);
      window.history.replaceState(null,'','/auth/callback');
    }
    void verify().catch(()=>{if(active)setMessage('COULD NOT VERIFY YOUR EMAIL. TRY AGAIN.');});
    return()=>{active=false;};
  },[]);
  return <main className="game-error"><h1>SMASHDOWN</h1><p>{message}</p>{ready && !saved && <form className="account-setup" onSubmit={async e=>{e.preventDefault();setBusy(true);try{const {error}=await supabase.auth.updateUser({password});if(error){setMessage('CHOOSE A STRONGER PASSWORD AND TRY AGAIN.');return;}setMessage('YOUR ACCOUNT IS READY.');setSaved(true);}finally{setBusy(false);}}}><label htmlFor="new-password">NEW PASSWORD</label><input id="new-password" type="password" autoComplete="new-password" required minLength={6} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)}/><Button disabled={busy} type="submit">{busy?'Saving...':'Save password'}</Button></form>}<Button asChild variant="outline"><Link to="/">Return to game</Link></Button></main>;
}

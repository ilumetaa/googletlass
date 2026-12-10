import { createClient, type Session, type User } from '@supabase/supabase-js';
import { supabaseAdmin } from '@/integrations/supabase/client.server';
import type { Database } from '@/integrations/supabase/types';
import { json, readJson, str } from './game-http';

function authClient() {
  const url=process.env['SUPABASE_URL'], key=process.env['SUPABASE_PUBLISHABLE_KEY'];
  if(!url || !key) throw new Error('Cloud unavailable');
  return createClient<Database>(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>{
    const headers=new Headers(init?.headers); if(headers.get('Authorization')===`Bearer ${key}` && key.startsWith('sb_')) headers.delete('Authorization'); headers.set('apikey',key); return fetch(input,{...init,headers});
  }}});
}
function cookieValue(req:Request,name:string) {
  const part=(req.headers.get('cookie') || '').split(';').find(p=>p.trim().startsWith(`${name}=`));
  if(!part) return null;
  try {return decodeURIComponent(part.trim().slice(name.length+1));}catch{return null;}
}
function cookie(req:Request,name:string,value:string,maxAge=31536000) {
  const secure=new URL(req.url).protocol==='https:' || req.headers.get('x-forwarded-proto')==='https';
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Max-Age=${maxAge}${secure ? '; Secure; SameSite=None; Partitioned' : '; SameSite=Lax'}`;
}
function sessionCookies(req:Request,session:Session) {return [cookie(req,'sd_access',session.access_token,session.expires_in),cookie(req,'sd_refresh',session.refresh_token)];}
function result(req:Request,body:unknown,cookies:string[]=[],status=200) {const response=json(body,{status});for(const c of cookies) response.headers.append('Set-Cookie',c);return response;}
async function digest(value:string) {return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join('');}
function toPublic(user:Database['public']['Tables']['mp_users']['Row']) {return {id:user.id,username:user.username,guest:user.guest,kills:user.kills,deaths:user.deaths};}
async function identity(req:Request) {
  const client=authClient();
  const bearer=req.headers.get('authorization')?.replace(/^Bearer /i,'');
  const access=bearer || cookieValue(req,'sd_access');
  if(access) {const {data}=await client.auth.getUser(access);if(data.user?.email_confirmed_at) return {user:data.user,cookies:[] as string[]};}
  const refresh=cookieValue(req,'sd_refresh');
  if(refresh) {const {data}=await client.auth.refreshSession({refresh_token:refresh});if(data.user?.email_confirmed_at && data.session) return {user:data.user,cookies:sessionCookies(req,data.session)};}
  return null;
}
async function profile(identity:User) {
  if(!identity.email || !identity.email_confirmed_at) throw new Error('Verify your email first');
  const {data:owned,error}=await supabaseAdmin.from('mp_users').select('*').eq('auth_id',identity.id).maybeSingle();
  if(error) throw error;
  if(owned) return owned;
  // Legacy records can only be linked after Cloud verifies ownership of the exact email.
  const email=identity.email.toLowerCase();
  const {data:legacy,error:legacyError}=await supabaseAdmin.from('mp_users').select('*').eq('email',email).is('auth_id',null).maybeSingle();
  if(legacyError) throw legacyError;
  if(legacy) {const {data,error}=await supabaseAdmin.from('mp_users').update({auth_id:identity.id,guest:false}).eq('id',legacy.id).is('auth_id',null).select('*').single();if(error) throw error;return data;}
  const raw=String(identity.user_metadata['username'] || 'PLAYER');
  const username=/^[A-Za-z0-9_-]{3,14}$/.test(raw) ? raw : `PLAYER${crypto.randomUUID().slice(0,8)}`;
  const {data,error:createError}=await supabaseAdmin.from('mp_users').insert({auth_id:identity.id,username,username_key:username.toLowerCase(),email,guest:false}).select('*').single();
  if(createError) throw createError;
  return data;
}
export async function ensureGameUser(req:Request) {
  const account=await identity(req);
  if(account) return {user:toPublic(await profile(account.user)),cookies:account.cookies};
  const token=cookieValue(req,'sd_guest');
  if(token) {const {data}=await supabaseAdmin.from('mp_guest_sessions').select('user_id').eq('token_hash',await digest(token)).maybeSingle();if(data) {const {data:user}=await supabaseAdmin.from('mp_users').select('*').eq('id',data.user_id).single();if(user?.guest) return {user:toPublic(user),cookies:[] as string[]};}}
  const username=`PLAYER${crypto.randomUUID().replace(/-/g,'').slice(0,8).toUpperCase()}`;
  const {data:user,error}=await supabaseAdmin.from('mp_users').insert({username,username_key:username.toLowerCase(),guest:true}).select('*').single();
  if(error) throw error;
  const guestToken=crypto.randomUUID()+crypto.randomUUID();
  const {error:sessionError}=await supabaseAdmin.from('mp_guest_sessions').insert({token_hash:await digest(guestToken),user_id:user.id});if(sessionError) throw sessionError;
  return {user:toPublic(user),cookies:[cookie(req,'sd_guest',guestToken)]};
}
export async function authAction(req:Request,action:string) {
  try {
    if(action==='me') {const account=await ensureGameUser(req);return result(req,{ok:true,user:account.user},account.cookies);}
    const body=await readJson(req,10000);if(!body) return result(req,{ok:false,error:'BAD REQUEST'},[],400);
    const client=authClient();
    if(action==='logout') {
      const token=cookieValue(req,'sd_access');if(token) await client.auth.admin.signOut(token);
      return result(req,{ok:true},['sd_access','sd_refresh','sd_guest'].map(n=>cookie(req,n,'',0)));
    }
    if(action==='session') {
      const access=str(body['access_token'],5000),refresh=str(body['refresh_token'],5000);
      const {data,error}=await client.auth.setSession({access_token:access,refresh_token:refresh});
      if(error || !data.user?.email_confirmed_at || !data.session) return result(req,{ok:false,error:'VERIFY YOUR EMAIL'},[],401);
      return result(req,{ok:true,user:toPublic(await profile(data.user))},sessionCookies(req,data.session));
    }
    const ip=req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for')?.split(',')[0] || 'local';
    const {data:allowed,error:limitError}=await supabaseAdmin.rpc('reserve_auth_attempt',{p_key:await digest(`${action}:${ip}`),p_max:action==='login'?12:8});
    if(limitError) throw limitError;
    if(!allowed) return result(req,{ok:false,error:'TOO MANY ATTEMPTS - WAIT A MINUTE'},[],429);
    const email=str(body['email'],254).trim().toLowerCase(),password=str(body['password'],128),username=str(body['username'],40).trim();
    if(action==='recover') {
      const redirectTo=new URL('/auth/callback',req.url).href;
      const {data:legacy}=await supabaseAdmin.from('mp_users').select('username').eq('email',email).is('auth_id',null).eq('guest',false).maybeSingle();
      if(legacy) await client.auth.signUp({email,password:crypto.randomUUID()+crypto.randomUUID(),options:{data:{username:legacy.username},emailRedirectTo:redirectTo}});
      else await client.auth.resetPasswordForEmail(email,{redirectTo});
      return result(req,{ok:true,message:'CHECK YOUR EMAIL TO VERIFY OWNERSHIP AND SET A NEW PASSWORD.'});
    }
    if(action==='register') {
      if(!/^[A-Za-z0-9_-]{3,14}$/.test(username)) return result(req,{ok:false,error:'USERNAME: 3-14 LETTERS, NUMBERS, _ OR -'},[],400);
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return result(req,{ok:false,error:'ENTER A VALID EMAIL'},[],400);
      if(password.length<6) return result(req,{ok:false,error:'PASSWORD: 6-128 CHARACTERS'},[],400);
      const {data:taken}=await supabaseAdmin.from('mp_users').select('id').eq('username_key',username.toLowerCase()).maybeSingle();
      if(taken) return result(req,{ok:false,error:'USERNAME ALREADY TAKEN'},[],400);
      const {error}=await client.auth.signUp({email,password,options:{data:{username},emailRedirectTo:new URL('/auth/callback',req.url).href}});
      if(error) return result(req,{ok:false,error:'COULD NOT CREATE ACCOUNT. CHECK YOUR DETAILS.'},[],400);
      return result(req,{ok:false,confirmation:true,error:'CHECK YOUR EMAIL TO VERIFY YOUR ACCOUNT, THEN LOG IN.'});
    }
    if(action==='login') {
      const {data,error}=await client.auth.signInWithPassword({email,password});
      if(error || !data.user?.email_confirmed_at || !data.session) return result(req,{ok:false,error:'WRONG EMAIL OR PASSWORD, OR EMAIL NOT VERIFIED'},[],401);
      const user=await profile(data.user);
      // Preserve stats from this browser's guest after verified sign-in.
      const guest=cookieValue(req,'sd_guest');
      if(guest) {const {data:session}=await supabaseAdmin.from('mp_guest_sessions').select('user_id').eq('token_hash',await digest(guest)).maybeSingle();if(session) {await supabaseAdmin.rpc('merge_guest_stats',{p_guest:session.user_id,p_user:user.id});}}
      const {data:fresh}=await supabaseAdmin.from('mp_users').select('*').eq('id',user.id).single();
      return result(req,{ok:true,user:toPublic(fresh || user)},[...sessionCookies(req,data.session),cookie(req,'sd_guest','',0)]);
    }
    return result(req,{ok:false,error:'UNKNOWN ACTION'},[],400);
  }catch(error){console.error('Account request failed',error);return result(req,{ok:false,error:'ACCOUNT SERVER UNAVAILABLE'},[],503);}
}

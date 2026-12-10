import { createFileRoute } from '@tanstack/react-router';
import { json, readJson } from '@/lib/game-http';
export const Route = createFileRoute('/api/mp')({server:{handlers:{POST:async({request})=>{
  const body=await readJson(request);
  if(!body || !['join','sync','leave'].includes(String(body['a']))) return json({ok:false,error:'BAD REQUEST'},{status:400});
  try {
    const {roomAction}=await import('@/lib/multiplayer.server');
    const {ensureGameUser}=await import('@/lib/game-auth.server');
    const account=body['a']==='join' ? await ensureGameUser(request) : null;
    const result=await roomAction(body,account?.user ?? null);
    const response=json(result);
    for(const cookie of account?.cookies ?? []) response.headers.append('Set-Cookie',cookie);
    return response;
  } catch(error) {console.error('Multiplayer request failed',error);return json({ok:false,error:'ROOM SERVER UNAVAILABLE'},{status:503});}
}}}});

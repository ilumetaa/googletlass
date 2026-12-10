import { createRoomEngine, normalizeRoomCode } from '@/game/room-engine.js';
import { supabaseAdmin } from '@/integrations/supabase/client.server';

export async function roomAction(body: Record<string, unknown>, user: {id:number;username:string}|null) {
  const code = normalizeRoomCode(body['room']) || 'LOBBY';
  if(body['a']==='join') {
    const {data:ready,error}=await supabaseAdmin.rpc('prepare_mp_room',{p_code:code,p_state:createRoomEngine().snapshot()});
    if(error) throw error;
    if(!ready) return {ok:false,error:'SERVER BUSY - TRY AGAIN LATER'};
  }
  for(let attempt=0;attempt<12;attempt++) {
    const {data:row,error} = await supabaseAdmin.from('mp_rooms').select('state,version').eq('code',code).single();
    if(error || !row) return {ok:false,error:'SESSION EXPIRED',expired:true};
    const engine = createRoomEngine(row.state);
    const result = body['a']==='join' ? engine.joinRoom({room:code,map:body['map'],userId:user?.id ?? null,name:user?.username ?? 'PLAYER'}) : body['a']==='sync' ? engine.syncRoom(body) : engine.leaveRoom(body);
    const {data:committed,error:commitError} = await supabaseAdmin.rpc('commit_mp_room',{p_code:code,p_version:row.version,p_state:engine.snapshot(),p_stats:engine.stats});
    if(commitError) throw commitError;
    if(committed) return result;
    await new Promise(resolve=>setTimeout(resolve,15+Math.random()*25));
  }
  return {ok:false,error:'ROOM BUSY - TRY AGAIN'};
}

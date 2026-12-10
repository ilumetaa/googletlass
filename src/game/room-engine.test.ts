import {describe,it,expect,vi,afterEach} from 'vitest';
import {createRoomEngine,normalizeRoomCode} from './room-engine.js';
const join=(engine:ReturnType<typeof createRoomEngine>,name='TEST')=>engine.joinRoom({room:'TEST',map:0,userId:null,name});
const sync=(engine:ReturnType<typeof createRoomEngine>,p:Record<string,unknown>,extra:Record<string,unknown>={})=>engine.syncRoom({room:'TEST',id:p['id'],token:p['token'],since:p['seq'],...extra});
afterEach(()=>vi.useRealTimers());
describe('Preserved multiplayer rules',()=>{
  it('normalizes shared room codes and limits them to 16 characters',()=>{expect(normalizeRoomCode(' a!b 12_zz-abcdefghijkl ')).toBe('AB12_ZZ-ABCDEFGH');});
  it('limits rooms to 12 players',()=>{const e=createRoomEngine();for(let i=0;i<12;i++)expect(join(e,`P${i}`)['ok']).toBe(true);expect(join(e)['error']).toBe('ROOM IS FULL');});
  it('restores private sessions across requests and rejects another token',()=>{const e=createRoomEngine(),p=join(e);const next=createRoomEngine(e.snapshot());expect(sync(next,p)['ok']).toBe(true);expect(sync(next,{...p,token:'wrong'})['expired']).toBe(true);});
  it('replays persistent world changes for late joiners',()=>{const e=createRoomEngine(),p=join(e);sync(e,p,{ev:[{k:'carve',d:[[1,2,3]]}]});const next=createRoomEngine(e.snapshot());expect(join(next,'LATE')['log']).toEqual([{k:'carve',d:[[1,2,3]]}]);});
  it('requires a majority vote to change maps',()=>{const e=createRoomEngine(),a=join(e,'A'),b=join(e,'B');sync(e,a,{cmd:[{c:'propose',kind:'map',map:2}]});expect(join(e,'C')['map']).toBe(0);sync(e,b,{cmd:[{c:'vote',yes:true}]});expect(join(e,'D')['map']).toBe(2);});
  it('protects new players for 3500ms and caps hammer damage at 80',()=>{vi.useFakeTimers();vi.setSystemTime(10000);const e=createRoomEngine(),a=join(e,'A'),b=join(e,'B');sync(e,a,{cmd:[{c:'pvp',on:true}]});sync(e,b,{cmd:[{c:'pvp',on:true}]});sync(e,a,{hits:[{v:b['id'],w:'hammer',dmg:999}]});expect(sync(e,b)['me']).toMatchObject({hp:100});vi.advanceTimersByTime(3500);sync(e,a,{hits:[{v:b['id'],w:'hammer',dmg:999}]});expect(sync(e,b)['me']).toMatchObject({hp:20});});
  it('prevents disabling PVP during combat for 30 seconds',()=>{vi.useFakeTimers();vi.setSystemTime(10000);const e=createRoomEngine(),a=join(e,'A'),b=join(e,'B');sync(e,a,{cmd:[{c:'pvp',on:true}]});sync(e,b,{cmd:[{c:'pvp',on:true}]});vi.advanceTimersByTime(3500);sync(e,a,{hits:[{v:b['id'],w:'hammer',dmg:10}]});expect(sync(e,b,{cmd:[{c:'pvp',on:false}]})['me']).toMatchObject({pvp:true,combat:true});for(let i=0;i<4;i++){vi.advanceTimersByTime(8000);sync(e,a);sync(e,b);}expect(sync(e,b,{cmd:[{c:'pvp',on:false}]})['me']).toMatchObject({pvp:false,combat:false});});
  it('transfers host when the host leaves',()=>{const e=createRoomEngine(),a=join(e,'A'),b=join(e,'B');e.leaveRoom({room:'TEST',id:a['id'],token:a['token']});expect(sync(e,b)['host']).toBe(b['id']);});
});

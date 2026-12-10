import type { Json } from '@/integrations/supabase/types';
export const MAP_COUNT: number;
export function normalizeRoomCode(raw: unknown): string;
export function createRoomEngine(snapshot?: unknown): {
  joinRoom(opts: {room:unknown;map:unknown;userId:number|null;name:string}): Record<string, unknown>;
  syncRoom(body: Record<string, unknown>): Record<string, unknown>;
  leaveRoom(body: Record<string, unknown>): Record<string, unknown>;
  roomStats(): {rooms:number;players:number};
  stats: {id:number;kills:number;deaths:number}[];
  snapshot(): Json;
};

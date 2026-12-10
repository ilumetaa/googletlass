const randomBytes = (n) => ({ toString: (_encoding) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, "0")).join("") });
export const MAP_COUNT = 4;
const MAX_PLAYERS = 12;
const MAX_ROOMS = 300;
const STALE_MS = 12000;
const EVENT_KEEP = 4000;
const LOG_KEEP = 9000;
const SPAWN_PROTECT_MS = 3500;
const COMBAT_IDLE_MS = 30000;
const VOTE_MS = 20000;
const VOTE_COOLDOWN_MS = 4000;
const EMPTY_ROOM_TTL_MS = 120000;
const COLORS = ["#ff6b4a", "#4ab8ff", "#8ef08a", "#ffd84a", "#c58bff", "#ff8fd0", "#4af0d0", "#ffa94a", "#a0b4ff", "#e6e6e6", "#7bd35a", "#ff5a7a"];
export function createRoomEngine(snapshot = null) {
  const stats = [];
  function addStats(id, kills, deaths) {
    if (id !== null) {
      const existing = stats.find((s) => s.id === id);
      if (existing) {
        existing.kills += kills;
        existing.deaths += deaths;
      } else
        stats.push({ id, kills, deaths });
    }
  }
  const decode = (_key, value) => value && value.__sdType === "Map" ? new Map(value.entries) : value && value.__sdType === "Set" ? new Set(value.entries) : value;
  const rooms = snapshot ? JSON.parse(JSON.stringify(snapshot), decode) : new Map;
  const num = (v, lim = 5000, fallback = 0) => {
    const n = typeof v === "number" ? v : Number(v);
    return Number.isFinite(n) ? Math.max(-lim, Math.min(lim, n)) : fallback;
  };
  const PERSIST = new Set(["carve", "burn", "vdmg", "vpark", "stamp"]);
  const ALLOWED_EVENTS = new Set(["carve", "burn", "vdmg", "fire", "ign", "slam", "explode", "proj", "shot", "stamp", "vpark"]);
  const MAX_DMG = {
    hammer: 80,
    shotgun: 100,
    slam: 150,
    rocket: 105,
    grenade: 75,
    thumper: 70,
    c4: 130,
    plasma: 85,
    minigun: 30,
    railgun: 90,
    chainsaw: 24,
    laser: 16,
    flame: 14
  };
  const normalizeRoomCode = (raw) => String(raw ?? "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 16);
  function push(room, e, from = null, to = null) {
    const rec = { seq: ++room.seq, from, to, e };
    room.events.push(rec);
    if (room.events.length > EVENT_KEEP)
      room.events.splice(0, room.events.length - EVENT_KEEP);
    if (PERSIST.has(e.k)) {
      room.log.push(rec);
      if (room.log.length > LOG_KEEP)
        room.log.splice(0, room.log.length - LOG_KEEP);
    }
  }
  const msg = (room, text, tone = "info", to = null) => push(room, { k: "msg", text, tone }, null, to);
  const inCombat = (p) => p.combatWith.size > 0;
  function pickHost(room) {
    let best = null;
    for (const p of room.players.values())
      if (!best || p.joinedAt < best.joinedAt)
        best = p;
    room.hostId = best ? best.id : null;
  }
  function clearCombat(room, id) {
    const p = room.players.get(id);
    if (p)
      p.combatWith.clear();
    for (const o of room.players.values())
      o.combatWith.delete(id);
  }
  function removePlayer(room, p, why) {
    if (!room.players.delete(p.id))
      return;
    clearCombat(room, p.id);
    if (room.vote) {
      room.vote.yes.delete(p.id);
      room.vote.no.delete(p.id);
    }
    push(room, { k: "leave", id: p.id });
    msg(room, `${p.name} ${why}`);
    if (room.hostId === p.id)
      pickHost(room);
    if (room.players.size === 0)
      room.emptySince = Date.now();
    else if (room.vote)
      resolveVote(room, Date.now());
  }
  function resetPlayers(room, now) {
    for (const p of room.players.values()) {
      p.hp = 100;
      p.dead = false;
      p.combatWith.clear();
      p.protUntil = now + SPAWN_PROTECT_MS;
    }
  }
  function voteNeeded(total) {
    return Math.floor(total / 2) + 1;
  }
  function resolveVote(room, now) {
    const v = room.vote;
    if (!v)
      return;
    const total = room.players.size;
    const need = voteNeeded(total);
    let result = null;
    if (v.yes.size >= need)
      result = "pass";
    else if (v.no.size > total - need || now >= v.endsAt || total === 0)
      result = "fail";
    if (!result)
      return;
    room.vote = null;
    room.voteCooldownUntil = now + VOTE_COOLDOWN_MS;
    push(room, { k: "voteEnd", id: v.id, passed: result === "pass" });
    if (result === "fail") {
      msg(room, "VOTE FAILED", "bad");
      return;
    }
    if (v.kind === "map")
      room.map = v.map;
    room.log = [];
    resetPlayers(room, now);
    msg(room, "VOTE PASSED", "good");
    push(room, { k: "reset", rebuild: v.kind === "rebuild", map: room.map });
    room.lastResetSeq = room.seq;
  }
  function tickRoom(room, now) {
    for (const p of [...room.players.values()]) {
      if (now - p.lastSeen > STALE_MS)
        removePlayer(room, p, "LOST CONNECTION");
    }
    for (const p of room.players.values()) {
      for (const [oid, t] of p.combatWith) {
        if (now - t > COMBAT_IDLE_MS || !room.players.has(oid))
          p.combatWith.delete(oid);
      }
    }
    if (room.vote)
      resolveVote(room, now);
  }
  function cleanState(st) {
    if (!st || typeof st !== "object")
      return null;
    const s = st;
    const out = {
      x: num(s.x),
      y: num(s.y),
      z: num(s.z),
      yaw: num(s.yaw, 100),
      pitch: num(s.pitch, 10),
      vx: num(s.vx, 300),
      vy: num(s.vy, 300),
      vz: num(s.vz, 300),
      g: s.g ? 1 : 0,
      w: Math.max(0, Math.min(63, Math.floor(num(s.w, 63)))),
      sw: num(s.sw, 10),
      k: num(s.k, 20),
      f: s.f ? 1 : 0,
      rd: s.rd ? 1 : 0,
      vp: null,
      rag: null
    };
    if (Array.isArray(s.vp) && s.vp.length === 6)
      out.vp = [Math.max(0, Math.min(63, Math.floor(num(s.vp[0], 63)))), num(s.vp[1]), num(s.vp[2]), num(s.vp[3]), num(s.vp[4], 100), num(s.vp[5], 10)];
    if (Array.isArray(s.rag) && s.rag.length === 45)
      out.rag = s.rag.map((n) => num(n, 5000));
    return out;
  }
  function cleanEvent(raw) {
    if (!raw || typeof raw !== "object")
      return null;
    const e = raw;
    if (typeof e.k !== "string" || !ALLOWED_EVENTS.has(e.k))
      return null;
    const arrayKinds = ["carve", "vdmg", "burn", "fire", "ign", "stamp"];
    if (arrayKinds.includes(e.k)) {
      if (!Array.isArray(e.d))
        return null;
      const cap = e.k === "stamp" ? 40000 : e.k === "fire" ? 4000 : 800;
      return { k: e.k, d: e.d.slice(0, cap) };
    }
    const out = { k: e.k };
    for (const f of ["x", "y", "z", "vx", "vy", "vz", "r", "I", "yaw", "i", "t"])
      if (f in e)
        out[f] = num(e[f], 5000);
    if (e.k === "explode")
      out.s = typeof e.s === "string" ? e.s.slice(0, 16) : "";
    if (e.k === "proj")
      out.t = typeof e.t === "string" ? e.t.slice(0, 16) : num(e.t, 63);
    return out;
  }
  function applyHits(room, a, hits, now) {
    if (!Array.isArray(hits) || a.dead || !a.pvp)
      return;
    for (const raw of hits.slice(0, 16)) {
      if (!raw || typeof raw !== "object")
        continue;
      const h = raw;
      const v = typeof h.v === "string" ? room.players.get(h.v) : undefined;
      const w = typeof h.w === "string" ? h.w : "";
      const cap = MAX_DMG[w];
      if (!v || v.id === a.id || cap === undefined)
        continue;
      if (!v.pvp || v.dead || now < v.protUntil || a.dead)
        continue;
      if (a.st && v.st) {
        const d = Math.hypot(num(a.st.x) - num(v.st.x), num(a.st.z) - num(v.st.z), (num(a.st.y) - num(v.st.y)) * 0.5);
        if (d > 220)
          continue;
      }
      const dmg = Math.min(cap, Math.max(0, num(h.dmg, 500)));
      if (dmg < 0.5)
        continue;
      const applied = Math.max(1, Math.round(dmg));
      v.hp = Math.max(0, v.hp - applied);
      const died = v.hp <= 0;
      a.protUntil = 0;
      const impIn = Array.isArray(h.imp) ? h.imp : [0, 0, 0];
      const imp = [num(impIn[0], 60), num(impIn[1], 60), num(impIn[2], 60)];
      if (!died) {
        a.combatWith.set(v.id, now);
        v.combatWith.set(a.id, now);
      }
      push(room, { k: "hit", a: a.id, v: v.id, dmg: applied, hp: v.hp, rag: !!h.rag, died, w, imp });
      if (died) {
        v.dead = true;
        v.deaths++;
        a.kills++;
        clearCombat(room, v.id);
        push(room, { k: "kill", killer: a.id, victim: v.id, killerName: a.name, victimName: v.name });
        addStats(a.userId, 1, 0);
        addStats(v.userId, 0, 1);
      }
    }
  }
  function applyCommands(room, p, cmds, now) {
    if (!Array.isArray(cmds))
      return;
    for (const raw of cmds.slice(0, 12)) {
      if (!raw || typeof raw !== "object")
        continue;
      const c = raw;
      switch (c.c) {
        case "respawn": {
          if (!p.dead)
            break;
          p.dead = false;
          p.hp = 100;
          p.protUntil = now + SPAWN_PROTECT_MS;
          clearCombat(room, p.id);
          push(room, { k: "respawn", id: p.id });
          break;
        }
        case "pvp": {
          if (p.dead)
            break;
          const on = !!c.on;
          if (on === p.pvp)
            break;
          if (!on && inCombat(p))
            break;
          p.pvp = on;
          if (!on)
            clearCombat(room, p.id);
          msg(room, `${p.name} ${on ? "ENABLED" : "DISABLED"} PVP`, on ? "bad" : "info");
          break;
        }
        case "propose": {
          if (room.vote) {
            msg(room, "A VOTE IS ALREADY RUNNING", "bad", p.id);
            break;
          }
          if (now < room.voteCooldownUntil) {
            msg(room, "WAIT A MOMENT BEFORE THE NEXT VOTE", "bad", p.id);
            break;
          }
          const kind = c.kind === "map" ? "map" : c.kind === "rebuild" ? "rebuild" : null;
          if (!kind)
            break;
          let map = room.map;
          if (kind === "map") {
            map = Math.floor(num(c.map, 99, -1));
            if (map < 0 || map >= MAP_COUNT)
              break;
            if (map === room.map) {
              msg(room, "THAT MAP IS ALREADY PLAYING", "info", p.id);
              break;
            }
          }
          room.vote = { id: ++room.voteSeq, kind, map, by: p.name, yes: new Set([p.id]), no: new Set, endsAt: now + VOTE_MS };
          msg(room, `${p.name} STARTED A VOTE`, "info");
          resolveVote(room, now);
          break;
        }
        case "vote": {
          const v = room.vote;
          if (!v)
            break;
          if (c.yes) {
            v.no.delete(p.id);
            v.yes.add(p.id);
          } else {
            v.yes.delete(p.id);
            v.no.add(p.id);
          }
          resolveVote(room, now);
          break;
        }
        default:
          break;
      }
    }
  }
  function joinRoom(opts) {
    const code = normalizeRoomCode(opts.room) || "LOBBY";
    let room = rooms.get(code);
    const now = Date.now();
    if (!room) {
      if (rooms.size >= MAX_ROOMS)
        return { ok: false, error: "SERVER BUSY - TRY AGAIN LATER" };
      const map = Math.floor(num(opts.map, 99, 0));
      room = {
        code,
        map: map >= 0 && map < MAP_COUNT ? map : 0,
        seq: 0,
        lastResetSeq: 0,
        players: new Map,
        events: [],
        log: [],
        vote: null,
        voteSeq: 0,
        voteCooldownUntil: 0,
        hostId: null,
        emptySince: now
      };
      rooms.set(code, room);
    }
    tickRoom(room, now);
    if (room.players.size >= MAX_PLAYERS)
      return { ok: false, error: "ROOM IS FULL" };
    const taken = new Set([...room.players.values()].map((p) => p.name));
    let name = opts.name || "PLAYER";
    if (taken.has(name)) {
      let n = 2;
      while (taken.has(`${name.slice(0, 12)}${n}`))
        n++;
      name = `${name.slice(0, 12)}${n}`;
    }
    const usedColors = new Set([...room.players.values()].map((p) => p.color));
    const color = COLORS.find((c) => !usedColors.has(c)) ?? COLORS[room.players.size % COLORS.length];
    const p = {
      id: randomBytes(5).toString("hex"),
      token: randomBytes(18).toString("hex"),
      userId: opts.userId,
      name,
      color,
      st: null,
      hp: 100,
      pvp: false,
      dead: false,
      kills: 0,
      deaths: 0,
      protUntil: now + SPAWN_PROTECT_MS,
      lastSeen: now,
      joinedAt: now,
      combatWith: new Map
    };
    room.players.set(p.id, p);
    if (!room.hostId || !room.players.has(room.hostId))
      pickHost(room);
    const log = room.log.map((r) => r.e);
    const seq = room.seq;
    msg(room, `${p.name} JOINED`, "good");
    return { ok: true, id: p.id, token: p.token, room: room.code, name: p.name, color: p.color, seq, map: room.map, log };
  }
  function findPlayer(roomCode, id, token) {
    const room = rooms.get(normalizeRoomCode(roomCode));
    if (!room || typeof id !== "string" || typeof token !== "string")
      return null;
    const p = room.players.get(id);
    return p && p.token === token ? { room, p } : null;
  }
  function leaveRoom(body) {
    const f = findPlayer(body.room, body.id, body.token);
    if (f)
      removePlayer(f.room, f.p, "LEFT");
    return { ok: true };
  }
  function syncRoom(body) {
    const f = findPlayer(body.room, body.id, body.token);
    if (!f)
      return { ok: false, error: "SESSION EXPIRED", expired: true };
    const { room, p } = f;
    const now = Date.now();
    p.lastSeen = now;
    const since = Math.floor(num(body.since, 1000000000000, 0));
    const st = cleanState(body.st);
    if (st)
      p.st = st;
    const stale = since < room.lastResetSeq;
    if (Array.isArray(body.ev) && !stale) {
      for (const raw of body.ev.slice(0, 120)) {
        const e = cleanEvent(raw);
        if (e)
          push(room, e, p.id);
      }
    }
    if (!stale)
      applyHits(room, p, body.hit ?? body.hits, now);
    applyCommands(room, p, body.cmd, now);
    tickRoom(room, now);
    if (!room.players.has(p.id))
      return { ok: false, error: "DISCONNECTED FROM ROOM", expired: true };
    const evs = [];
    for (const r of room.events) {
      if (r.seq <= since)
        continue;
      if (r.from === p.id)
        continue;
      if (r.to && r.to !== p.id)
        continue;
      evs.push(r.e);
    }
    const v = room.vote;
    const total = room.players.size;
    const players = [...room.players.values()].filter((o) => o.id !== p.id).map((o) => ({
      id: o.id,
      name: o.name,
      color: o.color,
      pvp: o.pvp,
      hp: o.hp,
      dead: o.dead,
      combat: inCombat(o),
      kills: o.kills,
      deaths: o.deaths,
      prot: now < o.protUntil,
      st: o.st
    }));
    return {
      ok: true,
      seq: room.seq,
      count: total,
      host: room.hostId,
      evs,
      me: { hp: p.hp, pvp: p.pvp, combat: inCombat(p), kills: p.kills, deaths: p.deaths, prot: now < p.protUntil, dead: p.dead },
      vote: v ? {
        id: v.id,
        kind: v.kind,
        map: v.map,
        by: v.by,
        yes: v.yes.size,
        no: v.no.size,
        total,
        left: Math.max(0, Math.ceil((v.endsAt - now) / 1000)),
        yesIds: [...v.yes],
        noIds: [...v.no]
      } : null,
      players
    };
  }
  function roomStats() {
    return { rooms: rooms.size, players: [...rooms.values()].reduce((n, r) => n + r.players.size, 0) };
  }
  return { joinRoom, leaveRoom, syncRoom, roomStats, stats, snapshot: () => JSON.parse(JSON.stringify(rooms, (_key, value) => value instanceof Map ? { __sdType: "Map", entries: [...value] } : value instanceof Set ? { __sdType: "Set", entries: [...value] } : value)) };
}
export const normalizeRoomCode = (raw) => String(raw ?? "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 16);

/**
 * Public leaderboard without accounts. Each guest's browser makes its own key and signs one small
 * record per week (nickname, avatar, XP). Records live on public Nostr relays, so there is no server to run.
 */
import { schnorr } from '@noble/curves/secp256k1.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js'
import { get, set, weekStart, weekXp } from './store'

export const RELAYS = ['wss://relay.damus.io', 'wss://nos.lol', 'wss://relay.primal.net']
const KIND = 30078
export const WEEK_CAP = 20000
export interface Row { id: string; name: string; avatar: number; xp: number; me: boolean }
export interface NEvent { id: string; pubkey: string; created_at: number; kind: number; tags: string[][]; content: string; sig: string }

export const topic = (week = weekStart()) => `doel-korean/${import.meta.env.DEV ? 'dev/' : ''}${week}`
export const cleanName = (s: string) => s.replace(/https?:\S*|www\.\S*/gi, '').replace(/[^\p{L}\p{M}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16)
const hash = (e: Omit<NEvent, 'id' | 'sig'>) => sha256(utf8ToBytes(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content])))

export function sign(key: string, content: string, d: string, now = Math.floor(Date.now() / 1000)): NEvent {
  const sk = hexToBytes(key), e = { pubkey: bytesToHex(schnorr.getPublicKey(sk)), created_at: now, kind: KIND, tags: [['d', d]], content }
  const id = hash(e)
  return { ...e, id: bytesToHex(id), sig: bytesToHex(schnorr.sign(id, sk)) }
}
/** Turn untrusted relay data into rows: signature checked, newest per person, sane values only. */
export function readRows(events: NEvent[], d: string, me: string): Row[] {
  const newest = new Map<string, NEvent>()
  for (const e of events) {
    try {
      if (e.kind !== KIND || !e.tags.some(t => t[0] === 'd' && t[1] === d)) continue
      if ((newest.get(e.pubkey)?.created_at ?? -1) >= e.created_at) continue
      const id = hash(e)
      if (bytesToHex(id) === e.id && schnorr.verify(hexToBytes(e.sig), id, hexToBytes(e.pubkey))) newest.set(e.pubkey, e)
    } catch { /* skip broken records */ }
  }
  const rows: Row[] = []
  for (const e of newest.values()) {
    try {
      const c = JSON.parse(e.content), name = cleanName(String(c.name ?? '')), xp = Math.floor(Number(c.xp))
      if (name && xp > 0 && xp <= WEEK_CAP) rows.push({ id: e.pubkey, name, xp, avatar: Math.abs(Math.floor(Number(c.avatar) || 0)) % 6, me: e.pubkey === me })
    } catch { /* skip */ }
  }
  return rows.sort((a, b) => b.xp - a.xp).slice(0, 100)
}
function talk<T>(url: string, first: unknown[], onMsg: (m: any[], end: (v: T) => void) => void, fallback: T): Promise<T> {
  return new Promise(done => {
    let ws: WebSocket
    const end = (v: T) => { clearTimeout(t); try { ws?.close() } catch { /* closed */ } done(v) }
    const t = setTimeout(() => end(fallback), 6000)
    try {
      ws = new WebSocket(url)
      ws.onopen = () => ws.send(JSON.stringify(first))
      ws.onerror = () => end(fallback)
      ws.onmessage = m => { try { onMsg(JSON.parse(m.data), end) } catch { /* ignore */ } }
    } catch { end(fallback) }
  })
}
export const myId = () => { const k = get().board.key; return k ? bytesToHex(schnorr.getPublicKey(hexToBytes(k))) : '' }
export function join() { set(s => ({ board: { joined: true, key: s.board.key || bytesToHex(schnorr.utils.randomSecretKey()) } })) }
export async function publish(): Promise<boolean> {
  const s = get(), xp = Math.min(weekXp(s), WEEK_CAP), name = cleanName(s.name)
  if (!s.board.joined || !xp || !name) return false
  const e = sign(s.board.key, JSON.stringify({ name, avatar: s.avatar, xp }), topic())
  const ok = await Promise.all(RELAYS.map(r => talk<boolean>(r, ['EVENT', e], (m, end) => { if (m[0] === 'OK') end(!!m[2]) }, false)))
  return ok.some(Boolean)
}
/** Leave the board: ask relays to delete this week's record and forget the key. */
export async function leave() {
  const k = get().board.key
  set({ board: { joined: false, key: '' } })
  if (!k) return
  const sk = hexToBytes(k), pubkey = bytesToHex(schnorr.getPublicKey(sk))
  const e = { pubkey, created_at: Math.floor(Date.now() / 1000), kind: 5, tags: [['a', `${KIND}:${pubkey}:${topic()}`]], content: '' }
  const id = hash(e), ev = { ...e, id: bytesToHex(id), sig: bytesToHex(schnorr.sign(id, sk)) }
  await Promise.all(RELAYS.map(r => talk<boolean>(r, ['EVENT', ev], (m, end) => { if (m[0] === 'OK') end(true) }, false)))
}
export async function fetchRows(): Promise<Row[] | undefined> {
  const d = topic(), all: NEvent[] = []; let reached = false
  await Promise.all(RELAYS.map(r => talk<void>(r, ['REQ', 'b', { kinds: [KIND], '#d': [d], limit: 300 }], (m, end) => {
    if (m[0] === 'EVENT') all.push(m[2]); if (m[0] === 'EOSE') { reached = true; end() }
  }, undefined)))
  return reached ? readRows(all, d, myId()) : undefined
}

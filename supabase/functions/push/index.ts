// Envoie les notifications en attente dans la base. Ne lit rien de l'appel et ne répond rien d'utile :
// l'appeler ne fait que livrer, à leurs destinataires, des messages déjà prêts.
import { encrypt, okHost, vapid } from "./webpush.js";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const KEY = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}")["default"] || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const JWK = JSON.parse(Deno.env.get("VAPID_JWK") || "null");
async function rpc(name: string, args: unknown = {}) {
  const h: Record<string, string> = { apikey: KEY, "content-type": "application/json" };
  if (KEY.startsWith("eyJ")) h.Authorization = "Bearer " + KEY;
  const r = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/rpc/${name}`, { method: "POST", headers: h, body: JSON.stringify(args) });
  if (!r.ok) throw new Error(name + " " + r.status);
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
type Msg = { endpoint: string; p256dh: string; auth: string; title: string; body: string; url: string; tag: string; n?: number };
async function send(m: Msg) {
  if (!okHost(m.endpoint)) return rpc("push_gone", { e: m.endpoint });
  const text = JSON.stringify({ title: m.title, body: m.body, url: m.url, tag: m.tag, n: m.n });
  for (let n = 0; n < 3; n++) {
    let st = 0;
    try {
      const r = await fetch(m.endpoint, { method: "POST", redirect: "error", signal: AbortSignal.timeout(10000), body: await encrypt(m.p256dh, m.auth, text),
        headers: { Authorization: await vapid(m.endpoint, JWK, "https://luvoli.github.io/pandora/"), "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "86400", Urgency: "normal" } });
      st = r.status; const why = st < 300 ? "" : (await r.text()).slice(0, 200);
      if (why) console.error("envoi", new URL(m.endpoint).hostname, st, why);
    } catch (e) { console.error("envoi", (e as Error).name); }
    if (st === 404 || st === 410) return rpc("push_gone", { e: m.endpoint }); // téléphone désabonné
    if (st && st < 500 && st !== 429) return;
    await new Promise((ok) => setTimeout(ok, 1500 * (n + 1)));
  }
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST" || !JWK) return new Response(null, { status: 405, headers: cors });
  try { const L: Msg[] = (await rpc("push_take")) || []; await Promise.allSettled(L.map(send)); } catch (e) { console.error((e as Error).message); }
  return new Response(null, { status: 204, headers: cors });
});

// Accès d'une conversation Claude (connecteur personnalisé de claude.ai) à la page du chat, et à elle seule.
// La clé reçue (« Authorization: Bearer … ») est vérifiée par la base à chaque appel : sans elle, rien ne répond, pas même la liste des outils.
// Écriture : relire, modifier, enregistrer seulement si rien n'a bougé entre-temps, sinon recommencer.
import { createMcpHandler, McpServer } from "npm:@modelcontextprotocol/server@2.6.0";
import * as z from "npm:zod@4.6.7/v4";
import "../../../chat-coeur.js";
import { CONSIGNES, outils, Refus } from "./outils.js";
// deno-lint-ignore no-explicit-any
type J = any;
const C = (globalThis as J).CHAT, OUTILS = outils(z, C) as J[];
const KEY = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}")["default"] || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
async function rpc(name: string, args: J): Promise<J> {
  const h: Record<string, string> = { apikey: KEY, "content-type": "application/json" };
  if (KEY.startsWith("eyJ")) h.Authorization = "Bearer " + KEY;
  const r = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/rpc/${name}`, { method: "POST", headers: h, body: JSON.stringify(args), signal: AbortSignal.timeout(10000) });
  if (!r.ok) { await r.body?.cancel(); throw new Error(name + " " + r.status); }
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
const texte = (t: string, isError = false) => ({ content: [{ type: "text" as const, text: t }], ...(isError ? { isError } : {}) });
const PANNE = "Le site ne répond pas pour l’instant. Réessaie dans une minute, et ne dis pas que c’est fait.";

function serveur(k: string) {
  const s = new McpServer({ name: "Pandora", version: "1.0.0" }, { instructions: CONSIGNES });
  const ajoute = s.registerTool.bind(s) as J;
  for (const o of OUTILS) ajoute(o.nom, { title: o.titre, description: o.description, inputSchema: o.schema, annotations: { readOnlyHint: !!o.lecture, destructiveHint: !!o.detruit, idempotentHint: !!o.lecture, openWorldHint: false } }, async (a: J) => {
    try {
      for (let i = 0; i < 6; i++) {
        const lu = await rpc("chat_outil_lire", { k }); if (!lu?.etat) return texte("L’accès à la page a été coupé, ou la page est vide.", true);
        const e = C.norm(structuredClone(lu.etat)), r = o.faire(e, a);
        if (o.lecture) return texte(JSON.stringify(r.rendu));
        if (await rpc("chat_outil_ecrire", { k, s: e, resume: C.resume(e), v: lu.v, q: r.quoi })) return texte(`Enregistré, déjà visible sur le site. ${r.quoi}\n${JSON.stringify(r.rendu)}`);
        await new Promise((f) => setTimeout(f, 80 + Math.random() * 200)); // quelqu'un vient d'enregistrer : on repart de sa version
      }
      return texte("Quelqu’un modifie la page au même moment. Rien n’a été changé : réessaie.", true);
    } catch (e) { if (e instanceof Refus) return texte("Rien n’a été changé. " + e.message, true); console.error((e as Error).message); return texte(PANNE, true); }
  });
  ajoute("annuler", { title: "Annuler ton dernier changement", description: "Défait le dernier changement fait par une conversation Claude sur la page. Ce que les deux personnes ont modifié depuis est gardé. Peut se répéter (30 changements gardés).", inputSchema: z.object({}), annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false } }, async () => {
    try {
      const h = await rpc("chat_outil_dernier", { k }); if (!h) return texte("Il n’y a rien à annuler.", true);
      for (let i = 0; i < 6; i++) {
        const lu = await rpc("chat_outil_lire", { k }); if (!lu?.etat) return texte("L’accès à la page a été coupé.", true);
        const e = C.norm(C.defaire(C.norm(structuredClone(lu.etat)), C.norm(h.avant), C.norm(h.apres)));
        if (await rpc("chat_outil_ecrire", { k, s: e, resume: C.resume(e), v: lu.v, q: "Annulé" })) { await rpc("chat_outil_defait", { k, p: h.n }); return texte("Annulé : " + h.q); }
        await new Promise((f) => setTimeout(f, 80 + Math.random() * 200));
      }
      return texte("Quelqu’un modifie la page au même moment : réessaie.", true);
    } catch (e) { console.error((e as Error).message); return texte(PANNE, true); }
  });
  return s;
}
const non = (st: number, m: string, h: Record<string, string> = {}) => new Response(JSON.stringify({ error: m }), { status: st, headers: { "content-type": "application/json", "cache-control": "no-store", ...h } });
Deno.serve(async (req) => {
  const k = /^(?:Bearer\s+)*([0-9a-f]{64})$/i.exec((req.headers.get("authorization") || "").trim())?.[1]?.toLowerCase();
  if (!k) return non(401, "clé manquante ou invalide", { "WWW-Authenticate": "Bearer" });
  if (Number(req.headers.get("content-length") || 0) > 300000) return non(413, "trop gros");
  try { if (!await rpc("chat_outil_lire", { k })) return non(401, "clé manquante ou invalide", { "WWW-Authenticate": "Bearer" }); } catch (e) { console.error((e as Error).message); return non(503, "indisponible"); }
  return await createMcpHandler(() => serveur(k)).fetch(req);
});

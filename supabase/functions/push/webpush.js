// Web Push sans dépendance : chiffrement aes128gcm (RFC 8291) et signature VAPID (RFC 8292).
const te = new TextEncoder(), S = crypto.subtle, EC = { name: "ECDH", namedCurve: "P-256" };
export const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const un64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
async function hkdf(salt, ikm, info, len) {
  const k = await S.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await S.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8));
}
// keys et salt : seulement pour les tests ; sinon neufs à chaque envoi
export async function encrypt(p256dh, auth, text, keys, salt) {
  keys ||= await S.generateKey(EC, true, ["deriveBits"]);
  salt ||= crypto.getRandomValues(new Uint8Array(16));
  const ua = un64(p256dh), as = new Uint8Array(await S.exportKey("raw", keys.publicKey));
  const pub = await S.importKey("raw", ua, EC, false, []);
  const dh = new Uint8Array(await S.deriveBits({ name: "ECDH", public: pub }, keys.privateKey, 256));
  const ikm = await hkdf(un64(auth), dh, cat(te.encode("WebPush: info\0"), ua, as), 32);
  const cek = await hkdf(salt, ikm, te.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, te.encode("Content-Encoding: nonce\0"), 12);
  const k = await S.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await S.encrypt({ name: "AES-GCM", iv: nonce }, k, cat(te.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, as.length]), as, ct);
}
export async function vapid(endpoint, jwk, sub) {
  const k = await S.importKey("jwk", { kty: "EC", crv: "P-256", x: jwk.x, y: jwk.y, d: jwk.d }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const part = (o) => b64(te.encode(JSON.stringify(o)));
  const t = part({ typ: "JWT", alg: "ES256" }) + "." + part({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub });
  const sig = await S.sign({ name: "ECDSA", hash: "SHA-256" }, k, te.encode(t));
  return `vapid t=${t}.${b64(sig)}, k=${b64(cat(new Uint8Array([4]), un64(jwk.x), un64(jwk.y)))}`;
}
// seuls les vrais services de notification sont contactés
export const okHost = (e) => { try { const u = new URL(e); return u.protocol === "https:" && !u.port && /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/.test(u.hostname); } catch { return false; } };

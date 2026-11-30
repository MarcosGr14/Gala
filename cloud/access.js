const encoder = new TextEncoder();

export async function verifyAccess(request, env) {
  const expected = env.GALA_ADMIN_DIGEST;
  if (!/^[a-f0-9]{64}$/.test(expected || "")) return false;
  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Basic ") || authorization.length > 256) return false;

  try {
    const credentials = atob(authorization.slice(6));
    if (!credentials.startsWith("gala:")) return false;
    const hash = await crypto.subtle.digest("SHA-256", encoder.encode(credentials.slice(5)));
    let difference = 0;
    new Uint8Array(hash).forEach((byte, index) => {
      difference |= byte ^ parseInt(expected.slice(index * 2, index * 2 + 2), 16);
    });
    return difference === 0;
  } catch {
    return false;
  }
}

const cookieName = "__Host-gala-admin";
const maxAge = 7 * 24 * 60 * 60;

async function signingKey(env) {
  return crypto.subtle.importKey("raw", encoder.encode(env.GALA_ADMIN_DIGEST),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function createGalaSession(origin, env) {
  const expires = Math.floor(Date.now() / 1000) + maxAge;
  const signature = await crypto.subtle.sign("HMAC", await signingKey(env), encoder.encode(origin + ":" + expires));
  const hex = Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${cookieName}=${expires}.${hex}; Max-Age=${maxAge}; Path=/; HttpOnly; Secure; SameSite=Strict`;
}

export async function verifyGalaSession(request, env) {
  if (!/^[a-f0-9]{64}$/.test(env.GALA_ADMIN_DIGEST || "")) return false;
  const match = request.headers.get("Cookie")?.match(/(?:^|;\s*)__Host-gala-admin=(\d{10})\.([a-f0-9]{64})(?:;|$)/);
  if (!match || Number(match[1]) <= Date.now() / 1000) return false;
  const signature = Uint8Array.from(match[2].match(/../g), (pair) => parseInt(pair, 16));
  return crypto.subtle.verify("HMAC", await signingKey(env), signature,
    encoder.encode(new URL(request.url).origin + ":" + match[1]));
}

export const expiredGalaSession = `${cookieName}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Strict`;

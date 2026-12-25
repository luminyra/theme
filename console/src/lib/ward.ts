import { askLook, lookParams } from "./look.ts";
import { authorizeURL, type Callback, challenge, checkDiscovery, checkIDToken, decodeJWT, type Discovery, discoveryURL, endSessionURL, needsRefresh, parseCallback, randomToken, redirectURI, tokenRequest, tokensFrom, type Tokens } from "./oidc.ts";
import { SignInError } from "./sign-in-error.ts";

// Signing in at ward in the browser: the console sends the browser to
// ward's authorization endpoint and, back at the redirect URI with a code,
// trades it at the token endpoint for tokens. createWard keeps them in
// sessionStorage for the tab's life, and refreshes them as requests need them;
// a console that keeps its sessions in its own way calls the steps below.

export interface WardProvider {
  issuer: string;
  client_id: string;
}

// WardTokens are a session: its tokens, and the ward they came from.
export type WardTokens = Tokens & WardProvider;

// SessionOver says that ward no longer renews the session: sign in again.
// Any other failure, such as ward being out of reach, may pass.
export class SessionOver extends Error {}

// Pending is what the console remembers across the trip to ward.
interface Pending extends WardProvider {
  state: string;
  nonce: string;
  verifier: string;
  redirect_uri: string;
  // back is the page, the URL's hash, to return to.
  back: string;
}

const discoveries = new Map<string, Promise<Discovery>>();

// ask is a request to ward, whose failure says that it is out of reach.
async function ask(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, { credentials: "omit", ...init });
  } catch (cause) {
    throw new SignInError("unreachable", { cause });
  }
}

function discover(issuer: string): Promise<Discovery> {
  let d = discoveries.get(issuer);
  if (!d) {
    d = ask(discoveryURL(issuer)).then(async (res) => {
      if (!res.ok) throw new SignInError("unanswered", { status: res.status });
      try {
        return checkDiscovery(await res.json(), issuer);
      } catch (cause) {
        throw new SignInError("misconfigured", { cause });
      }
    });
    d.catch(() => discoveries.delete(issuer));
    discoveries.set(issuer, d);
  }
  return d;
}

async function token(d: Discovery, body: URLSearchParams, earlier?: Tokens): Promise<Tokens> {
  const res = await ask(d.token_endpoint, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body });
  const json = await res.json().catch(() => ({}));
  if (res.ok) return tokensFrom(json, Date.now(), earlier);
  if (earlier && json.error === "invalid_grant") throw new SessionOver(json.error_description || json.error);
  throw new SignInError(json.error ?? "unanswered", { status: res.status, cause: json.error_description });
}

// callback is the query ward sent the browser back with, if this page
// load is one.
export function callback(): Callback | null {
  return parseCallback(window.location.search);
}

// startSignIn returns where to send the browser to sign in, and remembers the
// request under key in the tab's sessionStorage for finishSignIn.
export async function startSignIn(key: string, p: WardProvider): Promise<string> {
  const d = await discover(p.issuer);
  const pending: Pending = { issuer: p.issuer, client_id: p.client_id, state: randomToken(), nonce: randomToken(), verifier: randomToken(), redirect_uri: redirectURI(window.location), back: window.location.hash };
  sessionStorage.setItem(key, JSON.stringify(pending));
  return authorizeURL(d, { clientID: p.client_id, redirectURI: pending.redirect_uri, state: pending.state, nonce: pending.nonce, challenge: await challenge(pending.verifier), look: askLook(pending.state) });
}

// finishSignIn trades the code of a callback for tokens, after checking that
// it answers the sign-in this tab started, and takes the code out of the
// address bar.
export async function finishSignIn(key: string, cb: Callback): Promise<WardTokens> {
  const saved = sessionStorage.getItem(key);
  sessionStorage.removeItem(key);
  const pending: Pending | null = saved ? JSON.parse(saved) : null;
  window.history.replaceState(null, "", (pending?.redirect_uri ?? redirectURI(window.location)) + (pending?.back ?? ""));
  if (!pending || cb.state !== pending.state) throw new SignInError("not_started");
  if ("error" in cb) throw new SignInError(cb.error, { cause: cb.description });
  const d = await discover(pending.issuer);
  const tokens = await token(d, tokenRequest({ clientID: pending.client_id, code: cb.code, redirectURI: pending.redirect_uri, verifier: pending.verifier }));
  try {
    if (!tokens.id_token) throw new Error("ward sent no ID token");
    checkIDToken(tokens.id_token, { issuer: pending.issuer, clientID: pending.client_id, nonce: pending.nonce, now: Date.now() });
  } catch (cause) {
    throw new SignInError("mismatched", { cause });
  }
  return { ...tokens, issuer: pending.issuer, client_id: pending.client_id };
}

// renewSession trades the refresh token for fresh tokens; ward rotates it.
// organization, when given, switches the session to that ward organization, or
// out of any when empty.
export async function renewSession(t: WardTokens, organization?: string): Promise<WardTokens> {
  if (!t.refresh_token) throw new SessionOver("the session has no refresh token; sign in again");
  const d = await discover(t.issuer);
  return { ...(await token(d, tokenRequest({ clientID: t.client_id, refreshToken: t.refresh_token, organization }), t)), issuer: t.issuer, client_id: t.client_id };
}

// endSession is where to send the browser to sign out of ward, if ward says.
export async function endSession(t: WardTokens): Promise<string | null> {
  try {
    return endSessionURL(await discover(t.issuer), { clientID: t.client_id, idToken: t.id_token, redirectURI: redirectURI(window.location), look: lookParams() });
  } catch {
    return null;
  }
}

// createWard is a console's way to sign in at ward. keys are where the tab's
// sessionStorage keeps the sign-in under way and the session: each console
// has its own, as several may share one origin.
export function createWard(keys: { pending: string; session: string }) {
  const save = (t: WardTokens) => sessionStorage.setItem(keys.session, JSON.stringify(t));

  const load = (): WardTokens | null => {
    try {
      return JSON.parse(sessionStorage.getItem(keys.session) ?? "null");
    } catch {
      return null;
    }
  };

  // signIn sends the browser to ward, in place of the console's page: Back
  // leads to where the visitor came from, not to a page that sends them off
  // again.
  async function signIn(p: WardProvider): Promise<void> {
    window.location.replace(await startSignIn(keys.pending, p));
  }

  // expects says whether a callback answers the sign-in that this one started,
  // where a page has several.
  function expects(cb: Callback): boolean {
    try {
      const pending: Pending | null = JSON.parse(sessionStorage.getItem(keys.pending) ?? "null");
      return !!pending && pending.state === cb.state;
    } catch {
      return false;
    }
  }

  // finish completes a sign-in and keeps its tokens for the tab.
  async function finish(cb: Callback): Promise<void> {
    save(await finishSignIn(keys.pending, cb));
  }

  // Ward rotates the refresh token, so only one refresh runs at a time,
  // however many requests wait for it.
  let refreshing: Promise<WardTokens> | null = null;

  async function renew(organization?: string): Promise<WardTokens> {
    const t = load();
    if (!t) throw new SessionOver("not signed in at ward");
    const next = await renewSession(t, organization);
    // Signed out meanwhile: keep nothing.
    if (load()) save(next);
    return next;
  }

  function refresh(organization?: string): Promise<WardTokens> {
    refreshing = renew(organization).finally(() => {
      refreshing = null;
    });
    return refreshing;
  }

  // bearer is the access token to send, refreshed a minute before it
  // expires. While ward is out of reach, a token still good is used on.
  async function bearer(): Promise<string> {
    const t = load();
    if (!t) throw new SessionOver("not signed in at ward");
    if (!needsRefresh(t, Date.now())) return t.access_token;
    try {
      return (await (refreshing ?? refresh())).access_token;
    } catch (e) {
      if (!(e instanceof SessionOver) && !needsRefresh(t, Date.now(), 0)) return t.access_token;
      throw e;
    }
  }

  // renewed asks ward for a fresh token before the old one is due, as when a
  // service refused it. It fails with SessionOver when ward gives none.
  async function renewed(): Promise<void> {
    await (refreshing ?? refresh());
  }

  // actFor makes the session speak for a ward organization, or for none.
  async function actFor(organization: string): Promise<void> {
    await refreshing?.catch(() => {});
    await refresh(organization);
  }

  // signOutURL is where to send the browser to sign out of ward, if ward
  // says.
  async function signOutURL(): Promise<string | null> {
    const t = load();
    return t && endSession(t);
  }

  return {
    signIn,
    expects,
    finish,
    bearer,
    renewed,
    actFor,
    signOutURL,
    // signedIn says whether the tab holds a session.
    signedIn: () => load() !== null,
    // provider is the ward the tab's session is from, if it holds one.
    provider: (): WardProvider | null => {
      const t = load();
      return t && { issuer: t.issuer, client_id: t.client_id };
    },
    // claims are what the ID token says of whoever signed in, such as their
    // name.
    claims: (): Record<string, unknown> => {
      try {
        return decodeJWT(load()?.id_token ?? "");
      } catch {
        return {};
      }
    },
    // forget drops the tab's ward tokens.
    forget: () => sessionStorage.removeItem(keys.session),
  };
}

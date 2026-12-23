import { lookParams } from "./look.ts";
import { authorizeURL, type Callback, challenge, checkDiscovery, checkIDToken, type Discovery, discoveryURL, endSessionURL, needsRefresh, parseCallback, randomToken, redirectURI, tokenRequest, tokensFrom, type Tokens } from "./oidc.ts";

// Signing in at ward in the browser: the console sends the browser to
// ward's authorization endpoint and, back at the redirect URI with a code,
// trades it at the token endpoint for tokens. They stay in sessionStorage
// for the tab's life, and are refreshed as requests need them.

export interface WardProvider {
  issuer: string;
  client_id: string;
}

type WardTokens = Tokens & WardProvider;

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

function discover(issuer: string): Promise<Discovery> {
  let d = discoveries.get(issuer);
  if (!d) {
    d = fetch(discoveryURL(issuer), { credentials: "omit" })
      .then((res) => {
        if (!res.ok) throw new Error(`ward's discovery document: ${res.status} ${res.statusText}`);
        return res.json();
      })
      .then((doc) => checkDiscovery(doc, issuer));
    d.catch(() => discoveries.delete(issuer));
    discoveries.set(issuer, d);
  }
  return d;
}

async function token(d: Discovery, body: URLSearchParams, earlier?: Tokens): Promise<Tokens> {
  const res = await fetch(d.token_endpoint, { method: "POST", credentials: "omit", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = json.error_description || json.error || `ward's token endpoint: ${res.status}`;
    throw json.error === "invalid_grant" ? new SessionOver(message) : new Error(message);
  }
  return tokensFrom(json, Date.now(), earlier);
}

// callback is the query ward sent the browser back with, if this page
// load is one.
export function callback(): Callback | null {
  return parseCallback(window.location.search);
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
    const d = await discover(p.issuer);
    const pending: Pending = { issuer: p.issuer, client_id: p.client_id, state: randomToken(), nonce: randomToken(), verifier: randomToken(), redirect_uri: redirectURI(window.location), back: window.location.hash };
    sessionStorage.setItem(keys.pending, JSON.stringify(pending));
    window.location.replace(authorizeURL(d, { clientID: p.client_id, redirectURI: pending.redirect_uri, state: pending.state, nonce: pending.nonce, challenge: await challenge(pending.verifier), look: lookParams() }));
  }

  // finish trades the code of a callback for tokens, after checking that it
  // answers the sign-in this tab started, keeps them for the tab, and takes
  // the code out of the address bar.
  async function finish(cb: Callback): Promise<void> {
    const saved = sessionStorage.getItem(keys.pending);
    sessionStorage.removeItem(keys.pending);
    const pending: Pending | null = saved ? JSON.parse(saved) : null;
    window.history.replaceState(null, "", (pending?.redirect_uri ?? redirectURI(window.location)) + (pending?.back ?? ""));
    if (!pending || cb.state !== pending.state) throw new Error("This sign-in was not started in this tab, or has been used already. Sign in again.");
    if ("error" in cb) throw new Error(cb.description ? `${cb.error}: ${cb.description}` : cb.error);
    const d = await discover(pending.issuer);
    const tokens = await token(d, tokenRequest({ clientID: pending.client_id, code: cb.code, redirectURI: pending.redirect_uri, verifier: pending.verifier }));
    if (!tokens.id_token) throw new Error("ward sent no ID token");
    checkIDToken(tokens.id_token, { issuer: pending.issuer, clientID: pending.client_id, nonce: pending.nonce, now: Date.now() });
    save({ ...tokens, issuer: pending.issuer, client_id: pending.client_id });
  }

  // Ward rotates the refresh token, so only one refresh runs at a time,
  // however many requests wait for it.
  let refreshing: Promise<WardTokens> | null = null;

  async function renew(organization?: string): Promise<WardTokens> {
    const t = load();
    if (!t?.refresh_token) throw new SessionOver("the session has no refresh token; sign in again");
    const d = await discover(t.issuer);
    const next = { ...(await token(d, tokenRequest({ clientID: t.client_id, refreshToken: t.refresh_token, organization }), t)), issuer: t.issuer, client_id: t.client_id };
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

  // actFor makes the session speak for a ward organization, or for none.
  async function actFor(organization: string): Promise<void> {
    await refreshing?.catch(() => {});
    await refresh(organization);
  }

  // signOutURL is where to send the browser to sign out of ward, if ward
  // says.
  async function signOutURL(): Promise<string | null> {
    const t = load();
    if (!t) return null;
    try {
      return endSessionURL(await discover(t.issuer), { clientID: t.client_id, idToken: t.id_token, redirectURI: redirectURI(window.location), look: lookParams() });
    } catch {
      return null;
    }
  }

  return {
    signIn,
    finish,
    bearer,
    actFor,
    signOutURL,
    // signedIn says whether the tab holds a session.
    signedIn: () => load() !== null,
    // provider is the ward the tab's session is from, if it holds one.
    provider: (): WardProvider | null => {
      const t = load();
      return t && { issuer: t.issuer, client_id: t.client_id };
    },
    // forget drops the tab's ward tokens.
    forget: () => sessionStorage.removeItem(keys.session),
  };
}

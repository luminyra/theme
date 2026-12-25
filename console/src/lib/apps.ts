import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";

// What ward tells anyone of an app whose ID they have. A console that knows
// apps by their IDs at ward asks ward itself, from the browser, so that a name
// or an icon is set there once and its own server knows nothing of either.

export interface AppProfile {
  app_id: string;
  name: string;
  // icon_url is of the app's icon, 128 pixels wide, or empty without one.
  icon_url: string;
}

// atOnce is how many apps ward tells of in one request.
const atOnce = 50;

const isID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

// profileURLs are the requests that tell of the apps with the IDs, in an
// order of their own. Only an ID as ward makes them is asked about: a service
// may have apps that ward does not know.
export function profileURLs(issuer: string, ids: readonly string[]): string[] {
  const asked = [...new Set(ids.filter((id) => isID.test(id)))].sort();
  return Array.from({ length: Math.ceil(asked.length / atOnce) }, (_, i) => `${issuer.replace(/\/+$/, "")}/oauth2/apps?${new URLSearchParams(asked.slice(i * atOnce, (i + 1) * atOnce).map((id) => ["app_id", id]))}`);
}

// iconSet is the srcset of an icon that ward gave the URL of, in each size it
// has, or nothing for any other image.
export function iconSet(url: string): string | undefined {
  const base = /^(https?:.*\/icon\/[^/]+\/)128\.png$/.exec(url)?.[1];
  return base && [64, 128, 256].map((size) => `${base}${size}.png ${size}w`).join(", ");
}

async function ask(url: string, signal: AbortSignal): Promise<AppProfile[]> {
  const res = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]) });
  if (!res.ok) throw new Error(`ward answered ${res.status}`);
  return (await res.json()).apps ?? [];
}

// appProfilesQuery reads the profiles of apps, by ID. They hold for a minute,
// and are read again after it when a page that shows them opens or the window
// is looked at again.
export function appProfilesQuery(issuer: string | undefined, ids: readonly string[]) {
  const urls = issuer ? profileURLs(issuer, ids) : [];
  return queryOptions({
    queryKey: ["ward-apps", ...urls],
    queryFn: async ({ signal }) => new Map((await Promise.all(urls.map((url) => ask(url, signal)))).flat().map((p) => [p.app_id, p])),
    enabled: urls.length > 0,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
    placeholderData: keepPreviousData,
  });
}

const none: ReadonlyMap<string, AppProfile> = new Map();

// useAppProfiles is what the ward at issuer says of the apps, by ID. It is
// empty until ward has answered, and stays so when ward cannot be reached or
// knows none of them: show what the console knows by itself then, and no error.
export function useAppProfiles(issuer: string | undefined, ids: readonly string[]): ReadonlyMap<string, AppProfile> {
  return useQuery(appProfilesQuery(issuer, ids)).data ?? none;
}

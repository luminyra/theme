import type { QueryClient, UseQueryResult } from "@tanstack/react-query";
import { type AnyRouter, Link, RouterContextProvider, type RouterHistory } from "@tanstack/react-router";
import { CircleCheck, Unplug } from "lucide-react";
import { type ComponentType, createContext, type ReactNode, Suspense, useContext, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "cn";

import { DocumentTitle, OwnProvider, type Product, useProduct } from "./console";
import { EmptyState } from "./empty-state";
import { ErrorAlert } from "./error-alert";
import { type Host, historyUnder, useHost } from "./lib/host";
import { addI18n, type Texts } from "./lib/i18n";
import type { WardProvider } from "./lib/ward";
import { moreLink } from "./overview";
import { Section } from "./section";
import { Skeleton } from "./ui/skeleton";

// A service's console can stand alone or be embedded in bridge, the console of
// all services. This is what the two agree on; README.md, "Embedding a
// console", says how a console comes to have it.

export { HostContext, type Host, type HostRow, type HostRows, useHost, useHostApp } from "./lib/host";

// Connection is how an embedded console reaches its service: the host signed
// the operator in, and knows where the service is.
export interface Connection {
  // server is the service's address, ending in a slash.
  server: string;
  // bearer is the access token to send, fresh; it fails with SessionOver.
  bearer: () => Promise<string>;
  // actFor makes the session speak for one of the operator's organizations in
  // ward, or for none when empty; bearer gives its tokens from then on. It
  // fails, and changes nothing, for an organization that they are not in. It is
  // there only where the service has a session of its own: one that others
  // share is not for a console to switch.
  actFor?: (organization: string) => Promise<void>;
  // ward is where the operator signed in, and to which app.
  ward: WardProvider;
  // expired tells the host that the service refused the token with 401.
  expired: () => void;
}

// AppName is an app a service knows, by its ID in ward.
export interface AppName {
  id: string;
  name: string;
}

// Module is an embedded console, as its package exports it by default from
// ./embed. connect comes first, once; the rest is drawn inside a HostContext.
export interface Module {
  name: string;
  logo?: string;
  connect: (to: Connection) => Promise<void>;
  // View is the whole console, without its frame.
  View: ComponentType;
  // Home is the body of a card on the host's first page: a HomeBody.
  Home: ComponentType;
  // Person is what the service knows of one user of one app: Sections.
  Person?: ComponentType<Person>;
  // apps are those the service serves, for a host that may not ask ward.
  apps?: () => Promise<AppName[]>;
}

export interface Person {
  app: string;
  user: string;
}

// RouterPlace is where a console's router works: a history, and the part of
// the address before its own pages.
export interface RouterPlace {
  history: RouterHistory;
  basepath?: string;
}

// ModuleParts are what defineModule makes a Module of.
export interface ModuleParts {
  product: Product;
  texts: Texts;
  // connect tells the console's API client where to send its requests.
  connect: (to: Connection) => void;
  // client makes the console's query client.
  client: (onExpired: () => void) => QueryClient;
  // router makes the console's router.
  router: (at: RouterPlace) => AnyRouter;
  // Session asks the service who is signed in, by a SessionGate, and hands it
  // to the pages.
  Session: ComponentType<{ children: ReactNode }>;
  // View draws the router's pages, inside the Session.
  View: ComponentType<{ router: AnyRouter }>;
  Home: ComponentType;
  Person?: ComponentType<Person>;
  apps?: () => Promise<AppName[]>;
}

// Where a SessionGate stands says what it shows while it waits.
type Spot = "page" | "home" | "person";
const SpotContext = createContext<Spot>("page");

export function defineModule({ product, texts, connect, client, router, Session, View, Home, Person, apps }: ModuleParts): Module {
  let own: QueryClient | undefined;
  let started: Promise<void> | undefined;

  function Own({ spot, children }: { spot: Spot; children: ReactNode }) {
    if (!own) throw new Error(`connect ${product.name} before it is drawn`);
    return (
      <OwnProvider product={product} i18n={texts.i18n} queryClient={own}>
        <SpotContext value={spot}>{children}</SpotContext>
      </OwnProvider>
    );
  }

  const routerAt = ({ history, base }: Host) => router({ history: historyUnder(history, base), basepath: base });

  // links is the router of the parts beside, whose links lead into the
  // console. It shows no pages, so one does for all of them.
  let links: AnyRouter | undefined;

  // Beside is a part of the console on a page of the host's.
  function Beside({ spot, children }: { spot: Spot; children: ReactNode }) {
    const at = (links ??= routerAt(useHost()!));
    return (
      <Own spot={spot}>
        <RouterContextProvider router={at}>
          <Suspense fallback={<Waiting />}>
            <Session>{children}</Session>
          </Suspense>
        </RouterContextProvider>
      </Own>
    );
  }

  return {
    name: product.name,
    logo: product.logo,
    connect: (to) =>
      (started ??= (() => {
        connect(to);
        own = client(to.expired);
        return addI18n(texts);
      })()),
    View: function ModuleView() {
      // Each time the console is opened its router starts anew: one kept from
      // the last time would first show the page left then.
      const host = useHost()!;
      const [at] = useState(() => routerAt(host));
      return (
        <Own spot="page">
          <Session>
            <View router={at} />
          </Session>
        </Own>
      );
    },
    Home: function ModuleHome() {
      return (
        <Beside spot="home">
          <Home />
        </Beside>
      );
    },
    Person:
      Person &&
      function ModulePerson(person) {
        return (
          <Beside spot="person">
            <Person {...person} />
          </Beside>
        );
      },
    apps,
  };
}

// SessionGate shows children once the service has said who is signed in, and
// until then a placeholder, or why it has not.
export function SessionGate<T>({ query, children }: { query: UseQueryResult<T>; children: (who: T) => ReactNode }) {
  const { t } = useTranslation();
  const { name } = useProduct();
  const spot = useContext(SpotContext);
  if (query.data !== undefined) return children(query.data);
  if (!query.error) return <Waiting />;
  const refused = (query.error as { status?: unknown }).status === 403;
  const said = refused ? t("embed.refused", { name }) : t("embed.failed", { name, reason: query.error.message });
  if (spot !== "page") return <ErrorAlert error={said} className={spot === "home" ? "m-4 w-auto sm:m-5" : undefined} />;
  return (
    <>
      <h1 className="sr-only">{name}</h1>
      <DocumentTitle>{name}</DocumentTitle>
      <ErrorAlert error={said} />
    </>
  );
}

// Waiting stands in for a part of a console that is on its way.
function Waiting() {
  const { t } = useTranslation();
  const { name } = useProduct();
  const spot = useContext(SpotContext);
  if (spot === "home") return <HomeBody loading figures={[]} count={0} done="" />;
  return (
    <div role="status" aria-label={t("common.loading")} className="flex flex-col gap-5">
      {spot === "page" && <h1 className="sr-only">{name}</h1>}
      {spot === "page" && <Skeleton className="h-9 w-40" />}
      <Skeleton className="h-36 rounded-xl" />
      {spot === "page" && <Skeleton className="h-72 rounded-xl" />}
    </div>
  );
}

// Unserved is what a page, or a card, shows when the app picked in the host is none of the
// service's.
export function Unserved() {
  const { t } = useTranslation();
  const { name } = useProduct();
  const title = t("embed.unserved", { name });
  if (useContext(SpotContext) !== "page") return <p className="px-4 py-4 text-sm text-pretty text-muted-foreground sm:px-5">{title}</p>;
  return (
    <Section title={title}>
      <h1 className="sr-only">{title}</h1>
      <DocumentTitle>{title}</DocumentTitle>
      <EmptyState icon={Unplug}>{t("embed.unservedHint", { name })}</EmptyState>
    </Section>
  );
}

// HomeFigure is one of a few figures on a console's card.
export interface HomeFigure {
  label: string;
  value: ReactNode;
  tone?: "warn" | "bad";
}

// HomeBody fills a console's card on the host's first page: up to three
// figures and, under them, what waits for somebody, as Todos, or done, a line
// that says that nothing does. It shows four of them, so that no card pushes the
// others off the page, and leads to the console for the rest.
export function HomeBody({ figures, count, done, loading, error, children }: { figures: HomeFigure[]; count: number; done: string; loading?: boolean; error?: Error | null; children?: ReactNode }) {
  const { t } = useTranslation();
  if (error) return <ErrorAlert error={error} className="m-4 w-auto sm:m-5" />;
  if (loading) {
    return (
      <div role="status" aria-label={t("common.loading")} className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex gap-6">
          <Skeleton className="h-11 flex-1" />
          <Skeleton className="h-11 flex-1" />
          <Skeleton className="h-11 flex-1" />
        </div>
        <Skeleton className="h-4 w-2/3" />
      </div>
    );
  }
  return (
    <>
      <dl className="grid auto-cols-fr grid-flow-col gap-4 px-4 pt-3.5 pb-3 sm:px-5">
        {figures.map((f) => (
          <div key={f.label} className="flex min-w-0 flex-col">
            <dt className="truncate text-xs text-muted-foreground">{f.label}</dt>
            <dd className={cn("truncate text-xl leading-8 font-semibold tabular-nums", f.tone === "warn" && "text-warning", f.tone === "bad" && "text-destructive")}>{f.value}</dd>
          </div>
        ))}
      </dl>
      {count > 0 ? (
        <div className="group/waiting flex flex-1 flex-col border-t">
          <ul className="@container/todos divide-y [&>li:nth-child(n+5)]:hidden">{children}</ul>
          <Link to="/" className={cn(moreLink, "hidden self-start px-4 py-3 group-has-[li:nth-child(5)]/waiting:block sm:px-5")}>{t("embed.all")}</Link>
        </div>
      ) : (
        <p className="flex flex-1 items-center gap-2.5 border-t px-4 py-3.5 text-sm text-muted-foreground sm:px-5">
          <CircleCheck className="size-4.5 shrink-0 text-success" aria-hidden="true" />
          {done}
        </p>
      )}
    </>
  );
}

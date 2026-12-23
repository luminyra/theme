import { BarList } from "@luminyra/console/charts/bar-list";
import { Donut } from "@luminyra/console/charts/donut";
import { Metric } from "@luminyra/console/charts/metric";
import { StateBar } from "@luminyra/console/charts/state-bar";
import { TimeChart } from "@luminyra/console/charts/time-chart";
import { EntityIcon, type EntityKind } from "@luminyra/console/entity-icon";
import { Facts } from "@luminyra/console/facts";
import { FlowEmpty } from "@luminyra/console/flow-empty";
import { FlowGraph, FlowKey, type FlowLink, type FlowNode } from "@luminyra/console/flow-graph";
import { color } from "@luminyra/console/lib/chart-colors";
import { shortDay } from "@luminyra/console/lib/format";
import { PageHeader } from "@luminyra/console/page-header";
import { Figures, Section } from "@luminyra/console/section";
import { Button } from "@luminyra/console/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@luminyra/console/ui/table";
import { CircleDollarSign, Clock, Package, Plus, TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";

const shops = ["north.example", "south.example"];
const houses = ["oak", "pine", "elm"];
const ways: { shop: string; path: string; house: string; orders: number }[] = [
  { shop: "north.example", path: "/orders", house: "oak", orders: 420 },
  { shop: "north.example", path: "/samples/by-post/to-schools", house: "pine", orders: 60 },
  { shop: "south.example", path: "/orders/south", house: "pine", orders: 210 },
  { shop: "south.example", path: "/returns", house: "elm", orders: 35 },
];
const days = Array.from({ length: 21 }, (_, i) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10));
const count = (v: number) => v.toLocaleString("en");
const perDay = days.map((x, i) => ({ x, oak: 20 + ((i * 7) % 11), pine: 12 + ((i * 5) % 7), elm: (i * 3) % 4 }));
const kinds: EntityKind[] = ["host", "route", "cluster", "endpoint", "gateway", "policy", "limit", "credential", "application", "project", "member", "provider", "model", "event", "template", "channel", "flag", "rule", "segment", "value", "order", "payment", "result"];

// Charts shows the parts that draw data: each with real sizes, a gap or two
// and something wrong.
export function Charts() {
  const { t } = useTranslation();
  const total = perDay.map((d) => d.oak + d.pine + d.elm);
  const at = (i: number, v: string) => `${shortDay(days[i])}: ${v}`;
  const nodes: FlowNode[] = [
    ...shops.map((s): FlowNode => ({ id: s, column: 0, label: s, sub: count(ways.filter((w) => w.shop === s).reduce((n, w) => n + w.orders, 0)), icon: <EntityIcon kind="host" /> })),
    ...ways.map((w): FlowNode => ({ id: w.path, column: 1, label: w.path, icon: <EntityIcon kind="route" />, sub: count(w.orders), ...(w.house === "pine" && w.orders > 100 ? { tone: "warn", state: t("charts.held") } : {}) })),
    ...houses.map((h, i): FlowNode => ({ id: h, column: 2, label: h, sub: count(ways.filter((w) => w.house === h).reduce((n, w) => n + w.orders, 0)), icon: <EntityIcon kind="cluster" color={color(i)} />, ...(h === "elm" ? { tone: "bad", state: t("charts.closed") } : {}) })),
  ];
  const links: FlowLink[] = ways.flatMap((w): FlowLink[] => [
    { from: w.shop, to: w.path, value: w.orders, color: color(houses.indexOf(w.house)) },
    { from: w.path, to: w.house, value: w.orders, color: color(houses.indexOf(w.house)), tone: w.house === "elm" ? "bad" : "ok" },
  ]);
  return (
    <>
      <PageHeader title={t("nav.pages.charts")} description={t("charts.hint")} />
      <div className="flex flex-col gap-5">
        <Figures>
          <Metric icon={Package} label={t("charts.orders")} value="725" change={{ now: 725, before: 640, good: "up", days: 21 }} trend={{ values: total, label: (i) => at(i, count(total[i])) }} />
          <Metric icon={TriangleAlert} label={t("charts.late")} value="6%" tone="alert" change={{ now: 0.06, before: 0.02, good: "down", days: 21, points: true }} trend={{ values: perDay.map((d) => d.elm), label: (i) => at(i, count(perDay[i].elm)) }} />
          <Metric icon={CircleDollarSign} label={t("charts.cost")} value="$1,204" change={{ now: 1204, before: undefined, good: "none", days: 21 }} />
          <Metric icon={Clock} label={t("charts.days")} value="" loading />
        </Figures>
        <Section flush title={t("charts.flowTitle")}>
          <FlowGraph
            label={t("charts.flow")}
            columns={[{ title: t("charts.shops") }, { title: t("charts.routes") }, { title: t("charts.houses") }]}
            nodes={nodes}
            links={links}
            search={t("charts.search")}
            filters={[{ id: "problems", label: t("charts.problems"), icon: <TriangleAlert />, test: (n) => n.tone === "bad" }]}
            detail={(n) => <Facts align="end" items={[[t("charts.orders"), n.sub], !!n.state && [t("demo.state"), n.state]]} />}
            table={(kept) => (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-5">{t("charts.from")}</TableHead>
                    <TableHead>{t("charts.to")}</TableHead>
                    <TableHead className="pr-5 text-right">{t("charts.orders")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ways.filter((w) => kept.has(w.path)).map((w) => (
                    <TableRow key={w.path}>
                      <TableCell className="pl-5">{w.path}</TableCell>
                      <TableCell>{w.house}</TableCell>
                      <TableCell className="pr-5 text-right">{count(w.orders)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            legend={
              <>
                <FlowKey color={color(0)} width={5}>{t("charts.legend")}</FlowKey>
                <FlowKey color="var(--destructive)" dashed>{t("charts.broken")}</FlowKey>
              </>
            }
          />
        </Section>
        <div className="grid gap-5 lg:grid-cols-2">
          <Section title={t("charts.days")}>
            <TimeChart kind="bar" data={perDay} series={houses.map((h, i) => ({ key: h, label: h, color: color(i) }))} format={count} />
          </Section>
          <Section title={t("charts.share")}>
            <Donut total={t("charts.orders")} format={count} slices={houses.map((h, i) => ({ key: h, label: h, color: color(i), value: ways.filter((w) => w.house === h).reduce((n, w) => n + w.orders, 0) }))} />
          </Section>
          <Section title={t("charts.rank")}>
            <BarList label={t("charts.rank")} format={count} items={[...ways].sort((a, b) => b.orders - a.orders).map((w) => ({ key: w.path, name: w.path, label: w.path, value: w.orders, note: w.house, icon: <EntityIcon kind="route" />, onOpen: () => {} }))} />
          </Section>
          <Section title={t("charts.standing")}>
            <StateBar label={t("charts.houses")} parts={[{ key: "ok", label: t("charts.open"), count: 7, tone: "ok", onOpen: () => {} }, { key: "warn", label: t("charts.held"), count: 2, tone: "warn", onOpen: () => {} }, { key: "bad", label: t("charts.closed"), count: 1, tone: "bad" }]}>
              <h3 className="text-sm font-medium">{t("charts.houses")}</h3>
            </StateBar>
            <h3 className="text-sm font-medium">{t("charts.kinds")}</h3>
            <div className="flex flex-wrap gap-2">
              {kinds.map((k, i) => (
                <EntityIcon key={k} kind={k} color={i % 3 ? undefined : color(i / 3)} />
              ))}
            </div>
          </Section>
        </div>
        <Section title={t("charts.emptyTitle")}>
          <FlowEmpty columns={[{ title: t("charts.shops"), kind: "host" }, { title: t("charts.routes"), kind: "route" }, { title: t("charts.houses"), kind: "cluster" }]} action={<Button size="sm"><Plus />{t("demo.add")}</Button>}>
            {t("charts.emptyFlow")}
          </FlowEmpty>
        </Section>
      </div>
    </>
  );
}

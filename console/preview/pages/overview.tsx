import { Facts } from "@luminyra/console/facts";
import { Count, Counts, moreLink, overviewColumns, Picture, Todo, Todos } from "@luminyra/console/overview";
import { PageHeader } from "@luminyra/console/page-header";
import { Figure, Figures, List, ListItem, Section } from "@luminyra/console/section";
import { Button } from "@luminyra/console/ui/button";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@luminyra/console/ui/chart";
import { Link } from "@tanstack/react-router";
import { ArrowRight, CircleAlert, CircleCheck, Clock, Table2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Bar, BarChart, XAxis } from "recharts";

import { items } from "../data";

// Overview is what every console opens with: its figures in a line under the
// title, what needs doing, the product's own list, and beside them the
// product's drawing, small, with what else belongs there.
export function Overview() {
  const { t } = useTranslation();
  const config = { count: { label: t("demo.count"), color: "var(--primary)" } } satisfies ChartConfig;
  const failed = items.filter((i) => i.state === "failed");
  return (
    <>
      <PageHeader
        title={t("nav.pages.overview")}
        description={
          <Counts>
            <Count label={t("demo.items")}>{items.length}</Count>
            <Count label={t("demo.running")}>6</Count>
            <Count label={t("demo.failed")} tone="bad">{failed.length}</Count>
          </Counts>
        }
        actions={<Button nativeButton={false} render={<Link to="/lists" />}>{t("nav.pages.lists")}<ArrowRight /></Button>}
      />
      <div className={overviewColumns}>
        <div>
          <Todos title={t("demo.waiting")} count={failed.length} done={t("demo.nothing")}>
            {failed.map((i) => (
              <Todo key={i.name} tone="bad" title={i.name} action={<Link to="/lists/$name" params={{ name: i.name }} className={moreLink}>{t("common.edit")}</Link>}>
                {t("demo.error")}
              </Todo>
            ))}
          </Todos>
          <Section flush title={t("demo.items")}>
            <List>
              {items.slice(0, 5).map((i) => (
                <ListItem key={i.name}>
                  <span>{i.name}</span>
                  <span className="text-muted-foreground tabular-nums">{i.count}</span>
                </ListItem>
              ))}
            </List>
          </Section>
        </div>
        <div>
          <Section title="console">
            <div className="flex items-center gap-3">
              <Picture />
              <p className="text-xs text-pretty text-muted-foreground">{t("demo.hello")}</p>
            </div>
          </Section>
        </div>
      </div>
      <Figures className="my-5">
        <Figure label={t("demo.items")} value={items.length} sub={t("demo.since")} icon={Table2} />
        <Figure label={t("demo.running")} value={6} sub={t("demo.since")} icon={CircleCheck} />
        <Figure label={t("demo.waiting")} value={3} loading icon={Clock} />
        <Figure label={t("demo.failed")} value={3} tone="alert" icon={CircleAlert} />
      </Figures>
      <div className="grid gap-5 lg:grid-cols-2">
        <Section title={t("demo.count")} description={t("demo.since")}>
          <ChartContainer config={config} className="aspect-auto h-48 w-full">
            <BarChart data={items} accessibilityLayer>
              <XAxis dataKey="name" tickLine={false} axisLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="count" fill="var(--color-count)" radius={4} isAnimationActive={false} />
            </BarChart>
          </ChartContainer>
        </Section>
        <Section title={t("demo.facts")}>
          <Facts align="end" items={items.slice(0, 4).map((i) => [i.name, i.count])} />
        </Section>
      </div>
    </>
  );
}

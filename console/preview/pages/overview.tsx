import { DocumentTitle } from "@luminyra/console/console";
import { Facts } from "@luminyra/console/facts";
import { Figure, Figures, Section } from "@luminyra/console/section";
import { Button } from "@luminyra/console/ui/button";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@luminyra/console/ui/chart";
import { Link } from "@tanstack/react-router";
import { ArrowRight, CircleAlert, CircleCheck, Clock, Table2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Bar, BarChart, XAxis } from "recharts";

import { items } from "../data";

// Overview opens with the product's own ticket: a page of a console is free
// to draw one with the ticket classes of @luminyra/theme.
export function Overview() {
  const { t } = useTranslation();
  const config = { count: { label: t("demo.count"), color: "var(--primary)" } } satisfies ChartConfig;
  return (
    <>
      <DocumentTitle>{t("nav.pages.overview")}</DocumentTitle>
      <section className="ticket mb-6 grid overflow-hidden rounded-3xl bg-ticket [--notch:12px] [--stub:calc(100%-20rem)] max-lg:mask-none lg:grid-cols-[1fr_20rem]">
        <div className="flex flex-col items-start p-6 sm:p-10">
          <h1 className="text-title">{t("nav.pages.overview")}</h1>
          <p className="mt-1 text-muted-foreground">{t("demo.hello")}</p>
          <Button className="mt-6" nativeButton={false} render={<Link to="/lists" />}>
            {t("nav.pages.lists")}
            <ArrowRight />
          </Button>
        </div>
        <div className="drawing hidden items-center border-l-2 border-dashed border-background lg:grid">
          <img src="./cover.webp" alt="" width={640} height={480} className="w-full" />
        </div>
      </section>
      <Figures className="mb-6">
        <Figure label={t("demo.items")} value={items.length} sub={t("demo.since")} icon={Table2} />
        <Figure label={t("demo.running")} value={6} sub={t("demo.since")} icon={CircleCheck} />
        <Figure label={t("demo.waiting")} value={3} loading icon={Clock} />
        <Figure label={t("demo.failed")} value={3} tone="alert" icon={CircleAlert} />
      </Figures>
      <div className="grid gap-6 lg:grid-cols-2">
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

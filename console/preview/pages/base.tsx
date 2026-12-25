import { AccentPicker } from "@luminyra/console/accent-picker";
import { AppMark } from "@luminyra/console/app-mark";
import { MemberAvatar } from "@luminyra/console/member-avatar";
import { PageHeader } from "@luminyra/console/page-header";
import { Row, Section, Settings } from "@luminyra/console/section";
import { Segmented } from "@luminyra/console/segmented";
import { Badge } from "@luminyra/console/ui/badge";
import { Button } from "@luminyra/console/ui/button";
import { Calendar } from "@luminyra/console/ui/calendar";
import { Spinner } from "@luminyra/console/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@luminyra/console/ui/tabs";
import { Clip } from "@luminyra/console/when";
import { useState } from "react";
import { enUS, zhCN } from "react-day-picker/locale";
import { useTranslation } from "react-i18next";

// An icon to look at; a test names its own in the address.
const icon =
  new URLSearchParams(window.location.search).get("icon") ??
  `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#1f6feb"/><path d="M18 24h28l-3 24H21z M25 24a7 7 0 0 1 14 0" fill="none" stroke="#fff" stroke-width="4"/></svg>')}`;
const marks = { withIcon: icon, withoutIcon: undefined, lostIcon: "data:image/png;base64,AAAA" };

export function Base() {
  const { t, i18n } = useTranslation();
  const [view, setView] = useState("all");
  const [day, setDay] = useState<Date | undefined>(new Date(2026, 0, 15));
  return (
    <>
      <PageHeader title={t("nav.pages.base")} badges={<Badge variant="outline">v0.1.0</Badge>} />
      <div className="flex flex-col gap-6">
        <Section title={t("demo.buttons")}>
          <div className="flex flex-wrap items-center gap-2">
            {(["default", "outline", "secondary", "ghost", "danger"] as const).map((v) => (
              <Button key={v} variant={v}>
                {v}
              </Button>
            ))}
            <Button disabled>
              <Spinner />
              disabled
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(["default", "outline", "success", "warning", "destructive"] as const).map((v) => (
              <Badge key={v} variant={v}>
                {v}
              </Badge>
            ))}
          </div>
        </Section>
        <Settings>
          <Row title={t("demo.accents")} description={t("demo.settingsHint")}>
            <AccentPicker />
          </Row>
          <Row title={t("demo.apps")} description={t("demo.appsHint")}>
            <div className="flex flex-col gap-3">
              {(["withIcon", "withoutIcon", "lostIcon"] as const).map((kind) => (
                <div key={kind} data-testid={kind} className="flex items-center gap-3">
                  {(["lg", "md", "sm", "xs"] as const).map((size) => (
                    <AppMark key={size} id="01a2a202-0000-7000-8000-000000000001" name="Shop" icon={marks[kind]} size={size} />
                  ))}
                  <span className="text-sm text-muted-foreground">{t(`demo.${kind}`)}</span>
                </div>
              ))}
            </div>
          </Row>
          <Row title={t("demo.avatars")}>
            <div className="flex gap-2">
              {["Ada Example", "李示例", "Bob Sample"].map((n) => (
                <MemberAvatar key={n} name={n} />
              ))}
            </div>
            <Clip>a-very-long-name-that-is-cut-short-in-a-table.example.com</Clip>
          </Row>
        </Settings>
        <div className="grid gap-6 lg:grid-cols-2">
          <Section title={t("demo.tabs")}>
            <Segmented label={t("demo.state")} value={view} onChange={setView} items={(["all", "running", "failed"] as const).map((v) => ({ value: v, label: t(`demo.${v}`) }))} />
            <Tabs defaultValue="running">
              <TabsList>
                <TabsTrigger value="running">{t("demo.running")}</TabsTrigger>
                <TabsTrigger value="failed">{t("demo.failed")}</TabsTrigger>
              </TabsList>
              <TabsContent value="running">{t("demo.running")}</TabsContent>
              <TabsContent value="failed">{t("demo.failed")}</TabsContent>
            </Tabs>
          </Section>
          <Section title={t("demo.calendar")}>
            <Calendar mode="single" locale={i18n.resolvedLanguage === "zh" ? zhCN : enUS} selected={day} onSelect={setDay} defaultMonth={day} />
          </Section>
        </div>
      </div>
    </>
  );
}

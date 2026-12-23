import { AccentPicker } from "@luminyra/console/accent-picker";
import { MemberAvatar } from "@luminyra/console/member-avatar";
import { PageHeader } from "@luminyra/console/page-header";
import { Aside, Row, Section, Settings } from "@luminyra/console/section";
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
          <Row title={t("demo.avatars")} aside={<Aside title={t("demo.note")}>{t("demo.hello")}</Aside>}>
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

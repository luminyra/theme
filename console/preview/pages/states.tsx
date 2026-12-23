import { Booting } from "@luminyra/console/booting";
import { StatusPill } from "@luminyra/console/cells";
import { DetailHeaderSkeleton } from "@luminyra/console/detail-header";
import { EmptyState } from "@luminyra/console/empty-state";
import { ErrorAlert } from "@luminyra/console/error-alert";
import { PageHeader } from "@luminyra/console/page-header";
import { Section } from "@luminyra/console/section";
import { Button } from "@luminyra/console/ui/button";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

export function States() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader
        title={t("nav.pages.states")}
        description={t("demo.hello")}
        actions={
          <>
            <Button variant="outline" nativeButton={false} render={<Link to="/loading" />}>
              {t("demo.loadingDetail")}
            </Button>
            <Button variant="outline" nativeButton={false} render={<Link to="/booting" />}>
              {t("demo.booting")}
            </Button>
          </>
        }
      />
      <div className="flex flex-col gap-6">
        <Section title={t("demo.tones")}>
          <div className="flex flex-wrap gap-2">
            {(["ok", "warn", "bad", "off", "info"] as const).map((tone) => (
              <StatusPill key={tone} tone={tone} pulse={tone === "info"}>
                {tone}
              </StatusPill>
            ))}
          </div>
          <ErrorAlert error={t("demo.error")} />
          <EmptyState>{t("demo.nothing")}</EmptyState>
        </Section>
      </div>
    </>
  );
}

// Boot is a whole page, before there is a shell.
export function Boot() {
  return <Booting />;
}

// Loading is a detail page before its record arrives: the name from the
// address already heads it.
export function Loading() {
  return <DetailHeaderSkeleton name="alder" />;
}

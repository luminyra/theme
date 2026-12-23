import { StatusPill } from "@luminyra/console/cells";
import { DetailHeader } from "@luminyra/console/detail-header";
import { Copyable, Facts } from "@luminyra/console/facts";
import { time } from "@luminyra/console/lib/format";
import { NotFound } from "@luminyra/console/not-found";
import { RowMenu } from "@luminyra/console/row-menu";
import { Section } from "@luminyra/console/section";
import { getRouteApi } from "@tanstack/react-router";
import { Table2 } from "lucide-react";
import { useTranslation } from "react-i18next";

import { items, tones } from "../data";

const route = getRouteApi("/shell/lists/$name");

export function Detail() {
  const { t } = useTranslation();
  const { name } = route.useParams();
  const i = items.find((x) => x.name === name);
  if (!i) return <NotFound />;
  return (
    <>
      <DetailHeader
        name={i.name}
        icon={Table2}
        status={<StatusPill tone={tones[i.state]}>{t(`demo.${i.state}`)}</StatusPill>}
        description={i.kind}
        actions={<RowMenu size="default" name={i.name} onEdit={() => {}} danger={{ label: t("common.delete"), icon: null, confirm: t("demo.removeHint"), onSelect: async () => {} }} />}
        label={t("demo.facts")}
        facts={[
          [t("demo.count"), i.count],
          [t("demo.updated"), time(i.updated)],
          [t("demo.owner"), "Ada Example"],
          [t("demo.address"), <Copyable value={`https://${i.name}.example.com`} />],
          [t("demo.note"), null],
        ]}
      />
      <Section title={t("demo.facts")} description={t("demo.hello")}>
        <Facts
          items={[
            [t("demo.name"), i.name],
            [t("demo.address"), <Copyable value={`https://${i.name}.example.com`} />],
          ]}
        />
      </Section>
    </>
  );
}

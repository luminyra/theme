import { StatusPill, TitleCell } from "@luminyra/console/cells";
import { DataTableColumnHeader } from "@luminyra/console/data-table/column-header";
import { DataTable } from "@luminyra/console/data-table/data-table";
import { columns } from "@luminyra/console/lib/table";
import { PageHeader } from "@luminyra/console/page-header";
import { RowMenu } from "@luminyra/console/row-menu";
import { Tags } from "@luminyra/console/tags";
import { Button } from "@luminyra/console/ui/button";
import { Card } from "@luminyra/console/ui/card";
import { When } from "@luminyra/console/when";
import { Link } from "@tanstack/react-router";
import { Copy, Table2 } from "lucide-react";
import { useTranslation } from "react-i18next";

import { type Item, items, tones } from "../data";
import { AddItem } from "./forms";

export function Lists() {
  const { t } = useTranslation();
  const col = columns<Item>();
  const cols = col.columns([
    col.accessor("name", {
      header: ({ column }) => <DataTableColumnHeader column={column} title={t("demo.name")} />,
      cell: ({ row: { original: i } }) => (
        <TitleCell
          icon={Table2}
          title={
            <Link to="/lists/$name" params={{ name: i.name }} className="text-link">
              {i.name}
            </Link>
          }
          sub={i.kind}
        />
      ),
    }),
    col.accessor("state", { header: t("demo.state"), meta: { aside: true }, cell: ({ getValue }) => <StatusPill tone={tones[getValue()]}>{t(`demo.${getValue()}`)}</StatusPill> }),
    col.accessor("tags", { header: t("demo.tags"), enableSorting: false, cell: ({ getValue }) => <Tags items={getValue()} /> }),
    col.accessor("count", { header: ({ column }) => <DataTableColumnHeader column={column} title={t("demo.count")} />, meta: { align: "right" } }),
    col.accessor("updated", { header: t("demo.updated"), cell: ({ getValue }) => <When value={getValue()} ago /> }),
    col.display({
      id: "actions",
      cell: ({ row: { original: i } }) => (
        <RowMenu name={i.name} onEdit={() => {}} actions={[{ label: t("common.copy"), icon: <Copy />, onSelect: () => {} }]} danger={{ label: t("common.delete"), icon: null, confirm: t("demo.removeHint"), onSelect: async () => {} }} />
      ),
    }),
  ]);
  return (
    <>
      <PageHeader title={t("nav.pages.lists")} description={t("demo.listsHint")} actions={<AddItem />} />
      <Card className="gap-0 py-0">
        <DataTable
          columns={cols}
          rowId={(i) => i.name}
          data={items}
          pageSize={6}
          search={t("common.search")}
          selectable={() => true}
          bulk={(rows, clear) => (
            <Button size="sm" variant="outline" onClick={clear}>
              {t("common.delete")} ({rows.length})
            </Button>
          )}
        />
      </Card>
      {(
        [
          ["errorList", { error: new Error(t("demo.error")) }],
          ["emptyList", { data: [], empty: t("demo.nothing") }],
          ["loadingList", { loading: true }],
        ] as const
      ).map(([title, props]) => (
        <section key={title} aria-label={t(`demo.${title}`)} className="mt-8">
          <h2 className="mb-3 text-section">{t(`demo.${title}`)}</h2>
          <Card className="gap-0 py-0">
            <DataTable columns={cols} rowId={(i) => i.name} {...props} data={"data" in props ? [] : undefined} />
          </Card>
        </section>
      ))}
    </>
  );
}

import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { DocumentTitle } from "./console";
import { Button } from "./ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "./ui/empty";

// NotFound is what an address without a page shows.
export function NotFound() {
  const { t } = useTranslation();
  return (
    <Empty className="mt-16">
      <DocumentTitle>{t("notFound.title")}</DocumentTitle>
      <EmptyHeader>
        <h1 className="sr-only">{t("notFound.title")}</h1>
        <EmptyTitle aria-hidden="true" className="ticket mb-3 grid h-20 w-48 place-items-center overflow-hidden rounded-xl bg-ticket pr-14 text-4xl font-semibold [--notch:7px] [--stub:8.5rem]">404</EmptyTitle>
        <EmptyDescription>{t("notFound.description")}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button nativeButton={false} render={<Link to="/" />}>
          {t("notFound.home")}
        </Button>
      </EmptyContent>
    </Empty>
  );
}

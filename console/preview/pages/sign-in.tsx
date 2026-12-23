import { entryButton, entryOther, EntryPage } from "@luminyra/console/entry-page";
import { Button } from "@luminyra/console/ui/button";
import { useNavigate } from "@tanstack/react-router";
import { LogIn } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function SignIn() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [failed, setFailed] = useState(true);
  return (
    <EntryPage title={t("demo.signIn")} hint={t("demo.signInHint")} error={failed ? t("demo.signInError") : undefined} pitch={t("demo.pitch")}>
      <Button className={entryButton} onClick={() => setFailed(!failed)}>
        <LogIn />
        {t("demo.signIn")}
      </Button>
      <Button variant="outline" className={entryOther} onClick={() => void navigate({ to: "/" })}>
        {t("demo.back")}
      </Button>
    </EntryPage>
  );
}

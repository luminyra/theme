import { passButton, passOther, PassPage } from "@luminyra/console/pass-page";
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
    <PassPage title={t("demo.signIn")} hint={t("demo.signInHint")} error={failed ? t("demo.signInError") : undefined} pitch={t("demo.pitch")}>
      <Button className={passButton} onClick={() => setFailed(!failed)}>
        <LogIn />
        {t("demo.signIn")}
      </Button>
      <Button variant="outline" className={passOther} onClick={() => void navigate({ to: "/" })}>
        {t("demo.back")}
      </Button>
    </PassPage>
  );
}

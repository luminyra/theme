import { type ReactNode, useState } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { ConfirmDialog } from "./confirm-dialog";
import { ErrorAlert } from "./error-alert";
import { useAction } from "./lib/use-action";
import { Row } from "./section";
import { Button } from "./ui/button";
import { FieldGroup } from "./ui/field";
import { Spinner } from "./ui/spinner";

// FormSection is a row of settings saved together. Its form takes its
// values from the server, so that it follows them once they are saved, and
// offers to save once something changed. ask has the user confirm values that
// may do harm, by returning what the question is.
export function FormSection<T extends FieldValues, R>({ form, title, description, aside, ask, onSubmit, children }: { form: UseFormReturn<T, unknown, R>; title: string; description?: ReactNode; aside?: ReactNode; ask?: (values: R) => { description: string; confirmLabel: string } | undefined; onSubmit: (values: R) => Promise<unknown>; children: ReactNode }) {
  const { t } = useTranslation();
  const submit = useAction({ mutationFn: onSubmit, meta: { inline: true }, onSuccess: () => toast.success(t("common.saved")) });
  const [asked, setAsked] = useState<{ values: R; description: string; confirmLabel: string } | null>(null);
  const save = (values: R) => {
    const question = ask?.(values);
    if (question) setAsked({ values, ...question });
    else submit.mutate(values);
  };
  const dirty = form.formState.isDirty;
  return (
    <Row title={title} description={description} aside={aside}>
      <form noValidate onSubmit={form.handleSubmit(save)} className="flex flex-col gap-5">
        <FieldGroup className="gap-5">{children}</FieldGroup>
        <ErrorAlert error={submit.error} />
        {dirty && (
          <div className="flex items-center gap-2">
            <Button type="submit" disabled={submit.isPending}>
              {submit.isPending && <Spinner />}
              {t("common.save")}
            </Button>
            <Button type="button" variant="ghost" onClick={() => { form.reset(); submit.reset(); }}>
              {t("common.discard")}
            </Button>
          </div>
        )}
      </form>
      {asked && <ConfirmDialog open onOpenChange={(open) => !open && setAsked(null)} description={asked.description} confirmLabel={asked.confirmLabel} onConfirm={() => onSubmit(asked.values)} done={t("common.saved")} />}
    </Row>
  );
}

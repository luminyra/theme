import { zodResolver } from "@hookform/resolvers/zod";
import { CheckList } from "@luminyra/console/check-list";
import { ComboboxDropdown } from "@luminyra/console/combobox-dropdown";
import { ConfirmDialog } from "@luminyra/console/confirm-dialog";
import { DatePicker, DateRangePicker, DateTimePicker } from "@luminyra/console/date-picker";
import { Facts } from "@luminyra/console/facts";
import { FormDialog } from "@luminyra/console/form-dialog";
import { FormField } from "@luminyra/console/form-field";
import { FormSection } from "@luminyra/console/form-section";
import { toDay } from "@luminyra/console/lib/days";
import { PageHeader } from "@luminyra/console/page-header";
import { Row } from "@luminyra/console/section";
import { SecretDialog } from "@luminyra/console/secret-dialog";
import { SelectDropdown } from "@luminyra/console/select-dropdown";
import { TagInput } from "@luminyra/console/tag-input";
import { Button } from "@luminyra/console/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@luminyra/console/ui/field";
import { Input } from "@luminyra/console/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@luminyra/console/ui/input-group";
import { Spinner } from "@luminyra/console/ui/spinner";
import { Switch } from "@luminyra/console/ui/switch";
import { Textarea } from "@luminyra/console/ui/textarea";
import { KeyRound, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";

import { items } from "../data";

const schema = z.object({ name: z.string().min(1), kind: z.string(), owner: z.string(), tags: z.string(), expires: z.string(), note: z.string().max(200), on: z.boolean(), states: z.array(z.string()) });
const blank = { name: "", kind: "service", owner: "", tags: "eu, daily", expires: "", note: "", on: true, states: ["running"] };
// send stands in for a request; the browser test counts its marks.
const send = async (ms: number) => {
  performance.mark("sent");
  await new Promise((r) => setTimeout(r, ms));
};
const wait = () => send(400);

export function AddItem() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const form = useForm({ resolver: zodResolver(schema), defaultValues: blank });
  return (
    <FormDialog
      form={form}
      trigger={
        <Button>
          <Plus />
          {t("demo.add")}
        </Button>
      }
      open={open}
      onOpenChange={(next) => {
        if (next) form.reset(blank);
        setOpen(next);
      }}
      title={t("demo.add")}
      description={t("demo.addHint")}
      onSubmit={wait}
    >
      <Fields form={form} />
    </FormDialog>
  );
}

function Fields({ form: { control } }: { form: ReturnType<typeof useForm<typeof blank, unknown, z.output<typeof schema>>> }) {
  const { t } = useTranslation();
  return (
    <>
      <FormField control={control} name="name" label={t("demo.name")}>
        {(field) => <Input {...field} />}
      </FormField>
      <FormField control={control} name="kind" label={t("demo.kind")}>
        {(field) => <SelectDropdown {...field} items={["service", "worker"].map((v) => ({ value: v, label: v }))} />}
      </FormField>
      <FormField control={control} name="owner" label={t("demo.owner")} description={t("demo.pick")}>
        {({ id, value, onChange }) => <ComboboxDropdown id={id} value={value} onChange={onChange} items={items.map((i) => ({ value: i.name, label: i.name, detail: i.kind }))} />}
      </FormField>
      <FormField control={control} name="tags" label={t("demo.tags")}>
        {({ id, value, onChange }) => <TagInput id={id} value={value} onChange={onChange} suggestions={[{ value: "us" }, { value: "weekly" }]} />}
      </FormField>
      <FormField control={control} name="expires" label={t("demo.expires")}>
        {(field) => <DatePicker {...field} min={toDay(new Date())} clearable />}
      </FormField>
    </>
  );
}

export function Forms() {
  const { t } = useTranslation();
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { ...blank, name: "alder" } });
  const [secret, setSecret] = useState<string | null>(null);
  return (
    <>
      <PageHeader
        title={t("nav.pages.forms")}
        description={t("demo.formsHint")}
        actions={
          <>
            <Button variant="outline" onClick={() => setSecret("example-secret-0123456789")}>
              <KeyRound />
              {t("demo.show")}
            </Button>
            <ConfirmDialog
              trigger={
                <Button variant="outline">
                  <Trash2 />
                  {t("demo.confirm")}
                </Button>
              }
              title={t("demo.remove", { name: "alder" })}
              description={t("demo.removeHint")}
              onConfirm={async () => {
                await wait();
                throw new Error(t("demo.error"));
              }}
            />
            <ConfirmDialog
              trigger={<Button variant="outline">{t("demo.confirmDetails")}</Button>}
              tone="default"
              title={t("demo.publish")}
              description={t("demo.publishHint")}
              confirmLabel={t("demo.publish")}
              onConfirm={() => wait()}
            >
              <Facts items={[[t("demo.name"), "alder"], [t("demo.count"), "4"]]} />
            </ConfirmDialog>
            <AddItem />
          </>
        }
      />
      <SecretDialog value={secret} title={t("demo.secret")} description={t("demo.secretHint")} onClose={() => setSecret(null)} />
      <FormSection form={form} title={t("demo.settings")} description={t("demo.settingsHint")} onSubmit={wait}>
        <Fields form={form} />
        <FormField control={form.control} name="note" label={t("demo.note")}>
          {(field) => <Textarea {...field} rows={3} />}
        </FormField>
        <FormField control={form.control} name="on" label={t("demo.running")}>
          {({ id, value, onChange }) => <Switch id={id} checked={value} onCheckedChange={onChange} />}
        </FormField>
        <FormField control={form.control} name="states">
          {({ value, onChange }) => <CheckList value={value} onChange={onChange} items={(["running", "waiting", "failed"] as const).map((v) => ({ value: v, label: t(`demo.${v}`) }))} />}
        </FormField>
      </FormSection>
      <FieldStates />
    </>
  );
}

// Fields and buttons in each of their states.
function FieldStates() {
  const { t } = useTranslation();
  const [days, setDays] = useState<[string?, string?]>([]);
  const [moment, setMoment] = useState("");
  const [cities, setCities] = useState(["New York", "Paris"]);
  return (
    <Row title={t("demo.fieldStates")}>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field data-invalid>
          <FieldLabel htmlFor="wrong">{t("demo.name")}</FieldLabel>
          <Input id="wrong" aria-invalid aria-describedby="wrong-why" placeholder="alder" />
          <FieldError id="wrong-why">{t("forms.required")}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="amount">{t("demo.count")}</FieldLabel>
          <InputGroup>
            <InputGroupInput id="amount" inputMode="decimal" placeholder="0" />
            <InputGroupAddon align="inline-end">/ s</InputGroupAddon>
          </InputGroup>
        </Field>
        <Field>
          <FieldLabel htmlFor="off">{t("demo.off")}</FieldLabel>
          <Input id="off" disabled defaultValue="birch" />
        </Field>
        <Field>
          <FieldLabel htmlFor="kept">{t("demo.kept")}</FieldLabel>
          <Input id="kept" readOnly defaultValue="cedar" />
          <FieldDescription>{t("demo.keptHint")}</FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="days">{t("demo.updated")}</FieldLabel>
          <DateRangePicker id="days" from={days[0]} to={days[1]} max={toDay(new Date())} onChange={(...range) => setDays(range)} clearable />
        </Field>
        <Field>
          <FieldLabel htmlFor="moment">{t("demo.starts")}</FieldLabel>
          <DateTimePicker id="moment" value={moment} onChange={setMoment} clearable />
        </Field>
        <Field>
          <FieldLabel htmlFor="cities">{t("demo.tags")}</FieldLabel>
          <TagInput id="cities" value={cities} onChange={setCities} />
        </Field>
        <div className="flex items-end gap-2 sm:col-span-2">
          <Input aria-label={t("common.search")} placeholder={t("common.search")} />
          <Button variant="outline">{t("common.search")}</Button>
        </div>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <Button disabled>
            <Plus />
            {t("common.add")}
          </Button>
          <Button disabled>
            <Spinner />
            {t("common.save")}
          </Button>
          <Button variant="outline" disabled>
            <KeyRound />
            {t("demo.show")}
          </Button>
          <Button variant="destructive">
            <Trash2 />
            {t("common.delete")}
          </Button>
          <Button variant="ghost">{t("common.cancel")}</Button>
          <Button variant="outline" size="sm">
            <KeyRound />
            {t("demo.show")}
          </Button>
        </div>
      </div>
    </Row>
  );
}

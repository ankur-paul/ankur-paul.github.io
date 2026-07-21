"use client";

import { useId, useState } from "react";
import { Pencil, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  FIELD_KINDS,
  PROFILE_FIELDS,
  choiceLabel,
  fieldLabel,
  formatValue,
  inputValue,
  parseInput,
} from "@/lib/chat/profile-fields";
import { t, type Lang } from "@/lib/i18n/t";
import type { Profile, ProfileField } from "@/lib/schema/profile";

type Props = {
  lang: Lang;
  profile: Profile;
  onChange: (profile: Profile) => void;
};

/** "Your details": what the assistant knows about the user, to view, edit or clear (PLAN.md §6). */
export function ProfileSheet({ lang, profile, onChange }: Props) {
  const [editing, setEditing] = useState<ProfileField | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const known = PROFILE_FIELDS.filter((f) => profile[f] !== undefined);

  function setField(field: ProfileField, value: Profile[ProfileField]) {
    onChange({ ...profile, [field]: value });
    setEditing(null);
  }

  function clearField(field: ProfileField) {
    const next = { ...profile };
    delete next[field];
    onChange(next);
    if (editing === field) setEditing(null);
  }

  return (
    <Sheet
      onOpenChange={(open) => {
        if (!open) {
          setEditing(null);
          setConfirmClear(false);
        }
      }}
    >
      <SheetTrigger render={<Button variant="outline" className="h-11 gap-2 px-3 text-base" />}>
        <UserRound aria-hidden />
        {t(lang, "profile.open")}
        {known.length > 0 && (
          <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground tabular-nums">
            {known.length}
          </span>
        )}
      </SheetTrigger>
      <SheetContent side="right" className="gap-0 overflow-y-auto text-base data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader className="pr-12">
          <SheetTitle className="text-lg font-semibold">{t(lang, "profile.title")}</SheetTitle>
          <SheetDescription className="text-base">{t(lang, "profile.description")}</SheetDescription>
        </SheetHeader>

        <div className="px-4">
          {known.length === 0 ? (
            <p className="py-4 text-muted-foreground">{t(lang, "profile.empty")}</p>
          ) : (
            <ul className="flex flex-col divide-y">
              {known.map((field) => (
                <li key={field} className="py-3">
                  {editing === field ? (
                    <FieldEditor
                      lang={lang}
                      field={field}
                      value={profile[field]}
                      onSave={(v) => setField(field, v)}
                      onCancel={() => setEditing(null)}
                    />
                  ) : (
                    <div className="flex items-center gap-2">
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="text-sm text-muted-foreground">{fieldLabel(lang, field)}</span>
                        <span className="break-words">{formatValue(lang, field, profile[field]!)}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-11"
                        aria-label={t(lang, "profile.editField", { field: fieldLabel(lang, field) })}
                        onClick={() => setEditing(field)}
                      >
                        <Pencil aria-hidden />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-11"
                        aria-label={t(lang, "profile.clearField", { field: fieldLabel(lang, field) })}
                        onClick={() => clearField(field)}
                      >
                        <X aria-hidden />
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        {known.length > 0 && (
          <SheetFooter className="border-t">
            {confirmClear ? (
              <div className="flex flex-col gap-3" aria-live="polite">
                <p>{t(lang, "profile.clearAllConfirm")}</p>
                <div className="flex gap-2">
                  <Button
                    variant="destructive"
                    className="h-11 flex-1 text-base"
                    onClick={() => {
                      onChange({});
                      setEditing(null);
                      setConfirmClear(false);
                    }}
                  >
                    {t(lang, "profile.confirmClear")}
                  </Button>
                  <Button variant="outline" className="h-11 flex-1 text-base" onClick={() => setConfirmClear(false)}>
                    {t(lang, "profile.cancel")}
                  </Button>
                </div>
              </div>
            ) : (
              <Button variant="outline" className="h-11 text-base" onClick={() => setConfirmClear(true)}>
                {t(lang, "profile.clearAll")}
              </Button>
            )}
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}

const SELECT_CLASS =
  "h-11 w-full min-w-0 rounded-lg border border-input bg-background px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive";

function FieldEditor({
  lang,
  field,
  value,
  onSave,
  onCancel,
}: {
  lang: Lang;
  field: ProfileField;
  value: Profile[ProfileField];
  onSave: (value: Profile[ProfileField]) => void;
  onCancel: () => void;
}) {
  const [raw, setRaw] = useState(inputValue(value));
  const [invalid, setInvalid] = useState(false);
  const id = useId();
  const kind = FIELD_KINDS[field];

  function save() {
    const parsed = parseInput(field, raw);
    if (parsed === undefined) setInvalid(true);
    else onSave(parsed);
  }

  const common = {
    id,
    value: raw,
    "aria-invalid": invalid || undefined,
    "aria-describedby": invalid ? `${id}-error` : undefined,
    autoFocus: true,
  };

  let control;
  if (kind.kind === "choice" || kind.kind === "boolean") {
    const options: [string, string][] =
      kind.kind === "boolean"
        ? [
            ["true", t(lang, "profile.yes")],
            ["false", t(lang, "profile.no")],
          ]
        : kind.options.map((o) => [o, choiceLabel(lang, field, o)]);
    // A value outside the vocabulary (a trade the list doesn't have) stays selectable.
    if (raw && !options.some(([v]) => v === raw)) options.push([raw, choiceLabel(lang, field, raw)]);
    control = (
      <select
        {...common}
        onChange={(e) => {
          setRaw(e.target.value);
          setInvalid(false);
        }}
        className={SELECT_CLASS}
      >
        <option value="" disabled>
          {t(lang, "profile.choose")}
        </option>
        {options.map(([v, label]) => (
          <option key={v} value={v}>
            {label}
          </option>
        ))}
      </select>
    );
  } else {
    control = (
      <Input
        {...common}
        type="text"
        inputMode={kind.kind === "number" ? (kind.integer ? "numeric" : "decimal") : undefined}
        onChange={(e) => {
          setRaw(e.target.value);
          setInvalid(false);
        }}
        className="h-11 text-base md:text-base"
      />
    );
  }

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation(); // close the editor, not the sheet
          onCancel();
        }
      }}
    >
      <label htmlFor={id} className="text-sm text-muted-foreground">
        {fieldLabel(lang, field)}
      </label>
      {control}
      {invalid && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {t(lang, "profile.invalid")}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" className="h-11 flex-1 text-base">
          {t(lang, "profile.save")}
        </Button>
        <Button type="button" variant="outline" className="h-11 flex-1 text-base" onClick={onCancel}>
          {t(lang, "profile.cancel")}
        </Button>
      </div>
    </form>
  );
}

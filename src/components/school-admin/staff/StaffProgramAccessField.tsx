"use client";

import { useId } from "react";
import { AlertTriangle } from "lucide-react";
import { G_LABEL } from "@/components/school-parent/garden/ui";
import type { StaffProgramOption } from "@/lib/staff/staff-display";
import type { StaffProgramAccessInput } from "@/lib/staff/staff-members";

export function programAccessError(value: StaffProgramAccessInput): string | null {
  return value.programAccess === "selected" && value.programIds.length === 0
    ? "Choose at least one program."
    : null;
}

const ROW =
  "flex cursor-pointer items-start gap-2.5 rounded-[12px] px-3 py-2.5 hover:bg-[var(--sf-accent-wash)] has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60";
const MARK = "mt-0.5 h-4 w-4 shrink-0 accent-[var(--sf-clay)]";

/** Whole school or only certain programs. Used when adding staff and on Portal access. */
export default function StaffProgramAccessField({
  programs,
  value,
  onChange,
  error,
  disabled,
}: {
  programs: StaffProgramOption[];
  value: StaffProgramAccessInput;
  onChange: (next: StaffProgramAccessInput) => void;
  error?: string | null;
  disabled?: boolean;
}) {
  const id = useId();
  const limited = value.programAccess === "selected";

  const toggle = (programId: string, checked: boolean) =>
    onChange({
      programAccess: "selected",
      programIds: checked
        ? [...value.programIds, programId]
        : value.programIds.filter((current) => current !== programId),
    });

  return (
    <fieldset
      className="m-0 min-w-0 border-0 p-0"
      disabled={disabled}
      aria-describedby={error ? `${id}-error` : undefined}
      data-testid="staff-program-access"
    >
      <legend className={`${G_LABEL} p-0`}>Program access</legend>
      <div className="rounded-[16px] border-[1.5px] border-[var(--sf-ink)]/12 bg-white p-1.5">
        <label className={ROW}>
          <input
            type="radio"
            name={`${id}-mode`}
            checked={!limited}
            onChange={() => onChange({ programAccess: "all", programIds: [] })}
            className={MARK}
            data-garden-skip
            data-testid="staff-program-access-all"
          />
          <span>
            <span className="block text-[13.5px] font-extrabold text-[var(--sf-ink)]">Whole school</span>
            <span className="block text-[12.5px] font-semibold text-[var(--sf-soft)]">
              They can open every enrolled learner and every program&apos;s events.
            </span>
          </span>
        </label>
        <label className={ROW}>
          <input
            type="radio"
            name={`${id}-mode`}
            checked={limited}
            onChange={() => onChange({ programAccess: "selected", programIds: value.programIds })}
            className={MARK}
            data-garden-skip
            data-testid="staff-program-access-selected"
          />
          <span>
            <span className="block text-[13.5px] font-extrabold text-[var(--sf-ink)]">Only certain programs</span>
            <span className="block text-[12.5px] font-semibold text-[var(--sf-soft)]">
              Learners, families, attendance and events from other programs stay hidden. School-wide events still show.
            </span>
          </span>
        </label>
        {limited ? (
          <div className="ml-6 flex flex-col border-t-[1.5px] border-dashed border-[var(--sf-ink)]/12 pt-1.5">
            {programs.map((program) => (
              <label key={program.id} className={ROW}>
                <input
                  type="checkbox"
                  checked={value.programIds.includes(program.id)}
                  onChange={(event) => toggle(program.id, event.target.checked)}
                  className={MARK}
                  data-garden-skip
                />
                <span className="text-[13.5px] font-bold text-[var(--sf-ink)]">{program.name}</span>
              </label>
            ))}
          </div>
        ) : null}
      </div>
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="m-0 mt-1.5 flex items-center gap-1 text-[12.5px] font-bold text-[#9a3422]"
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

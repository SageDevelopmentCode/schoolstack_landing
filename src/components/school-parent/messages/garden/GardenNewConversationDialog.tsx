"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowRight, Check, MessageSquarePlus, Search, Users, X } from "lucide-react";
import { GDialog } from "@/components/school-parent/garden/GDialog";
import {
  GChip,
  GSkeleton,
  GTabBar,
  G_FOCUS,
  gBtnPopSm,
  gLinkSm,
} from "@/components/school-parent/garden/ui";
import { GROUP_MAX_MEMBERS, GROUP_MIN_MEMBERS } from "@/lib/messages/constants";
import {
  filterContactsByAudience,
  type MessageContactAudienceFilter,
} from "@/lib/messages/contact-filters";
import type { MessageContact, MessageContactKind } from "@/lib/messages/types";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import { GardenAvatar } from "./garden-messages-shared";

const GROUP_ORDER: MessageContactKind[] = [
  "school_office",
  "staff_member",
  "guardian",
  "platform_support",
];

const GROUP_LABEL: Record<MessageContactKind, string> = {
  school_office: "School office",
  staff_member: "Teachers",
  guardian: "Families",
  platform_support: "MudKitchen",
};

/** Admin sees parents and staff together; the tabs narrow a long list. */
const ADMIN_GROUP_LABEL: Partial<Record<MessageContactKind, string>> = {
  staff_member: "Staff",
  guardian: "Parents",
};

const SEARCH_THRESHOLD = 6;

const GROUP_NAME_MAX_LENGTH = 80;

function isGroupSelectable(contact: MessageContact): boolean {
  return contact.kind === "guardian" || contact.kind === "staff_member";
}

function StepPills() {
  return (
    <ol aria-label="Steps" className="m-0 mt-3 flex list-none flex-wrap items-center gap-2 p-0">
      <li
        aria-current="step"
        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--sf-clay)] py-1 pl-1 pr-3 text-[12.5px] font-extrabold text-white"
      >
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[11px] text-[var(--sf-clay-deep)]">
          1
        </span>
        Choose who
      </li>
      <li aria-hidden="true" className="text-[var(--sf-ink)]/30">
        <ArrowRight className="h-3.5 w-3.5" />
      </li>
      <li className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[var(--sf-ink)]/15 bg-white py-[3px] pl-1 pr-3 text-[12.5px] font-extrabold text-[var(--sf-ink)]/60">
        <span className="flex h-5 w-5 items-center justify-center rounded-full border-[1.5px] border-[var(--sf-ink)]/25 text-[11px]">
          2
        </span>
        Write your message
      </li>
    </ol>
  );
}

/*
 * "Start a conversation" in Garden: step pills, optional search, contacts
 * grouped by who they are, and a clear "Open conversation" vs "Start" cue.
 * Selecting a contact runs the layout's existing open-contact flow.
 */
export default function GardenNewConversationDialog({
  theme,
  open,
  contacts,
  loadingContacts,
  contactKeysWithThreads,
  onClose,
  onSelect,
  onCreateGroup,
  creatingGroup = false,
  audience = "parent",
}: {
  audience?: "parent" | "admin";
  /** Admin only: start a group with the ticked parents/staff. Resolves true on success. */
  onCreateGroup?: (members: MessageContact[], name: string) => Promise<boolean>;
  creatingGroup?: boolean;
  theme: ParentThemeTokens;
  open: boolean;
  contacts: MessageContact[];
  loadingContacts: boolean;
  contactKeysWithThreads: ReadonlySet<string | null>;
  onClose: () => void;
  onSelect: (contact: MessageContact) => void;
}) {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<MessageContactAudienceFilter>("all");
  const searchRef = useRef<HTMLInputElement>(null);
  const isAdmin = audience === "admin";
  const canGroup = isAdmin && Boolean(onCreateGroup);
  const [selected, setSelected] = useState<Map<string, MessageContact>>(() => new Map());
  const [groupName, setGroupName] = useState("");
  const selecting = canGroup && selected.size > 0;
  const atGroupLimit = selected.size >= GROUP_MAX_MEMBERS;

  const toggleSelected = (contact: MessageContact) => {
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(contact.key)) {
        next.delete(contact.key);
      } else if (next.size < GROUP_MAX_MEMBERS) {
        next.set(contact.key, contact);
      }
      return next;
    });
  };

  const resetGroup = () => {
    setSelected(new Map());
    setGroupName("");
  };

  const startGroup = async () => {
    if (!onCreateGroup || selected.size < GROUP_MIN_MEMBERS || creatingGroup) return;
    const ok = await onCreateGroup([...selected.values()], groupName);
    if (ok) {
      setQuery("");
      setTab("all");
      resetGroup();
    }
  };
  const showSearch = contacts.length > SEARCH_THRESHOLD;
  const tabCounts = useMemo(
    () => ({
      all: contacts.length,
      parents: filterContactsByAudience(contacts, "parents").length,
      staff: filterContactsByAudience(contacts, "staff").length,
    }),
    [contacts],
  );
  const showTabs = isAdmin && tabCounts.parents > 0 && tabCounts.staff > 0;

  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const pool = isAdmin ? filterContactsByAudience(contacts, tab) : contacts;
    const filtered = needle
      ? pool.filter(
          (contact) =>
            contact.name.toLowerCase().includes(needle) ||
            (contact.subtitle?.toLowerCase().includes(needle) ?? false),
        )
      : pool;
    return GROUP_ORDER.map((kind) => ({
      kind,
      label: (isAdmin ? ADMIN_GROUP_LABEL[kind] : undefined) ?? GROUP_LABEL[kind],
      contacts: filtered.filter((contact) => contact.kind === kind),
    })).filter((group) => group.contacts.length > 0);
  }, [contacts, isAdmin, query, tab]);

  const close = () => {
    if (creatingGroup) return;
    setQuery("");
    setTab("all");
    resetGroup();
    onClose();
  };

  const selectedList = [...selected.values()];
  const groupFooter = selecting ? (
    <div className="space-y-3" data-testid="admin-messages-group-footer">
      <div className="flex flex-wrap items-center gap-1.5" aria-label="People in this group">
        {selectedList.map((contact) => (
          <span
            key={contact.key}
            className="inline-flex items-center gap-1 rounded-full border-[1.5px] border-[var(--sf-ink)]/15 bg-white py-0.5 pl-2.5 pr-1 text-[12.5px] font-extrabold text-[var(--sf-ink)]"
          >
            {contact.name}
            <button
              type="button"
              onClick={() => toggleSelected(contact)}
              disabled={creatingGroup}
              aria-label={`Remove ${contact.name} from the group`}
              className={`flex h-5 w-5 items-center justify-center rounded-full text-[var(--sf-ink)]/55 hover:bg-[var(--sf-ink)]/10 hover:text-[var(--sf-ink)] ${G_FOCUS} focus-visible:ring-offset-0`}
            >
              <X className="h-3 w-3" strokeWidth={3} aria-hidden />
            </button>
          </span>
        ))}
      </div>
      {selected.size >= GROUP_MIN_MEMBERS ? (
        <label className="block">
          <span className="mb-1 block text-[11px] font-extrabold uppercase tracking-[0.18em] text-[var(--sf-soft)]">
            Group name <span className="normal-case tracking-normal">(optional)</span>
          </span>
          <input
            type="text"
            value={groupName}
            maxLength={GROUP_NAME_MAX_LENGTH}
            onChange={(event) => setGroupName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void startGroup();
              }
            }}
            disabled={creatingGroup}
            placeholder="e.g. Field trip drivers"
            data-testid="admin-messages-group-name"
            className="w-full rounded-full border-2 border-[var(--sf-ink)]/15 bg-white px-4 py-2 text-[16px] font-semibold text-[var(--sf-ink)] outline-none placeholder:text-[var(--sf-ink)]/40 focus:border-[var(--sf-ink)] sm:text-sm"
          />
        </label>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 text-[12.5px] font-semibold text-[var(--sf-soft)]">
          {selected.size < GROUP_MIN_MEMBERS
            ? "Pick one more person to make a group."
            : atGroupLimit
              ? `That's the most for one group (${GROUP_MAX_MEMBERS}).`
              : "Everyone picked sees every message and can reply."}
        </p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            className={gLinkSm}
            onClick={resetGroup}
            disabled={creatingGroup}
          >
            Clear
          </button>
          <button
            type="button"
            className={gBtnPopSm}
            onClick={() => void startGroup()}
            disabled={selected.size < GROUP_MIN_MEMBERS || creatingGroup}
            data-testid="admin-messages-start-group"
          >
            <Users className="h-4 w-4" aria-hidden />
            {creatingGroup ? "Starting…" : `Start group · ${selected.size}`}
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <GDialog
      theme={theme}
      open={open}
      onClose={close}
      title="Start a conversation"
      titleId="new-conversation-title"
      icon={<MessageSquarePlus />}
      size="lg"
      initialFocusRef={showSearch ? searchRef : undefined}
      footer={groupFooter}
      footerBordered
      data-testid={`${isAdmin ? "admin" : "parent"}-messages-new-conversation-dialog`}
      description={
        <>
          <span className="block">
            {canGroup
              ? "Pick one person for a private chat, or tick several parents and staff to start a group. You'll reply as the school office."
              : isAdmin
                ? "Choose a parent or staff member. You'll reply as the school office."
                : "Choose who you'd like to message."}
          </span>
          <StepPills />
        </>
      }
    >
      {showTabs ? (
        <GTabBar
          ariaLabel="Who to show"
          activeKey={tab}
          onChange={(key) => setTab(key as MessageContactAudienceFilter)}
          items={[
            { key: "all", label: `All · ${tabCounts.all}` },
            { key: "parents", label: `Parents · ${tabCounts.parents}` },
            { key: "staff", label: `Staff · ${tabCounts.staff}` },
          ]}
          className="mb-3 !shadow-none [&_button]:!px-3 [&_button]:!py-1.5"
        />
      ) : null}

      {showSearch ? (
        <div className="relative mb-4">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sf-ink)]/45"
            aria-hidden
          />
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name"
            aria-label="Search contacts"
            className="w-full rounded-full border-2 border-[var(--sf-ink)]/15 bg-[var(--sf-paper)] py-2 pl-10 pr-4 text-[16px] font-semibold text-[var(--sf-ink)] outline-none placeholder:text-[var(--sf-ink)]/40 focus:border-[var(--sf-ink)] sm:text-sm"
          />
        </div>
      ) : null}

      {loadingContacts ? (
        <div role="status" aria-label="Loading contacts" className="space-y-2">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="flex items-center gap-3 rounded-2xl p-2">
              <GSkeleton className="h-10 w-10 !rounded-full" />
              <div className="flex-1 space-y-2">
                <GSkeleton className="h-3.5 w-1/2 !rounded-full" />
                <GSkeleton className="h-3 w-2/3 !rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : contacts.length === 0 ? (
        <p className="sf-paper m-0 rounded-2xl px-4 py-6 text-center text-sm font-semibold text-[var(--sf-soft)]">
          No contacts available to message right now.
        </p>
      ) : groups.length === 0 ? (
        <div className="py-6 text-center">
          <p className="m-0 text-sm font-semibold text-[var(--sf-soft)]">
            {query.trim() ? <>No one matches “{query.trim()}”.</> : "No one to show here."}
          </p>
          <button
            type="button"
            className={`${gLinkSm} mt-2`}
            onClick={() => {
              setQuery("");
              setTab("all");
            }}
          >
            Show everyone
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {groups.map((group) => (
            <section key={group.kind} aria-labelledby={`contact-group-${group.kind}`}>
              <h3
                id={`contact-group-${group.kind}`}
                className="m-0 mb-2 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[var(--sf-soft)]"
              >
                {group.label}
              </h3>
              <ul className="m-0 list-none space-y-1.5 p-0">
                {group.contacts.map((contact) => {
                  const existing = contactKeysWithThreads.has(contact.key);
                  const selectable = canGroup && isGroupSelectable(contact);
                  const isSelected = selected.has(contact.key);
                  const addDisabled = !isSelected && atGroupLimit;
                  return (
                    <li key={contact.key} className="flex items-center gap-2">
                      {selectable ? (
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={isSelected}
                          aria-label={`Add ${contact.name} to a group`}
                          disabled={addDisabled || creatingGroup}
                          onClick={() => toggleSelected(contact)}
                          data-testid="admin-messages-group-toggle"
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                            isSelected
                              ? "border-[var(--sf-ink)] bg-[var(--sf-clay)] text-white"
                              : "border-[var(--sf-ink)]/25 bg-white text-transparent hover:border-[var(--sf-ink)]/60"
                          } ${G_FOCUS} focus-visible:ring-offset-0`}
                        >
                          <Check className="h-4 w-4" strokeWidth={3} aria-hidden />
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={selecting && (!selectable || addDisabled || creatingGroup)}
                        aria-pressed={selecting && selectable ? isSelected : undefined}
                        onClick={() => {
                          // Once someone is ticked, rows add/remove people instead of opening a chat.
                          if (selecting) {
                            if (selectable) toggleSelected(contact);
                            return;
                          }
                          setQuery("");
                          onSelect(contact);
                        }}
                        className={`group flex min-w-0 flex-1 items-center gap-3 rounded-2xl border-[1.5px] p-2.5 text-left transition-all hover:-translate-y-0.5 hover:border-[var(--sf-ink)]/30 hover:bg-[var(--sf-accent-wash)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 ${
                          isSelected
                            ? "border-[var(--sf-ink)]/40 bg-[var(--sf-accent-wash)]"
                            : "border-[var(--sf-ink)]/10 bg-white"
                        } ${G_FOCUS} focus-visible:ring-offset-0`}
                      >
                        <GardenAvatar
                          name={contact.name}
                          color={contact.color}
                          photoUrl={contact.profilePhotoUrl}
                          supportLogo={contact.kind === "platform_support"}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px] font-extrabold text-[var(--sf-ink)]">
                            {contact.name}
                          </span>
                          {contact.subtitle ? (
                            <span className="block truncate text-[13px] font-semibold text-[var(--sf-soft)]">
                              {contact.subtitle}
                            </span>
                          ) : null}
                        </span>
                        {selecting ? (
                          selectable ? (
                            <span className="shrink-0 text-[13px] font-extrabold text-[var(--sf-clay-deep)]">
                              {isSelected ? "In group" : "Add"}
                            </span>
                          ) : null
                        ) : existing ? (
                          <GChip tone="info">Open conversation</GChip>
                        ) : (
                          <span className="inline-flex shrink-0 items-center gap-1 text-[13px] font-extrabold text-[var(--sf-clay-deep)]">
                            Start
                            <ArrowRight
                              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                              aria-hidden
                            />
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </GDialog>
  );
}

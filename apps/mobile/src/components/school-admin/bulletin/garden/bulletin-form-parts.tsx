import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { GCheckRow } from "@/components/parent/garden/fields";
import { Garden, GardenFonts } from "@/components/parent/garden/tokens";
import { GPressable } from "@/components/parent/garden/ui";
import { AUDIENCE_OPTIONS } from "@/lib/school-bulletin/bulletin-audience";
import type {
  BulletinAttachment,
  BulletinAudience,
  ProgramOption,
} from "@/lib/school-bulletin/types";

/** Section label inside a sheet (14pt extra-bold, optional hint under it). */
export function BulletinFieldLabel({
  label,
  hint,
}: {
  label: string;
  hint?: string | null;
}) {
  return (
    <View style={styles.labelWrap}>
      <Text style={styles.label} accessibilityRole="header">
        {label}
      </Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

/** Who sees it: one check row per audience (multi-select). */
export function BulletinAudienceChecks({
  audiences,
  onToggle,
  disabled = false,
  onBlocked,
  testIDPrefix = "bulletin-audience",
}: {
  audiences: BulletinAudience[];
  onToggle: (audience: BulletinAudience) => void;
  disabled?: boolean;
  onBlocked?: () => void;
  testIDPrefix?: string;
}) {
  return (
    <View style={styles.checks}>
      {AUDIENCE_OPTIONS.map((option) => (
        <GCheckRow
          key={option.value}
          label={option.label}
          meta={option.description}
          checked={audiences.includes(option.value)}
          onToggle={() => onToggle(option.value)}
          disabled={disabled}
          onBlocked={onBlocked}
          testID={`${testIDPrefix}-${option.value}`}
        />
      ))}
    </View>
  );
}

export function BulletinProgramChecks({
  programs,
  programIds,
  onToggle,
  error,
  disabled = false,
  onBlocked,
}: {
  programs: ProgramOption[];
  programIds: string[];
  onToggle: (programId: string) => void;
  error?: string | null;
  disabled?: boolean;
  onBlocked?: () => void;
}) {
  if (programs.length === 0) {
    return (
      <Text style={styles.hint}>No programs available for this school.</Text>
    );
  }
  return (
    <View style={styles.checks}>
      {programs.map((program) => (
        <GCheckRow
          key={program.id}
          label={program.name}
          checked={programIds.includes(program.id)}
          onToggle={() => onToggle(program.id)}
          disabled={disabled}
          onBlocked={onBlocked}
        />
      ))}
      {error ? (
        <View style={styles.errorRow} accessibilityLiveRegion="polite">
          <Ionicons name="alert-circle" size={14} color="#7E4533" />
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

function formatSize(bytes: number | null): string | null {
  if (bytes == null) return null;
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * Attached files as paper rows. `onOpen` makes rows with a download link
 * tappable (whole row, trailing open icon); `onRemove` adds a 44pt remove button.
 */
export function BulletinAttachmentRows({
  attachments,
  removingId = null,
  onRemove,
  onOpen,
}: {
  attachments: BulletinAttachment[];
  removingId?: string | null;
  onRemove?: (attachmentId: string) => void;
  onOpen?: (attachment: BulletinAttachment) => void;
}) {
  if (attachments.length === 0) return null;
  return (
    <View style={styles.files} accessibilityLabel="Attached files">
      {attachments.map((attachment) => {
        const image = attachment.mimeType?.startsWith("image/");
        const removing = removingId === attachment.id;
        const size = formatSize(attachment.sizeBytes);
        const openable = Boolean(onOpen && attachment.downloadUrl);
        const unavailable = Boolean(onOpen && !attachment.downloadUrl);
        const meta = unavailable
          ? `${size ? `${size} · ` : ""}Can’t open this file right now`
          : size;
        const content = (
          <>
            <Ionicons
              name={image ? "image-outline" : "document-text-outline"}
              size={18}
              color={Garden.ink65}
            />
            <View style={styles.fileCopy}>
              <Text style={styles.fileName} numberOfLines={1}>
                {attachment.fileName}
              </Text>
              {meta ? <Text style={styles.fileMeta}>{meta}</Text> : null}
            </View>
          </>
        );
        return (
          <View key={attachment.id} style={styles.file}>
            {openable && onOpen ? (
              <GPressable
                accessibilityLabel={`Open ${attachment.fileName}`}
                accessibilityHint="Opens the file in the browser"
                onPress={() => onOpen(attachment)}
                style={styles.fileOpen}
                testID={`bulletin-attachment-open-${attachment.id}`}
              >
                {content}
                <View style={styles.fileAction}>
                  <Ionicons
                    name="open-outline"
                    size={18}
                    color={Garden.ink65}
                  />
                </View>
              </GPressable>
            ) : (
              <View style={styles.fileStatic}>{content}</View>
            )}
            {onRemove ? (
              <GPressable
                accessibilityLabel={
                  removing
                    ? `Removing ${attachment.fileName}`
                    : `Remove ${attachment.fileName}`
                }
                accessibilityState={{
                  busy: removing,
                  disabled: removingId != null,
                }}
                disabled={removingId != null}
                onPress={() => onRemove(attachment.id)}
                style={styles.fileAction}
              >
                {removing ? (
                  <ActivityIndicator size="small" color={Garden.ink65} />
                ) : (
                  <Ionicons name="close" size={18} color={Garden.ink65} />
                )}
              </GPressable>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  labelWrap: { gap: 2 },
  label: { fontFamily: GardenFonts.bodyExtra, fontSize: 14, color: Garden.ink },
  hint: {
    fontFamily: GardenFonts.bodySemi,
    fontSize: 12.5,
    lineHeight: 17,
    color: Garden.soft,
  },
  checks: { gap: 8 },
  errorRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  error: {
    flex: 1,
    fontFamily: GardenFonts.bodyBold,
    fontSize: 13,
    color: "#7E4533",
  },
  files: { gap: 8 },
  file: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 52,
    paddingLeft: 12,
    paddingRight: 4,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Garden.ink10,
    backgroundColor: Garden.paper,
  },
  fileOpen: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    alignSelf: "stretch",
  },
  fileStatic: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 44,
  },
  fileCopy: { flex: 1, minWidth: 0 },
  fileName: {
    fontFamily: GardenFonts.bodyBold,
    fontSize: 14,
    color: Garden.ink,
  },
  fileMeta: {
    fontFamily: GardenFonts.bodySemi,
    fontSize: 12,
    color: Garden.soft,
    fontVariant: ["tabular-nums"],
  },
  fileAction: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});

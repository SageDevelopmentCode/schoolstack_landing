import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { Garden, GardenFonts, useGardenAccent } from '@/components/parent/garden/tokens';
import { GCard, GPressable } from '@/components/parent/garden/ui';
import {
  formatNewForYouWhen,
  formatNewsletterWeek,
  type NewForYouItem,
} from '@/lib/parent/parent-content-reads';

type IoniconName = keyof typeof Ionicons.glyphMap;

const KIND_META: Record<NewForYouItem['kind'] | 'messages', { label: string; icon: IoniconName; tint: string }> = {
  messages: { label: 'Messages', icon: 'chatbubbles-outline', tint: Garden.lav },
  bulletin: { label: 'Bulletin', icon: 'megaphone-outline', tint: Garden.sky },
  newsletter: { label: 'Newsletter', icon: 'newspaper-outline', tint: Garden.mint },
};

/** The red "new" dot. Purely visual: rows say "New" in their accessibility label. */
export function NewDot({ size = 10, style }: { size?: number; style?: object }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[
        styles.dot,
        { width: size, height: size, borderRadius: size / 2 },
        style,
      ]}
    />
  );
}

/** Red count pill ("3 new"). */
export function NewCountPill({ count, label = 'new' }: { count: number; label?: string }) {
  if (count <= 0) return null;
  return (
    <View style={styles.pill}>
      <Text style={styles.pillText}>
        {count > 99 ? '99+' : count} {label}
      </Text>
    </View>
  );
}

/** Red "New" tag for a single unread item (bulletin card, newsletter row). */
export function NewTag() {
  return (
    <View style={styles.pill}>
      <Text style={styles.pillText}>New</Text>
    </View>
  );
}

function Row({
  kind,
  title,
  subtitle,
  when,
  onPress,
  testID,
}: {
  kind: NewForYouItem['kind'] | 'messages';
  title: string;
  subtitle: string | null;
  when: string | null;
  onPress: () => void;
  testID?: string;
}) {
  const accent = useGardenAccent();
  const meta = KIND_META[kind];
  return (
    <GPressable
      testID={testID}
      accessibilityLabel={`New ${meta.label.toLowerCase()}: ${title}${when ? `, ${when}` : ''}`}
      accessibilityHint={kind === 'messages' ? 'Opens your inbox' : `Opens the ${meta.label.toLowerCase()}`}
      pressedScale={0.98}
      onPress={onPress}
      style={styles.row}>
      <View style={[styles.rowIcon, { backgroundColor: meta.tint }]}>
        <Ionicons name={meta.icon} size={18} color={Garden.ink} />
        <NewDot size={11} style={styles.iconDot} />
      </View>
      <View style={styles.rowCopy}>
        <Text style={[styles.rowKind, { color: accent.clayDeep }]} numberOfLines={1}>
          {meta.label}
          {when ? <Text style={styles.rowWhen}>{`  ·  ${when}`}</Text> : null}
        </Text>
        <Text style={styles.rowTitle} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.rowSubtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={Garden.ink25} />
    </GPressable>
  );
}

/**
 * Top of the parent Home: unread messages, bulletin posts and newsletters the parent has not
 * opened, each with a red dot. Hidden when there is nothing new. Items leave when opened.
 */
export function NewForYouCard({
  items,
  unreadMessages,
  onOpenMessages,
  onOpenItem,
  index = 0,
}: {
  items: NewForYouItem[];
  unreadMessages: number;
  onOpenMessages?: () => void;
  onOpenItem: (item: NewForYouItem) => void;
  index?: number;
}) {
  const showMessages = unreadMessages > 0 && Boolean(onOpenMessages);
  const total = items.length + (showMessages ? 1 : 0);
  if (total === 0) return null;

  return (
    <GCard
      index={index}
      testID="parent-home-new-for-you"
      title="New for you"
      action={<NewCountPill count={total} />}>
      <View style={styles.list}>
        {showMessages ? (
          <Row
            kind="messages"
            testID="parent-home-new-for-you-messages"
            title={
              unreadMessages === 1 ? '1 unread message' : `${unreadMessages} unread messages`
            }
            subtitle="Tap to open your inbox"
            when={null}
            onPress={() => onOpenMessages?.()}
          />
        ) : null}
        {items.map((item) => (
          <Row
            key={`${item.kind}:${item.id}`}
            kind={item.kind}
            testID={`parent-home-new-for-you-${item.kind}-${item.id}`}
            title={item.title}
            subtitle={
              item.kind === 'newsletter'
                ? formatNewsletterWeek(item.week, item.weekEnd)
                : item.excerpt
            }
            when={formatNewForYouWhen(item.publishedAt) || null}
            onPress={() => onOpenItem(item)}
          />
        ))}
      </View>
    </GCard>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: Garden.ink10,
    backgroundColor: Garden.paper,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Garden.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconDot: {
    position: 'absolute',
    top: -2,
    right: -2,
  },
  rowCopy: {
    flex: 1,
    gap: 2,
  },
  rowKind: {
    fontFamily: GardenFonts.bodyExtra,
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  rowWhen: {
    fontFamily: GardenFonts.bodyBold,
    letterSpacing: 0,
    textTransform: 'none',
    color: Garden.soft,
  },
  rowTitle: {
    fontFamily: GardenFonts.bodyExtra,
    fontSize: 15,
    lineHeight: 19,
    color: Garden.ink,
  },
  rowSubtitle: {
    fontFamily: GardenFonts.bodySemi,
    fontSize: 13,
    color: Garden.soft,
  },
  dot: {
    backgroundColor: Garden.newDot,
    borderWidth: 2,
    borderColor: Garden.white,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: Garden.newDot,
  },
  pillText: {
    fontFamily: GardenFonts.bodyExtra,
    fontSize: 12,
    color: Garden.white,
  },
});

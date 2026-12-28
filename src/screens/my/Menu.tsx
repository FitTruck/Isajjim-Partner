import React, { Fragment } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '../../ui/Icon';
import { color, text } from '../../ui/theme';

export interface MenuItem {
  title: string;
  description?: string;
  icon?: IconName;
  /** 누를 수 없는 줄의 오른쪽 글자. */
  value?: string;
  onPress?: () => void;
}

export function Menu({ title, items }: { title?: string; items: MenuItem[] }) {
  return (
    <View style={styles.group}>
      {title && <Text accessibilityRole="header" style={[text.rowStrong, styles.title]}>{title}</Text>}
      <View style={styles.card}>
        {items.map((item, index) => (
          <Fragment key={item.title}>
            {index > 0 && <View style={[styles.line, item.icon && styles.iconLine]} />}
            <Row {...item} />
          </Fragment>
        ))}
      </View>
    </View>
  );
}

function Row({ title, description, icon, value, onPress }: MenuItem) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={[title, description, value].filter(Boolean).join(', ')}
      disabled={!onPress} onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {icon && <View style={styles.icon}><Icon name={icon} size={20} /></View>}
      <View style={styles.texts}>
        <Text style={[text.label, !icon && styles.plain]}>{title}</Text>
        {description && <Text style={[text.caption, styles.muted]}>{description}</Text>}
      </View>
      {value && <Text style={[text.label, styles.muted]}>{value}</Text>}
      {onPress && <Icon name="chevron-right" color={color.faint} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  title: { paddingHorizontal: 12, color: color.body },
  card: { borderRadius: 20, backgroundColor: color.card, overflow: 'hidden' },
  line: { height: 1, marginHorizontal: 12, backgroundColor: color.line },
  iconLine: { marginLeft: 60 },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  pressed: { backgroundColor: color.page },
  icon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: color.page },
  texts: { flex: 1, gap: 2 },
  plain: { color: color.strong },
  muted: { color: color.body },
});

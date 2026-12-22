import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, radius, fonts } from '../theme';

export interface ActionSheetItem {
  label: string;
  onPress: () => void;
  destructive?: boolean;
  disabled?: boolean;
}

interface ActionSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  items: ActionSheetItem[];
}

export default function ActionSheet({ visible, onClose, title, subtitle, items }: ActionSheetProps) {
  const handlePress = (item: ActionSheetItem) => {
    onClose();
    setTimeout(() => item.onPress(), 50);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.panelWrapper} onPress={(e) => e.stopPropagation()}>
          <SafeAreaView edges={['bottom']} style={styles.panel}>
            {(title || subtitle) && (
              <View style={styles.header}>
                {title ? <Text style={styles.title}>{title}</Text> : null}
                {subtitle ? <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text> : null}
              </View>
            )}
            {items.map((item, index) => (
              <TouchableOpacity
                key={item.label}
                style={[styles.item, index === items.length - 1 && styles.itemLast]}
                onPress={() => handlePress(item)}
                disabled={item.disabled}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.itemText,
                    item.destructive && styles.itemTextDestructive,
                    item.disabled && styles.itemTextDisabled,
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </SafeAreaView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  panelWrapper: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  panel: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 16,
  },
  subtitle: {
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    marginTop: 2,
  },
  item: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  itemLast: {
    borderBottomWidth: 0,
  },
  itemText: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 16,
    textAlign: 'center',
  },
  itemTextDestructive: {
    color: colors.accent2,
  },
  itemTextDisabled: {
    color: colors.textFaint,
  },
});

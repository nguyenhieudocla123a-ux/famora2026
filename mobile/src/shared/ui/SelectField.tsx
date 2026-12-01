import React, { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import { Check, ChevronDown } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { iconSize, radius, spacing, touch, usePreferences } from '../theme';
import { playSound } from '../sound/soundEngine';
import { AppText } from './AppText';

export interface SelectOption<T> {
  value: T;
  label: string;
}

interface SelectFieldProps<T> {
  label: string;
  value: T | undefined;
  options: SelectOption<T>[];
  onChange: (v: T) => void;
  placeholder?: string;
  error?: string;
}

/**
 * A field that opens a large, easy-to-tap list. Used for day / month / year so both
 * solar and lunar dates can be picked the same way (no native date picker knows lunar months).
 */
export function SelectField<T>({ label, value, options, onChange, placeholder = 'Chọn', error }: SelectFieldProps<T>) {
  const { palette } = usePreferences();
  const [open, setOpen] = useState(false);
  const selected = options.find(o => o.value === value);
  return (
    <View style={styles.wrap}>
      <AppText variant="label">{label}</AppText>
      <Pressable
        onPress={() => {
          playSound('tap', 0.72);
          setOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? 'chưa chọn'}`}
        accessibilityHint="Mở danh sách để chọn"
        style={[
          styles.field,
          { borderColor: palette.borderStrong, backgroundColor: palette.surface },
          error ? [styles.fieldError, { borderColor: palette.danger }] : null,
        ]}
      >
        <AppText variant="body" color={selected ? palette.text : palette.textSecondary} style={styles.flex}>
          {selected?.label ?? placeholder}
        </AppText>
        <ChevronDown size={iconSize.sm} color={palette.textSecondary} />
      </Pressable>
      {error && (
        <AppText variant="caption" color={palette.danger}>
          {error}
        </AppText>
      )}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={[styles.scrim, { backgroundColor: palette.scrim }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Đóng danh sách"
          />
          <SafeAreaView edges={['bottom']} style={[styles.sheet, { backgroundColor: palette.background }]}>
            <AppText variant="heading" style={styles.sheetTitle}>
              {label}
            </AppText>
            <FlatList
              data={options}
              keyExtractor={o => String(o.value)}
              initialScrollIndex={Math.max(0, options.findIndex(o => o.value === value))}
              getItemLayout={(_, index) => ({ length: ROW, offset: ROW * index, index })}
              renderItem={({ item }) => {
                const isSel = item.value === value;
                return (
                  <Pressable
                    onPress={() => {
                      playSound('tap', 0.72);
                      onChange(item.value);
                      setOpen(false);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSel }}
                    style={({ pressed }) => [
                      styles.option,
                      { borderBottomColor: palette.border },
                      pressed && { backgroundColor: palette.surfaceSunken },
                    ]}
                  >
                    <AppText variant={isSel ? 'bodyStrong' : 'body'} style={styles.flex}>
                      {item.label}
                    </AppText>
                    {isSel && <Check size={iconSize.md} color={palette.primary} />}
                  </Pressable>
                );
              }}
            />
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

const ROW = 56;

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs + 2, flex: 1 },
  flex: { flex: 1 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: touch.minHeight + 4,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  fieldError: { borderWidth: 2 },
  scrim: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '60%',
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  sheetTitle: { marginBottom: spacing.sm },
  option: {
    height: ROW,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
  },
});

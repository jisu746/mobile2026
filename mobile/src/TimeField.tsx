// 시각 입력칸: 직접 입력하거나 ▾ 를 눌러 시·분 목록에서 고른다 (휴게시간 입력과 같은 방식)
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text, TextInput } from './font';
import { C } from './ui';
import { parseTime, TimePicker } from './WorkBreakEditor';

// 직접 입력한 값을 HH:mm 으로 바꾼다. allow24 면 "24", "2400", "24:00" 도 24:00 으로 받고, 시각이 아니면 null
export function normalizeTime(text: string, allow24 = false) {
  return parseTime(text) ?? (allow24 && /^24(:?00)?$/.test(text.trim()) ? '24:00' : null);
}

export default function TimeField({
  label,
  value,
  onChange,
  allow24 = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  allow24?: boolean;
}) {
  const [picking, setPicking] = useState(false);
  const time = normalizeTime(value, allow24);
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <View style={[s.box, !!value && !time && s.boxError]}>
        <TextInput
          accessibilityLabel={`${label} 시각`}
          style={s.input}
          value={value}
          onChangeText={(t) => onChange(t.replace(/[^\d:]/g, ''))}
          onBlur={() => time && time !== value && onChange(time)}
          placeholder="00:00"
          placeholderTextColor="#A3A1B0"
          keyboardType="numbers-and-punctuation"
          maxLength={5}
        />
        <Pressable accessibilityLabel={`${label} 시각 목록에서 선택`} hitSlop={8} onPress={() => setPicking(true)}>
          <Ionicons name="chevron-down" size={16} color={C.primary} />
        </Pressable>
      </View>
      {picking && (
        <TimePicker
          title={`${label} 시각`}
          initial={time ?? '09:00'}
          allow24={allow24}
          onCancel={() => setPicking(false)}
          onDone={(next) => {
            onChange(next);
            setPicking(false);
          }}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  field: { flex: 1, minWidth: 0 },
  label: { fontSize: 12, lineHeight: 18, color: '#686373', marginBottom: 4 },
  box: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D8D3E8',
    borderRadius: 10,
    paddingHorizontal: 8,
  },
  boxError: { borderColor: '#D93025' },
  input: { flex: 1, minWidth: 0, height: 42, paddingVertical: 0, fontSize: 14, color: C.text },
});

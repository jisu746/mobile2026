// 날짜 입력칸: 직접 입력하거나 ▾ 를 눌러 년·월·일 목록에서 고른다
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text, TextInput } from './font';
import { C } from './ui';
import { Column, pickerStyles } from './WorkBreakEditor';
import { ymd } from './work';

const two = (n: number) => String(n).padStart(2, '0');
const MONTHS = Array.from({ length: 12 }, (_, i) => two(i + 1));
const daysIn = (year: string, month: string) => new Date(Number(year), Number(month), 0).getDate();

// 직접 입력한 값을 YYYY-MM-DD 로 바꾼다. "20261129", "2026-11-29", "2026.1.5" 를 받고, 없는 날짜면 null
export function parseDate(text: string) {
  const value = text.trim();
  const m = /^(\d{4})[-./](\d{1,2})[-./](\d{1,2})$/.exec(value) ?? /^(\d{4})(\d{2})(\d{2})$/.exec(value);
  if (!m) return null;
  const year = Number(m[1]),
    month = Number(m[2]),
    day = Number(m[3]);
  if (year < 2000 || month < 1 || month > 12 || day < 1 || day > daysIn(m[1], m[2])) return null;
  return `${m[1]}-${two(month)}-${two(day)}`;
}

export default function DateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [picking, setPicking] = useState(false);
  const date = parseDate(value);
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <View style={s.box}>
        <TextInput
          accessibilityLabel={`${label} 날짜`}
          style={s.input}
          value={value}
          onChangeText={(t) => onChange(t.replace(/[^\d./-]/g, ''))}
          onBlur={() => date && date !== value && onChange(date)}
          placeholder="YYYY-MM-DD"
          placeholderTextColor="#A3A1B0"
          keyboardType="numbers-and-punctuation"
          maxLength={10}
        />
        <Pressable accessibilityLabel={`${label} 날짜 목록에서 선택`} hitSlop={8} onPress={() => setPicking(true)}>
          <Ionicons name="chevron-down" size={16} color={C.primary} />
        </Pressable>
      </View>
      {picking && (
        <DatePicker
          title={`${label} 날짜`}
          initial={date ?? ymd(new Date())}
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

function DatePicker({
  title,
  initial,
  onCancel,
  onDone,
}: {
  title: string;
  initial: string;
  onCancel: () => void;
  onDone: (date: string) => void;
}) {
  const [year, setYear] = useState(initial.slice(0, 4));
  const [month, setMonth] = useState(initial.slice(5, 7));
  const [day, setDay] = useState(initial.slice(8, 10));
  // 최근 5년과 처음 값의 연도
  const now = new Date().getFullYear();
  const first = Math.min(now - 5, Number(initial.slice(0, 4)));
  const last = Math.max(now, Number(initial.slice(0, 4)));
  const years = Array.from({ length: last - first + 1 }, (_, i) => String(first + i));
  const days = Array.from({ length: daysIn(year, month) }, (_, i) => two(i + 1));
  // 31일을 고른 뒤 2월로 바꾸면 그 달의 마지막 날로 맞춘다
  const shownDay = days.includes(day) ? day : days[days.length - 1];
  const picked = `${year}-${month}-${shownDay}`;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View style={pickerStyles.backdrop}>
        <View style={pickerStyles.sheet}>
          <Text style={pickerStyles.sheetTitle}>{title}</Text>
          <Text style={pickerStyles.sheetValue}>{picked}</Text>
          <View style={pickerStyles.columns}>
            <Column unit="년" items={years} selected={year} onSelect={setYear} />
            <Column unit="월" items={MONTHS} selected={month} onSelect={setMonth} />
            <Column unit="일" items={days} selected={shownDay} onSelect={setDay} />
          </View>
          <View style={pickerStyles.sheetButtons}>
            <Pressable style={pickerStyles.sheetButton} onPress={onCancel}>
              <Text style={pickerStyles.sheetCancel}>취소</Text>
            </Pressable>
            <Pressable style={[pickerStyles.sheetButton, pickerStyles.sheetDone]} onPress={() => onDone(picked)}>
              <Text style={pickerStyles.sheetDoneText}>확인</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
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
  input: { flex: 1, minWidth: 0, height: 42, paddingVertical: 0, fontSize: 14, color: C.text },
});

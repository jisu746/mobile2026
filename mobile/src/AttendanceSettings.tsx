import { useEffect, useState } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text, TextInput } from './font';
import { api, errorText } from './api';
import { C } from './ui';
type Policy = { alertAfterHours: number; graceMinutes: number; autoCloseScheduled: boolean; revision: number };
export default function AttendanceSettings({ storeId }: { storeId: number }) {
  const [open, setOpen] = useState(false),
    [policy, setPolicy] = useState<Policy | null>(null),
    [hours, setHours] = useState('16'),
    [grace, setGrace] = useState('60'),
    [auto, setAuto] = useState(false),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const path = `/api/stores/${storeId}/attendance-policy`;
  useEffect(() => {
    if (!open) return;
    let active = true;
    api<Policy>('GET', path).then(
      (p) => {
        if (active) {
          setPolicy(p);
          setHours(String(p.alertAfterHours));
          setGrace(String(p.graceMinutes));
          setAuto(p.autoCloseScheduled);
        }
      },
      (e) => {
        if (active) setError(e.message);
      },
    );
    return () => {
      active = false;
    };
  }, [open, path]);
  const input = {
    height: 44,
    borderWidth: 1,
    borderColor: '#D8D3E8',
    borderRadius: 10,
    paddingHorizontal: 10,
    fontSize: 14,
    color: C.text,
    fontFamily: 'sans-serif',
  };
  return (
    <View style={{ marginVertical: 12 }}>
      <Pressable
        accessibilityRole="button"
        aria-expanded={open}
        onPress={() => setOpen((v) => !v)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          minHeight: 60,
          paddingHorizontal: 12,
          paddingVertical: 12,
          borderWidth: 1,
          borderColor: C.primary,
          borderRadius: 14,
          backgroundColor: '#F1F0F5',
        }}
      >
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: 10,
            backgroundColor: C.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="alarm-outline" size={19} color="#fff" />
        </View>
        <Text style={{ flex: 1, fontSize: 15, lineHeight: 22, fontWeight: '700', color: C.primary }}>
          퇴근 누락 감지·자동 마감 설정
        </Text>
        <Ionicons name={open ? 'chevron-down' : 'chevron-forward'} size={20} color={C.primary} />
      </Pressable>
      {open && (
        <View style={{ padding: 14, borderWidth: 1, borderColor: '#D8D3E8', borderRadius: 14, marginTop: 10 }}>
          <Text>근무 파트 미정 직원 미퇴근 알림(시간)</Text>
          <TextInput
            style={input}
            keyboardType="number-pad"
            value={hours}
            onChangeText={setHours}
            placeholder="4~48"
            placeholderTextColor="#A3A1B0"
          />
          <Text>예정 종료 후 미퇴근 알림 (분)</Text>
          <TextInput style={input} keyboardType="number-pad" value={grace} onChangeText={setGrace} />
          <Text>예정 종료 시각으로 자동 퇴근 처리</Text>
          <Switch value={auto} onValueChange={setAuto} />

          <Pressable
            accessibilityRole="button"
            disabled={busy || !policy}
            style={{
              height: 46,
              marginTop: 16,
              borderRadius: 12,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: C.primary,
              opacity: busy || !policy ? 0.5 : 1,
            }}
            onPress={async () => {
              if (!policy || busy) return;
              if (!/^\d+$/.test(hours) || !/^\d+$/.test(grace)) {
                setError('숫자로 입력해주세요.');
                return;
              }
              setBusy(true);
              try {
                const p = await api<Policy>('PUT', path, {
                  ...policy,
                  alertAfterHours: Number(hours),
                  graceMinutes: Number(grace),
                  autoCloseScheduled: auto,
                });
                setPolicy(p);
                setError('저장했어요.');
              } catch (e) {
                setError(errorText(e, '저장 실패'));
              } finally {
                setBusy(false);
              }
            }}
          >
            <Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>{busy ? '저장 중…' : '설정 저장'}</Text>
          </Pressable>
          <Text>{error}</Text>
        </View>
      )}
    </View>
  );
}

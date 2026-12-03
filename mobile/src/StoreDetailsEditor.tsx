import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text, TextInput } from './font';
import { api, errorText } from './api';
import { C } from './ui';
import TimeField, { normalizeTime } from './TimeField';
type Info = {
  name: string;
  type: string;
  branch: string | null;
  address: string;
  addressDetail: string | null;
  openTime: string;
  closeTime: string;
  revision: number;
};
const FIELDS = [
  ['name', '매장 이름'],
  ['branch', '지점명'],
  ['address', '주소'],
  ['addressDetail', '상세 주소'],
] as const;
const input = {
  height: 44,
  borderWidth: 1,
  borderColor: '#D8D3E8',
  borderRadius: 10,
  paddingHorizontal: 10,
  paddingVertical: 0,
  marginTop: 6,
  marginBottom: 10,
  fontSize: 14,
  color: C.text,
};
export default function StoreDetailsEditor({ storeId, onSaved }: { storeId: number; onSaved: () => Promise<void> }) {
  const [open, setOpen] = useState(false),
    [data, setData] = useState<Info | null>(null),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false);
  const path = `/api/stores/${storeId}/details`;
  useEffect(() => {
    if (!open) return;
    let alive = true;
    api<Info>('GET', path).then(
      (v) => alive && setData({ ...v, openTime: v.openTime ?? '', closeTime: v.closeTime ?? '' }),
      (e) => alive && setMessage(e.message),
    );
    return () => {
      alive = false;
    };
  }, [path, open]);
  const save = async () => {
    if (!data || busy) return;
    const openTime = normalizeTime(data.openTime),
      closeTime = normalizeTime(data.closeTime, true);
    if (!openTime || !closeTime) {
      setMessage('영업 시간을 00:00~24:00 로 입력해주세요.');
      return;
    }
    setBusy(true);
    try {
      setData(await api<Info>('PUT', path, { ...data, openTime, closeTime }));
      await onSaved().catch(() => {});
      setMessage('매장 정보를 저장했어요.');
    } catch (e) {
      setMessage(errorText(e, '저장 실패'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ marginTop: 12 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="매장 정보·영업시간"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((v) => !v)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: 12,
          minHeight: 60,
          paddingVertical: 12,
          borderWidth: 1,
          borderColor: '#E4E2EC',
          borderRadius: 14,
          backgroundColor: '#fff',
        }}
      >
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: 10,
            backgroundColor: '#F1F0F5',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="storefront-outline" size={18} color={C.primary} />
        </View>
        <Text style={{ flex: 1, fontSize: 15, lineHeight: 22, fontWeight: '700', color: C.text }}>
          매장 정보·영업시간
        </Text>
        <Ionicons name={open ? 'chevron-down' : 'chevron-forward'} size={20} color="#5E5C6B" />
      </Pressable>
      {open && (
        <View style={{ marginTop: 10, borderWidth: 1, borderColor: '#E4E2EC', borderRadius: 14, padding: 14 }}>
          {data && (
            <>
              {FIELDS.map(([field, label]) => (
                <View key={field}>
                  <Text>{label}</Text>
                  <TextInput
                    style={input}
                    value={data[field] ?? ''}
                    onChangeText={(v) => setData({ ...data, [field]: v })}
                  />
                </View>
              ))}
              <Text style={{ fontSize: 15, fontWeight: '700', color: C.text, marginTop: 10 }}>영업 시간</Text>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginTop: 10 }}>
                <TimeField label="시작" value={data.openTime} onChange={(openTime) => setData({ ...data, openTime })} />
                <Text style={{ lineHeight: 44, color: '#686373' }}>~</Text>
                <TimeField
                  label="종료"
                  allow24
                  value={data.closeTime}
                  onChange={(closeTime) => setData({ ...data, closeTime })}
                />
              </View>
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => void save()}
                style={{
                  height: 46,
                  marginTop: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 12,
                  backgroundColor: C.primary,
                  opacity: busy ? 0.5 : 1,
                }}
              >
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#fff' }}>
                  {busy ? '저장 중…' : '매장 정보 저장'}
                </Text>
              </Pressable>
            </>
          )}
          {!!message && <Text style={{ marginTop: 10, color: C.primary, fontSize: 12 }}>{message}</Text>}
        </View>
      )}
    </View>
  );
}

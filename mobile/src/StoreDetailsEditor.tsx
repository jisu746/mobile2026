import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text, TextInput } from './font';
import { api, errorText } from './api';
import { C } from './ui';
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
export default function StoreDetailsEditor({ storeId }: { storeId: number }) {
  const [open, setOpen] = useState(false),
    [data, setData] = useState<Info | null>(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const path = `/api/stores/${storeId}/details`;
  useEffect(() => {
    if (!open) return;
    let alive = true;
    api<Info>('GET', path).then(
      (v) => {
        if (alive) {
          setData(v);
        }
      },
      (e) => {
        if (alive) setError(e.message);
      },
    );
    return () => {
      alive = false;
    };
  }, [path, open]);
  return (
    <View style={{ marginTop: 14 }}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        style={{ borderWidth: 1, borderColor: '#E4E2EC', borderRadius: 14, padding: 16 }}
      >
        <Text style={{ fontSize: 15, fontWeight: '700', color: C.text }}>
          매장 정보·영업시간 {open ? '⌄' : '〉'}
        </Text>
      </Pressable>
      {open && data && (
        <View style={{ padding: 12 }}>
          {(['name', 'type', 'branch', 'address', 'addressDetail', 'openTime', 'closeTime'] as const).map(
            (field, i) => (
              <View key={field}>
                <Text style={{ fontSize: 13 }}>
                  {['매장 이름', '업종', '지점명', '주소', '상세 주소', '영업 시작 HH:mm', '영업 종료 HH:mm'][i]}
                </Text>
                <TextInput
                  style={{
                    height: 44,
                    borderWidth: 1,
                    borderColor: '#D8D3E8',
                    borderRadius: 10,
                    paddingHorizontal: 10,
                    marginVertical: 6,
                    color: C.text,
                  }}
                  value={data[field] ?? ''}
                  onChangeText={(v) => setData({ ...data, [field]: v })}
                />
              </View>
            ),
          )}
          <Pressable
            disabled={busy}
            onPress={async () => {
              if (busy) return;
              setBusy(true);
              try {
                const result = await api<Info>('PUT', path, data);
                setData(result);
                setError('매장 정보를 저장했어요. 매장 이름은 다시 로그인하면 상단에도 반영돼요.');
              } catch (e) {
                setError(errorText(e, '저장 실패'));
              } finally {
                setBusy(false);
              }
            }}
          >
            <Text style={{ paddingVertical: 12, color: C.primary, fontWeight: '700' }}>
              {busy ? '처리 중…' : '매장 정보 저장'}
            </Text>
          </Pressable>
        </View>
      )}
      {open && !!error && <Text style={{ padding: 12, color: C.primary, fontSize: 12 }}>{error}</Text>}
    </View>
  );
}

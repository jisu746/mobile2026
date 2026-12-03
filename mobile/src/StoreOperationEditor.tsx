import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { Text, TextInput } from './font';
import { C } from './ui';
import TimeField, { normalizeTime } from './TimeField';
import { getStoreSetupSettings, saveStoreSetupSettings, StoreSetupSettings } from './storeSetupRepository';
import { errorText } from './api';
export default function StoreOperationEditor({ storeId }: { storeId: number }) {
  const [open, setOpen] = useState(false),
    [data, setData] = useState<StoreSetupSettings | null>(null),
    [days, setDays] = useState('3'),
    [count, setCount] = useState('3'),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!open) return;
    let alive = true;
    getStoreSetupSettings(storeId).then(
      (v) => {
        if (alive && v) {
          setData(v);
          setDays(String(v.expirationAlertDays));
          setCount(String(v.lowStockThresholdCount));
          setMessage('');
        }
      },
      (e) => {
        if (alive) setMessage(e.message);
      },
    );
    return () => {
      alive = false;
    };
  }, [open, storeId, retry]);
  const input = {
    height: 44,
    borderWidth: 1,
    borderColor: '#D8D3E8',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 0,
    marginTop: 6,
    fontSize: 14,
    color: C.text,
    fontFamily: 'sans-serif',
  };
  const link = { fontSize: 13, lineHeight: 20, color: C.primary, paddingVertical: 10 };
  const button = {
    flex: 1,
    height: 46,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 4,
    borderRadius: 12,
  };
  const outline = { borderWidth: 1, borderColor: C.primary, backgroundColor: '#fff' };
  return (
    <View style={{ marginTop: 12 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="매장 알림 기준·근무 파트 설정"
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
          <Ionicons name="settings-outline" size={18} color={C.primary} />
        </View>
        <Text style={{ flex: 1, fontSize: 15, lineHeight: 22, fontWeight: '700', color: C.text }}>
          매장 알림 기준·근무 파트 설정
        </Text>
        <Ionicons name={open ? 'chevron-down' : 'chevron-forward'} size={20} color="#5E5C6B" />
      </Pressable>
      {open && (
        <View style={{ marginTop: 10, borderWidth: 1, borderColor: '#E4E2EC', borderRadius: 14, padding: 14 }}>
          {data && (
            <>
              <Text>유통기한 며칠 전부터 알릴까요? (0~365일)</Text>
              <TextInput style={input} keyboardType="number-pad" value={days} onChangeText={setDays} />
              <Text>재고 부족 기본 기준 (개 이하)</Text>
              <TextInput style={input} keyboardType="number-pad" value={count} onChangeText={setCount} />
              
              <Text style={{ fontSize: 15, fontWeight: '700', color: C.text, marginTop: 20 }}>근무 파트</Text>
              {data.workParts.map((p, i) => (
                <View
                  key={p.id}
                  style={{ marginTop: 10, borderWidth: 1, borderColor: '#E4E2EC', borderRadius: 12, padding: 12 }}
                >
                  <TextInput
                    accessibilityLabel={`파트 ${i + 1} 이름`}
                    style={[input, { marginTop: 0 }]}
                    value={p.name}
                    onChangeText={(name) =>
                      setData({ ...data, workParts: data.workParts.map((v, n) => (n === i ? { ...v, name } : v)) })
                    }
                    placeholder="파트 이름"
                  />
                  <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginTop: 10 }}>
                    <TimeField
                      label="시작"
                      value={p.start}
                      onChange={(start) =>
                        setData({ ...data, workParts: data.workParts.map((v, n) => (n === i ? { ...v, start } : v)) })
                      }
                    />
                    <Text style={{ lineHeight: 44, color: '#686373' }}>~</Text>
                    <TimeField
                      label="종료"
                      allow24
                      value={p.end}
                      onChange={(end) =>
                        setData({ ...data, workParts: data.workParts.map((v, n) => (n === i ? { ...v, end } : v)) })
                      }
                    />
                  </View>
                  {data.workParts.length > 1 && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`파트 ${i + 1} 삭제`}
                      onPress={() => setData({ ...data, workParts: data.workParts.filter((_, n) => n !== i) })}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        height: 40,
                        marginTop: 12,
                        borderRadius: 10,
                        backgroundColor: '#FDECEA',
                        borderWidth: 1,
                        borderColor: '#F3B9B3',
                      }}
                    >
                      <Ionicons name="trash-outline" size={16} color="#D93025" />
                      <Text style={{ fontSize: 13, fontWeight: '700', color: '#D93025' }}>파트 삭제</Text>
                    </Pressable>
                  )}
                </View>
              ))}
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
                <Pressable
                  accessibilityRole="button"
                  disabled={data.workParts.length >= 20}
                  onPress={() =>
                    setData({
                      ...data,
                      workParts: [
                        ...data.workParts,
                        { id: 'part-' + Date.now(), name: '새 파트', start: '09:00', end: '18:00' },
                      ],
                    })
                  }
                  style={[button, outline, data.workParts.length >= 20 && { opacity: 0.4 }]}
                >
                  <Ionicons name="add" size={18} color={C.primary} />
                  <Text style={{ fontSize: 14, fontWeight: '700', color: C.primary }}>근무 파트 추가</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={async () => {
                    if (busy) return;
                    if (!/^\d+$/.test(days) || !/^\d+$/.test(count)) {
                      setMessage('알림 기준은 정수로 입력해주세요.');
                      return;
                    }
                    // 직접 입력한 시각을 HH:mm 으로 맞춘다. 틀린 파트가 있으면 저장하지 않는다
                    const workParts = [];
                    for (const [i, part] of data.workParts.entries()) {
                      const start = normalizeTime(part.start),
                        end = normalizeTime(part.end, true);
                      if (!start || !end) {
                        setMessage(`파트 ${i + 1}의 시각을 00:00~24:00 로 입력해주세요.`);
                        return;
                      }
                      workParts.push({ ...part, start, end });
                    }
                    setBusy(true);
                    try {
                      const saved = await saveStoreSetupSettings(storeId, {
                        ...data,
                        workParts,
                        expirationAlertDays: Number(days),
                        lowStockThresholdCount: Number(count),
                      });
                      setData(saved);
                      setMessage('매장 계정에 저장했어요.');
                    } catch (e) {
                      setMessage(errorText(e, '저장 실패'));
                    } finally {
                      setBusy(false);
                    }
                  }}
                  style={[button, { backgroundColor: C.primary }, busy && { opacity: 0.5 }]}
                >
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#fff' }}>
                    {busy ? '저장 중…' : '매장 설정 저장'}
                  </Text>
                </Pressable>
              </View>
              <Pressable
                disabled={busy}
                onPress={async () => {
                  try {
                    const raw = await AsyncStorage.getItem(`storeSetupSettings:${storeId}`);
                    if (!raw) {
                      setMessage('이 기기에 이전 설정이 없어요.');
                      return;
                    }
                    const old = JSON.parse(raw) as StoreSetupSettings;
                    if (
                      !Array.isArray(old.workParts) ||
                      !Number.isInteger(old.expirationAlertDays) ||
                      !Number.isInteger(old.lowStockThresholdCount)
                    )
                      throw Error('기존 설정 형식을 확인해주세요.');
                    setData({ ...old, revision: data.revision });
                    setDays(String(old.expirationAlertDays));
                    setCount(String(old.lowStockThresholdCount));
                    setMessage('이전 설정을 불러왔어요. 내용을 확인한 뒤 저장해주세요.');
                  } catch (e) {
                    setMessage(errorText(e, '불러오기 실패'));
                  }
                }}
              >
                <Text style={link}>이 기기의 이전 설정 불러오기</Text>
              </Pressable>
            </>
          )}
          <Text style={{ fontSize: 12, lineHeight: 20, color: C.primary }}>{message}</Text>
          {!data && (
            <Pressable onPress={() => setRetry((v) => v + 1)}>
              <Text style={link}>다시 불러오기</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

// 발주 계획 상세: 발주 상태를 확인하고 발주 완료로 표시한다. 입고는 바코드 입고에서 한다
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { Text } from './font';
import { api, errorText } from './api';
import { C } from './ui';
type Plan = {
  id: number;
  status: string;
  revision: number;
  orderedAt: string | null;
  items: { barcode: string; name: string; quantity: number }[];
};
export const orderStatus = (value: string) => (value === 'ORDERED' ? '발주 완료' : '발주 전');
export default function OrderReceiving({
  storeId,
  planId,
  onClose,
}: {
  storeId: number;
  planId: number;
  onClose: () => void;
}) {
  const [plan, setPlan] = useState<Plan | null>(null),
    [version, setVersion] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const lock = useRef(false);
  const root = `/api/stores/${storeId}/order-plans/${planId}`;
  useEffect(() => {
    let alive = true;
    api<Plan>('GET', root).then(
      (p) => {
        if (alive) {
          setPlan(p);
          setError('');
        }
      },
      (e) => {
        if (alive) setError(e.message);
      },
    );
    return () => {
      alive = false;
    };
  }, [root, version]);
  const submit = async () => {
    if (!plan || lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      await api('POST', root + '/submit', { revision: plan.revision });
      setVersion((v) => v + 1);
    } catch (e) {
      setError(errorText(e, '저장 실패'));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  return (
    <Modal
      visible
      animationType="slide"
      onRequestClose={() => {
        if (!busy) onClose();
      }}
    >
      <View style={{ flex: 1, backgroundColor: 'white', paddingTop: 34 }}>
        <Pressable disabled={busy} onPress={onClose}>
          <Text style={{ padding: 18, color: C.primary, fontSize: 18, fontWeight: '700' }}>〈 발주 #{planId}</Text>
        </Pressable>
        <ScrollView contentContainerStyle={{ padding: 18, gap: 14, paddingBottom: 40 }}>
          {!!error && (
            <Text style={{ color: '#B3261E', lineHeight: 22 }}>
              {error}
              <Text onPress={() => setVersion((v) => v + 1)}>{'\n'}다시 불러오기</Text>
            </Text>
          )}
          {plan && (
            <>
              <Text style={{ fontSize: 20, fontWeight: '700', color: C.primary }}>{orderStatus(plan.status)}</Text>
              {plan.status === 'DRAFT' ? (
                <>
                  <Text style={{ lineHeight: 23 }}>
                    업체에 주문한 뒤 아래 버튼을 눌러 주세요. 이 버튼은 주문을 대신 보내지 않아요.
                  </Text>
                  <Pressable
                    disabled={busy}
                    onPress={() => void submit()}
                    style={{ padding: 16, backgroundColor: C.primary, borderRadius: 12 }}
                  >
                    <Text style={{ color: 'white', textAlign: 'center' }}>주문했어요 · 발주 완료 표시</Text>
                  </Pressable>
                </>
              ) : (
                <Text style={{ lineHeight: 23 }}>
                  {plan.orderedAt?.replace('T', ' ')} 발주 완료{'\n'}물건이 도착하면 바코드 입고로 등록해 주세요.
                </Text>
              )}
              {plan.items.map((i) => (
                <View
                  key={i.barcode}
                  style={{ padding: 14, borderWidth: 1, borderColor: '#E4E2EC', borderRadius: 14, gap: 8 }}
                >
                  <Text style={{ fontWeight: '700' }}>{i.name}</Text>
                  <Text style={{ fontSize: 13 }}>주문 {i.quantity}개</Text>
                </View>
              ))}
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text, TextInput } from './font';
import { api, errorText } from './api';
import { C } from './ui';
import AutomaticPayroll from './AutomaticPayroll';
type Line = {
  id: number;
  kind: string;
  reason: string;
  amount: number;
  calculation: string;
  actor: string;
  createdAt: string;
  cancelled: boolean;
  cancelReason: string | null;
  automatic?: boolean;
};
type Summary = {
  period: string;
  basePay: number;
  additions: number;
  deductions: number;
  netPay: number;
  activeSessions: number;
  finalized: boolean;
  finalizedBy: string | null;
  finalizedAt: string | null;
  entries: Line[];
};
const kinds = [
  ['WEEKLY', '주휴 수당'],
  ['OVERTIME', '연장 가산'],
  ['NIGHT', '야간 가산'],
  ['HOLIDAY', '휴일 가산'],
  ['DEDUCTION', '공제'],
  ['WAGE_CORRECTION', '시급 정정 차액'],
  ['OTHER', '기타 지급'],
];
const won = (n: number) => n.toLocaleString('ko-KR') + '원';
const periodNow = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
export default function PayrollSettlement({
  storeId,
  memberId,
  period,
  initiallyOpen = false,
}: {
  storeId: number;
  memberId?: number;
  period: string;
  initiallyOpen?: boolean;
}) {
  const working = useRef(false);
  const owner = memberId !== undefined;
  const path = owner ? `/api/stores/${storeId}/staff/${memberId}/payroll` : `/api/stores/${storeId}/payroll/me`;
  const [data, setData] = useState<Summary | null>(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [open, setOpen] = useState(initiallyOpen),
    [version, setVersion] = useState(0);
  const [confirmed, setConfirmed] = useState(false),
    [cancelId, setCancelId] = useState<number | null>(null),
    [cancelReason, setCancelReason] = useState('');
  useEffect(() => {
    let alive = true;
    setData(null);
    setError('');
    setConfirmed(false);
    api<Summary>('GET', `${path}?month=${period}`).then(
      (v) => {
        if (alive) setData(v);
      },
      (e) => {
        if (alive) setError(e.message);
      },
    );
    return () => {
      alive = false;
    };
  }, [path, period, version]);
  const run = async (suffix: string, payload: unknown) => {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setError('');
    try {
      setData(await api<Summary>('POST', `${path}${suffix}?month=${period}`, payload));
      setCancelId(null);
      setCancelReason('');
    } catch (e) {
      setError(errorText(e, '급여 저장 실패'));
    } finally {
      working.current = false;
      setBusy(false);
    }
  };
  const input = {
    height: 44,
    borderWidth: 1,
    borderColor: '#D8D3E8',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 0,
    marginTop: 8,
    fontSize: 14,
    color: C.text,
    ...(Platform.OS === 'android' ? { fontFamily: 'sans-serif', includeFontPadding: false } : {}),
  };
  const link = { fontSize: 13, lineHeight: 21, color: C.primary, paddingVertical: 10 };
  const note = { fontSize: 12, lineHeight: 20, color: '#686373' };
  return (
    <View style={{ marginTop: 14 }}>
      <Pressable
        accessibilityRole="button"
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
          <Ionicons name="receipt-outline" size={18} color={C.primary} />
        </View>
        <Text style={{ flex: 1, fontSize: 15, lineHeight: 22, fontWeight: '700', color: C.text }}>
          수당·공제·급여 명세
        </Text>
        <Ionicons name={open ? 'chevron-down' : 'chevron-forward'} size={20} color="#5E5C6B" />
      </Pressable>
      {open && (
        <View style={{ marginTop: 10, borderWidth: 1, borderColor: '#E4E2EC', borderRadius: 14, padding: 14 }}>
          {!!error && (
            <>
              <Text style={{ color: '#B3261E', fontSize: 12, lineHeight: 20 }}>{error}</Text>
              <Pressable onPress={() => setVersion((v) => v + 1)}>
                <Text style={link}>다시 불러오기</Text>
              </Pressable>
            </>
          )}
          {!data && !error && <Text style={note}>급여 항목을 불러오는 중…</Text>}
          {data && (
            <>
              <Text style={note}>
                {period} · {data.finalized ? '확정' : '미확정'}
              </Text>
              <Text style={note}>기본급 {won(data.basePay)}</Text>
              <Text style={note}>
                추가 지급 {won(data.additions)} · 공제 {won(data.deductions)}
              </Text>
              <Text style={{ fontSize: 20, lineHeight: 30, color: C.primary, fontWeight: '700' }}>
                지급 예상 {won(data.netPay)}
              </Text>
              {!!data.activeSessions && (
                <Text style={{ ...note, color: '#B3261E' }}>
                  근무 중 {data.activeSessions}건은 이 명세 기본급에서 제외했어요.
                </Text>
              )}
              
              {owner && (
                <AutomaticPayroll
                  storeId={storeId}
                  memberId={memberId!}
                  period={period}
                  onApplied={() => setVersion((v) => v + 1)}
                />
              )}
              {data.entries.map((e) => (
                <View
                  key={e.id}
                  style={{
                    borderTopWidth: 1,
                    borderTopColor: '#E4E2EC',
                    paddingTop: 10,
                    marginTop: 10,
                    opacity: e.cancelled ? 0.5 : 1,
                  }}
                >
                  <Text>
                    {kinds.find((k) => k[0] === e.kind)?.[1]} · {won(e.amount)} {e.cancelled ? '(취소)' : ''}
                  </Text>
                  <Text style={note}>
                    {e.reason}
                    {'\n'}
                    {e.calculation}
                    {'\n'}
                    {e.actor} · {e.createdAt.replace('T', ' ')}
                    {e.cancelled ? `\n취소 사유: ${e.cancelReason}` : ''}
                  </Text>
                  {owner && !data.finalized && !e.cancelled && !e.automatic && (
                    <Pressable onPress={() => setCancelId(e.id)}>
                      <Text style={link}>항목 취소</Text>
                    </Pressable>
                  )}
                  {cancelId === e.id && (
                    <>
                      <TextInput
                        style={input}
                        value={cancelReason}
                        onChangeText={setCancelReason}
                        maxLength={200}
                        placeholder="취소 사유"
                      />
                      <Pressable
                        disabled={busy || !cancelReason.trim()}
                        onPress={() => void run(`/entries/${e.id}/cancel`, { reason: cancelReason })}
                      >
                        <Text style={link}>취소 기록 저장</Text>
                      </Pressable>
                    </>
                  )}
                </View>
              ))}
              {data.finalized ? (
                <Text style={note}>
                  확정: {data.finalizedBy} · {data.finalizedAt?.replace('T', ' ')}
                </Text>
              ) : (
                owner &&
                period < periodNow() && (
                  <>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
                      <Switch value={confirmed} onValueChange={setConfirmed} />
                      <Text style={{ ...note, flex: 1 }}>급여 내용을 확인했어요.</Text>
                    </View>
                    <Pressable
                      disabled={busy || !confirmed}
                      onPress={() =>
                        void run('/finalize', {
                          attendanceConfirmed: true,
                          allowancesConfirmed: true,
                          deductionsConfirmed: true,
                        })
                      }
                    >
                      <Text style={{ ...link, opacity: confirmed ? 1 : 0.4 }}>확인한 급여 명세 확정</Text>
                    </Pressable>
                  </>
                )
              )}
            </>
          )}
        </View>
      )}
    </View>
  );
}

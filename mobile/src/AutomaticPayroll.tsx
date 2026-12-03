import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from './font';
import { api, errorText } from './api';
import { C } from './ui';
import { ymd, MIN_WAGE } from './work';
import { scheduleRepository } from './scheduleRepository';

type Pause = { from: string; to: string };
type Work = { id: number; from: string; to: string | null; wage: number | null; breakRevision?: number; breaks?: string | null };
type Settings = Record<string, unknown> & { fiveOrMore: boolean | null; weekStart: number };
type Data = {
  revision: number;
  settings: Settings;
  records: Work[];
  result: { items: { kind: string; label: string; amount: number }[]; blockers: string[] };
  hash: string;
  applied: boolean;
  finalized: boolean;
};

// 법정 최소 기준: 휴게는 기록 그대로, 주 소정시간은 실제 근무(주 40시간 한도), 약정은 법정 1일 8시간·주 40시간
async function legalSettings(d: Data, fiveOrMore: boolean, storeId: number, memberId: number, period: string) {
  const first = d.settings.weekStart % 7;
  const weekOf = (date: Date) => {
    const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    start.setDate(start.getDate() - ((start.getDay() - first + 7) % 7));
    return start;
  };
  const shifts = await scheduleRepository.list(storeId, String(memberId), period).catch(() => []);
  const worked = new Set(d.records.map((r) => ymd(new Date(r.from))));
  const today = ymd(new Date());
  const weeks = new Map<string, { hours: number; wage: number; end: Date }>();
  for (const r of d.records) {
    const start = weekOf(new Date(r.from));
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    const w = weeks.get(ymd(start)) ?? { hours: 0, wage: MIN_WAGE, end };
    if (r.to) {
      const pauses: Pause[] = r.breaks ? JSON.parse(r.breaks) : [];
      const rest = pauses.reduce((n, p) => n + (new Date(p.to).getTime() - new Date(p.from).getTime()), 0);
      w.hours += (new Date(r.to).getTime() - new Date(r.from).getTime() - rest) / 3600000;
    }
    w.wage = r.wage ?? w.wage;
    weeks.set(ymd(start), w);
  }
  return {
    ...d.settings,
    fiveOrMore,
    voluntaryPremiums: false,
    adultHourlyOrdinaryConfirmed: true,
    partTime: true,
    holidays: [],
    holidaysConfirmed: true,
    work: d.records.map((r) => ({
      id: r.id,
      breaksConfirmed: true,
      breaks: r.breaks ? (JSON.parse(r.breaks) as Pause[]) : [],
      agreedDailyMinutes: 480,
      breakRevision: r.breakRevision ?? 0,
    })),
    weeks: [...weeks.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, w]) => {
        const days = [...Array(7)].map((_, i) => {
          const day = new Date(w.end);
          day.setDate(w.end.getDate() - 6 + i);
          return ymd(day);
        });
        const missed = shifts.some((s) => days.includes(s.date) && s.date < today && !worked.has(s.date));
        return {
          holiday: ymd(w.end),
          prescribedHours: Math.min(40, Math.round(w.hours * 100) / 100),
          averagingWeeks: 1,
          normalWorkerDays: 5,
          wage: w.wage,
          attendanceConfirmed: true,
          fullAttendance: !missed,
          workedAtLeastOneDay: true,
          employmentWholeWeek: true,
          agreedWeeklyMinutes: 2400,
          normalDayHours: null,
          key,
        };
      })
      .map(({ key: _key, ...w }) => w),
  };
}

export default function AutomaticPayroll({
  storeId,
  memberId,
  period,
  onApplied,
}: {
  storeId: number;
  memberId: number;
  period: string;
  onApplied: () => void;
}) {
  const path = `/api/stores/${storeId}/staff/${memberId}/payroll/automatic`;
  const [data, setData] = useState<Data | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    working = useRef(false);
  // 고른 기준으로 법정 최소 계산을 저장하고, 막힌 항목이 없으면 곧바로 명세에 반영한다
  const run = async (fiveOrMore: boolean, d: Data) => {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setError('');
    try {
      const settings = await legalSettings(d, fiveOrMore, storeId, memberId, period);
      let next = await api<Data>('PUT', `${path}?month=${period}`, { revision: d.revision, settings });
      setData(next);
      if (!next.finalized && !next.applied && !next.result.blockers.length) {
        next = await api<Data>('POST', `${path}/apply?month=${period}`, { hash: next.hash });
        setData(next);
        onApplied();
      }
    } catch (e) {
      setError(errorText(e, '자동 계산 실패'));
    } finally {
      working.current = false;
      setBusy(false);
    }
  };
  useEffect(() => {
    let live = true;
    setData(null);
    api<Data>('GET', `${path}?month=${period}`).then(
      (d) => {
        if (!live) return;
        setData(d);
        if (d.settings.fiveOrMore != null && !d.finalized && !d.applied) void run(d.settings.fiveOrMore, d);
      },
      (e) => live && setError(e.message),
    );
    return () => {
      live = false;
    };
  }, [path, period]);
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: '#E4E2EC', paddingTop: 12, marginTop: 12 }}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[true, false].map((v) => {
          const on = data?.settings.fiveOrMore === v;
          return (
            <Pressable
              key={String(v)}
              accessibilityRole="button"
              disabled={!data || busy || data.finalized}
              onPress={() => data && void run(v, data)}
              style={{
                flex: 1,
                height: 46,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 12,
                borderWidth: 1,
                borderColor: C.primary,
                backgroundColor: on ? C.primary : '#fff',
                opacity: !data || busy ? 0.5 : 1,
              }}
            >
              <Text style={{ fontSize: 14, fontWeight: '700', color: on ? '#fff' : C.primary }}>
                상시 {v ? '5인 이상' : '5인 미만'}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {!!error && <Text style={{ marginTop: 8, fontSize: 12, color: '#B3261E' }}>{error}</Text>}
      {data?.settings.fiveOrMore != null &&
        data.result.items
          .filter((item) => item.amount)
          .map((item) => (
            <Text key={item.kind} style={{ marginTop: 6, fontSize: 13, color: C.text }}>
              {item.label}: {item.amount.toLocaleString('ko-KR')}원
            </Text>
          ))}
      {data?.settings.fiveOrMore != null &&
        data.result.blockers.map((message, i) => (
          <Text key={i} style={{ marginTop: 6, fontSize: 12, color: '#B3261E' }}>
            • {message}
          </Text>
        ))}
    </View>
  );
}

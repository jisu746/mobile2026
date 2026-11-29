// 프로필 아이콘에서 열리는 매장 변경 시트 (사장님·직원 공통)
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Text } from './font';
import { Ionicons } from '@expo/vector-icons';
import { Account } from './auth';
import { C } from './ui';
import { currentShift } from './work';

type Props = { acc: Account; onSelect: (i: number) => void; onAdd: () => void; onClose: () => void };

export default function StoreSwitcher({ acc, onSelect, onAdd, onClose }: Props) {
  const owner = acc.role === 'owner';
  // 직원: 근무 중인 매장의 순번. 없으면 -1, 확인 중이면 null
  const [working, setWorking] = useState<number | null>(owner ? -1 : null);
  const [target, setTarget] = useState<number | null>(null); // 이동 전에 확인받을 매장

  useEffect(() => {
    if (owner) return;
    let active = true;
    Promise.all(acc.stores.map((st) => currentShift(st.id ?? 0))).then(
      (list) => active && setWorking(list.findIndex((r) => r.clockedAt)),
      () => active && setWorking(-1),
    );
    return () => {
      active = false;
    };
  }, []);

  const choose = (i: number) => {
    if (working !== null && working >= 0 && i !== working && i !== acc.current) setTarget(i);
    else onSelect(i);
  };

  if (target !== null)
    return (
      <View style={StyleSheet.absoluteFill}>
        <Pressable style={s.backdrop} onPress={onClose} />
        <View style={s.sheet}>
          <View style={s.handle} />
          <Text style={s.title}>매장 화면 이동</Text>
          <Text style={s.confirmText}>
            '{acc.stores[working ?? 0]?.name}'에서는 계속 근무 중이에요.{'\n'}'{acc.stores[target]?.name}' 화면으로
            이동할까요?
          </Text>
          <View style={s.buttons}>
            <Pressable accessibilityRole="button" style={s.button} onPress={() => setTarget(null)}>
              <Text style={s.name}>취소</Text>
            </Pressable>
            <Pressable accessibilityRole="button" style={[s.button, s.primary]} onPress={() => onSelect(target)}>
              <Text style={[s.name, { color: '#fff' }]}>이동</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );

  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable style={s.backdrop} onPress={onClose} />
      <View style={s.sheet}>
        <View style={s.handle} />
        <Text style={s.title}>매장 변경</Text>
        {acc.stores.map((st, i) => (
          <Pressable key={i} disabled={working === null} style={s.row} onPress={() => choose(i)}>
            {owner ? (
              <Image
                source={require('../assets/storemate-store-icon.png')}
                style={{ width: 20, height: 20 }}
                resizeMode="contain"
                accessibilityLabel="StoreMate"
              />
            ) : (
              <Ionicons name="storefront-outline" size={20} color={C.primary} />
            )}
            <View style={{ flex: 1 }}>
              <Text style={s.name}>{st.name}</Text>
              {!!st.type && <Text style={s.type}>{st.type}</Text>}
            </View>
            {i === working && <Text style={s.badge}>근무 중</Text>}
            {i === acc.current ? (
              <Ionicons name="checkmark-circle" size={22} color={C.primary} />
            ) : (
              <View style={s.radio} />
            )}
          </Pressable>
        ))}
        <Pressable style={[s.row, s.add]} onPress={onAdd}>
          <Ionicons name="add-circle-outline" size={20} color={C.primary} />
          <Text style={[s.name, { color: C.primary }]}>{owner ? '새 매장 등록하기' : '다른 매장에 참여하기'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(28,27,34,0.4)' },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
  },
  handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: '#E1DFEA', marginBottom: 14 },
  title: { fontSize: 17, fontWeight: '800', color: C.text, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
  add: { borderTopWidth: 1, borderTopColor: '#EEEDF3', marginTop: 4 },
  name: { fontSize: 15, fontWeight: '700', color: C.text },
  type: { fontSize: 11.5, color: '#828282', marginTop: 1 },
  badge: {
    fontSize: 11.5,
    fontWeight: '700',
    color: C.primary,
    backgroundColor: '#EFEBFC',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  confirmText: { fontSize: 14, lineHeight: 22, color: C.text, marginTop: 4 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 18 },
  button: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: '#F1F0F5',
  },
  primary: { backgroundColor: C.primary },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: '#D5D3DF' },
});

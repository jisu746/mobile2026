// 직원의 근로계약서 보기 화면 (MY 와 알림에서 열린다)
import { useEffect, useState } from 'react';
import { BackHandler, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './font';
import { errorText } from './api';
import { Contract, contractImage, getMyContract } from './contracts';
import { C } from './ui';

export default function StaffContractScreen({
  stores,
  showStoreName,
  onBack,
}: {
  stores: { id: number; name: string }[];
  showStoreName: boolean; // 여러 업장을 함께 보여줄 때 업장 이름 표시
  onBack: () => void;
}) {
  const [contracts, setContracts] = useState<(Contract | null)[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const storeKey = stores.map((st) => st.id).join(',');
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all(stores.map((st) => getMyContract(st.id)))
      .then((values) => {
        if (active) setContracts(values);
      })
      .catch((e) => {
        if (active) setError(errorText(e, '계약서를 불러오지 못했어요.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [storeKey]);

  // 안드로이드 뒤로가기로 계약서 화면만 닫는다
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  return (
    <View style={s.root}>
      <View style={s.header}>
        <Pressable accessibilityLabel="뒤로" onPress={onBack} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.text} />
        </Pressable>
        <Text style={s.title}>근로계약서</Text>
      </View>
      <ScrollView contentContainerStyle={s.body}>
        {loading ? (
          <Text style={s.message}>계약서를 확인하고 있어요.</Text>
        ) : error ? (
          <Text style={s.message}>{error}</Text>
        ) : (
          stores.map((st, i) => {
            const contract = contracts[i];
            return (
              <View key={st.id}>
                {showStoreName && <Text style={s.section}>{st.name}</Text>}
                {contract ? (
                  <>
                    <Text style={s.date}>등록일 {new Date(contract.registeredAt).toLocaleDateString('ko-KR')}</Text>
                    <Image source={{ uri: contractImage(contract) }} style={s.image} resizeMode="contain" />
                  </>
                ) : (
                  <Text style={s.message}>등록된 근로계약서가 없어요. 사장님이 계약서를 등록하면 여기에 표시돼요.</Text>
                )}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  header: { height: 48, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, gap: 12 },
  title: { lineHeight: 26, fontSize: 18, fontWeight: '700', color: C.text },
  body: { paddingHorizontal: 20, paddingVertical: 18, flexGrow: 1 },
  section: { fontSize: 17, fontWeight: '700', color: C.text, marginTop: 26, marginBottom: 12 },
  message: { fontSize: 14, lineHeight: 21, color: '#5E5C6B', textAlign: 'center', marginTop: 30 },
  date: { fontSize: 13, color: '#5E5C6B', marginBottom: 12 },
  image: { width: '100%', height: 560, backgroundColor: '#F7F6FA', borderRadius: 12 },
});

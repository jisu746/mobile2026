// 근로계약서 서버 연동
import { api, ApiError } from './api';

export type StaffContract = {
  memberId: number;
  name: string;
  username: string;
  workPart: string | null;
  registeredAt: string | null; // null = 미등록
};
export type Contract = { registeredAt: string; imageBase64: string };

export const contractImage = (contract: Contract) => `data:image/jpeg;base64,${contract.imageBase64}`;

const base = (storeId: number) => `/api/stores/${storeId}`;

// 등록된 계약서가 없으면(404) null
const orNone = (request: Promise<Contract>) =>
  request.catch((e) => {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  });

// ───── 사장님
export const listStaffContracts = (storeId: number) => api<StaffContract[]>('GET', `${base(storeId)}/staff-contracts`);

export const getStaffContract = (storeId: number, memberId: number) =>
  orNone(api<Contract>('GET', `${base(storeId)}/staff/${memberId}/contract`));

// photoUri 는 촬영 결과(data:image/...;base64,...)
export function saveStaffContract(storeId: number, memberId: number, photoUri: string) {
  const marker = 'base64,';
  const at = photoUri.lastIndexOf(marker);
  if (at < 0) throw new Error('사진을 다시 촬영해 주세요.');
  return api<Contract>('PUT', `${base(storeId)}/staff/${memberId}/contract`, {
    imageBase64: photoUri.slice(at + marker.length),
  });
}

export const deleteStaffContract = (storeId: number, memberId: number) =>
  api('DELETE', `${base(storeId)}/staff/${memberId}/contract`);

// ───── 직원 본인
export const getMyContract = (storeId: number) => orNone(api<Contract>('GET', `${base(storeId)}/contract/me`));

// unseen = 등록·교체된 뒤 아직 열어 보지 않음
export const getMyContractStatus = (storeId: number) =>
  api<{ registered: boolean; unseen: boolean }>('GET', `${base(storeId)}/contract/me/status`);

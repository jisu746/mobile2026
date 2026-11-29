// 사장님의 직원 관리 서버 연동
import { api } from './api';

export type StaffPerson = { id: string; name: string; email: string; part: string; time: string };
type OwnerStaffLists = { pending: StaffPerson[]; approved: StaffPerson[] };

interface OwnerStaffRepository {
  getRequests(storeId: number): Promise<OwnerStaffLists>;
  decideRequest(storeId: number, requestId: string, decision: 'approve' | 'reject', part?: string): Promise<void>;
  getEmployees(storeId: number): Promise<StaffPerson[]>;
  updateEmployeePart(storeId: number, employeeId: string, part: string): Promise<void>;
  removeEmployee(storeId: number, employeeId: string): Promise<void>;
}

type RequestView = { memberId: number; username: string; name: string; requestedAt: string; workPart: string | null };
type StaffView = RequestView & { hourlyWage: number | null };

const person = (item: RequestView): StaffPerson => ({
  id: String(item.memberId),
  name: item.name,
  email: item.username,
  part: item.workPart ?? '',
  time: item.requestedAt?.slice(0, 10) ?? '',
});

function path(storeId: number) {
  if (!Number.isSafeInteger(storeId) || storeId <= 0) throw new Error('매장을 선택해 주세요.');
  return `/api/stores/${storeId}`;
}

function memberId(value: string) {
  if (!/^[1-9]\d*$/.test(value)) throw new Error('직원 정보가 올바르지 않아요. 목록을 새로고침해 주세요.');
  return value;
}

export const serverOwnerStaffRepository: OwnerStaffRepository = {
  async getRequests(storeId) {
    const base = path(storeId);
    const [pending, approved] = await Promise.all([
      api<RequestView[]>('GET', `${base}/requests`),
      api<StaffView[]>('GET', `${base}/staff`),
    ]);
    return { pending: pending.map(person), approved: approved.map(person) };
  },
  async decideRequest(storeId, requestId, decision, part) {
    path(storeId);
    await api(
      'POST',
      `/api/members/${memberId(requestId)}/${decision}`,
      decision === 'approve' ? { workPart: part } : undefined,
    );
  },
  async getEmployees(storeId) {
    return (await api<StaffView[]>('GET', `${path(storeId)}/staff`)).map(person);
  },
  async updateEmployeePart(storeId, employeeId, part) {
    await api('PUT', `${path(storeId)}/staff/${memberId(employeeId)}/part`, { workPart: part });
  },
  async removeEmployee(storeId, employeeId) {
    await api('POST', `${path(storeId)}/staff/${memberId(employeeId)}/remove`);
  },
};

// 시연용 더미 데이터: demo 프로파일로 서버를 켤 때만 실행된다 (storemate_demo DB 전용)
package com.storemate.backend.demo;

import com.storemate.backend.domain.*;
import com.storemate.backend.repo.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Component
@Profile("demo")
public class DemoDataSeeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);
    static final String PASSWORD = "demo1234!";
    private static final DateTimeFormatter ISO = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss");

    private final Environment env;
    private final TransactionTemplate tx;
    private final AccountRepository accounts;
    private final StoreRepository stores;
    private final StoreMemberRepository members;
    private final StoreOperationSettingsRepository settings;
    private final WorkShiftRepository shifts;
    private final WorkSessionRepository sessions;
    private final WageRateRepository wageRates;
    private final ProductRepository products;
    private final StockBatchRepository batches;
    private final StockMovementRepository movements;
    private final StoreTaskRepository tasks;
    private final HandoverRepository handovers;
    private final NotificationRepository notifications;
    private final PayrollStatementRepository statements;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    private final Random rnd = new Random(20261204L);

    public DemoDataSeeder(Environment env, TransactionTemplate tx, AccountRepository accounts, StoreRepository stores,
                          StoreMemberRepository members, StoreOperationSettingsRepository settings, WorkShiftRepository shifts,
                          WorkSessionRepository sessions, WageRateRepository wageRates, ProductRepository products,
                          StockBatchRepository batches, StockMovementRepository movements, StoreTaskRepository tasks,
                          HandoverRepository handovers, NotificationRepository notifications, PayrollStatementRepository statements) {
        this.env = env;
        this.tx = tx;
        this.accounts = accounts;
        this.stores = stores;
        this.members = members;
        this.settings = settings;
        this.shifts = shifts;
        this.sessions = sessions;
        this.wageRates = wageRates;
        this.products = products;
        this.batches = batches;
        this.movements = movements;
        this.tasks = tasks;
        this.handovers = handovers;
        this.notifications = notifications;
        this.statements = statements;
    }

    // ---------- 정의 ----------
    record Part(String id, String name, String start, String end) {}
    record Staff(String username, String name, String birth, String phone, String part, Set<DayOfWeek> days,
                 String start, String end, int wage, int raisedWage, boolean pending) {}
    record Batch(int qty, Integer expiryDays) {}
    record Item(String barcode, String name, String category, String spec, int min, int target, List<Batch> batches) {}
    record Task(String title, String text, boolean urgent, int assignee, boolean done, String note) {}
    record Memo(int author, String title, String text, boolean urgent, boolean resolved) {}
    record Shop(String name, String type, String branch, String address, String detail, String open, String close,
                String code, int owner, List<Part> parts, List<Staff> staff, List<Item> items, List<Task> tasks, List<Memo> memos) {}

    private static final Set<DayOfWeek> MON_FRI = EnumSet.of(DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY, DayOfWeek.THURSDAY, DayOfWeek.FRIDAY);
    private static final Set<DayOfWeek> TUE_SAT = EnumSet.of(DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY, DayOfWeek.THURSDAY, DayOfWeek.FRIDAY, DayOfWeek.SATURDAY);
    private static final Set<DayOfWeek> WED_SUN = EnumSet.of(DayOfWeek.WEDNESDAY, DayOfWeek.THURSDAY, DayOfWeek.FRIDAY, DayOfWeek.SATURDAY, DayOfWeek.SUNDAY);
    private static final Set<DayOfWeek> TUE_SUN = EnumSet.of(DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY, DayOfWeek.THURSDAY, DayOfWeek.FRIDAY, DayOfWeek.SATURDAY, DayOfWeek.SUNDAY);
    private static final Set<DayOfWeek> MON_SAT = EnumSet.of(DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY, DayOfWeek.THURSDAY, DayOfWeek.FRIDAY, DayOfWeek.SATURDAY);

    private static List<Part> cafeParts() {
        return List.of(new Part("open", "오픈 파트", "08:00", "14:00"), new Part("middle", "미들 파트", "12:00", "18:00"),
                new Part("close", "마감 파트", "16:00", "22:00"));
    }

    private static Batch b(int qty, Integer days) { return new Batch(qty, days); }

    private List<Shop> shops() {
        List<Shop> list = new ArrayList<>();
        list.add(new Shop("스테이 커피", "카페", "강남점", "서울특별시 강남구 테헤란로 152", "1층", "08:00", "22:00", "GNM-1001", 0, cafeParts(),
                List.of(new Staff("staff1", "김민수", "19980214", "010-3124-5521", "오픈 파트", MON_FRI, "08:00", "14:00", 10320, 10800, false),
                        new Staff("staff2", "이하은", "20010930", "010-4472-9083", "미들 파트", TUE_SAT, "12:00", "18:00", 10500, 10500, false),
                        new Staff("staff3", "최지우", "19970105", "010-2218-7340", "마감 파트", WED_SUN, "16:00", "22:00", 11000, 11000, false),
                        new Staff("staff4", "정유진", "20020725", "010-9051-1184", "미들 파트", MON_FRI, "12:00", "18:00", 10320, 10320, true)),
                List.of(new Item("8809123400011", "에티오피아 예가체프 원두 1kg", "원두", "1kg", 3, 10, List.of(b(4, 120), b(2, 200))),
                        new Item("8801115114154", "서울우유 1L", "우유·음료", "1L", 8, 24, List.of(b(4, 2), b(10, 9))),
                        new Item("8809123400028", "오트 드링크 1L", "우유·음료", "1L", 6, 12, List.of(b(3, 60))),
                        new Item("8809123400035", "바닐라 시럽 750ml", "소모품", "750ml", 2, 6, List.of(b(5, 240))),
                        new Item("8809123400042", "일회용컵 16oz (50입)", "소모품", "50입", 5, 12, List.of(b(9, null))),
                        new Item("8809123400059", "일회용컵 뚜껑 16oz (100입)", "소모품", "100입", 4, 8, List.of(b(2, null))),
                        new Item("8809123400066", "버터 크루아상", "디저트", "개", 4, 12, List.of(b(8, 1))),
                        new Item("8809123400073", "티라미수 케이크", "디저트", "개", 2, 6, List.of(b(2, -1), b(2, 3)))),
                List.of(new Task("마감 전 에스프레소 머신 청소", "그룹헤드 백플러시와 스팀완드 세척을 마치고 완료 처리해 주세요.", false, 2, false, null),
                        new Task("냉장고 우유 유통기한 확인", "오늘 안에 유통기한이 가까운 우유를 앞쪽으로 옮겨 주세요.", true, 0, false, null),
                        new Task("진열대 디저트 라벨 교체", "새 가격표로 모두 교체해 주세요.", false, 1, true, "새 라벨로 교체 완료했어요"),
                        new Task("주말 행사 포스터 부착", "입구 유리문에 붙이고 사진은 따로 남기지 않아도 됩니다.", false, -1, false, null)),
                List.of(new Memo(2, "시럽 재고 확인", "마감 때 바닐라 시럽이 거의 남지 않았어요. 내일 오픈 전에 납품 확인 부탁드려요.", true, false),
                        new Memo(0, "우유 납품 시간 변경", "이번 주 우유 납품이 오후 3시 이후로 바뀐다고 연락이 왔어요.", false, true),
                        new Memo(1, "카드 단말기 용지", "영수증 용지가 한 롤 남았어요. 서랍 두 번째 칸에 새 용지 있어요.", false, false))));
        list.add(new Shop("스테이 커피", "카페", "홍대점", "서울특별시 마포구 와우산로 94", "2층 201호", "08:00", "22:00", "HDM-1002", 0, cafeParts(),
                List.of(new Staff("staff5", "박지훈", "19990422", "010-7733-2065", "오픈 파트", MON_FRI, "08:00", "14:00", 10320, 10320, false),
                        new Staff("staff6", "한서연", "20000618", "010-5589-4417", "마감 파트", TUE_SUN, "16:00", "22:00", 10800, 10800, false)),
                List.of(new Item("8809123500012", "케냐 AA 원두 1kg", "원두", "1kg", 4, 12, List.of(b(12, 150))),
                        new Item("8801115114154", "서울우유 1L", "우유·음료", "1L", 10, 20, List.of(b(5, 4))),
                        new Item("8809123500029", "복숭아 아이스티 파우더 1kg", "우유·음료", "1kg", 3, 8, List.of(b(7, 180))),
                        new Item("8809123500036", "컵홀더 (100입)", "소모품", "100입", 50, 150, List.of(b(120, null))),
                        new Item("8809123500043", "종이 빨대 (500입)", "소모품", "500입", 100, 300, List.of(b(0, null))),
                        new Item("8809123500050", "프렌치 마들렌", "디저트", "개", 6, 18, List.of(b(10, 3))),
                        new Item("8809123500067", "초코칩 쿠키", "디저트", "개", 6, 16, List.of(b(2, 5)))),
                List.of(new Task("오픈 전 쇼케이스 온도 점검", "냉장 쇼케이스가 5도 이하인지 확인해 주세요.", false, 0, true, "4도 확인했어요"),
                        new Task("테이블 흔들림 점검", "창가 2번 테이블 다리 높이를 맞춰 주세요.", false, 1, false, null),
                        new Task("빨대 발주 요청 정리", "재고가 없으니 이번 주 발주 목록에 넣어 주세요.", true, -1, false, null)),
                List.of(new Memo(1, "빨대 재고 없음", "종이 빨대가 모두 떨어졌어요. 당분간 개별 포장 빨대를 쓰고 있어요.", true, false),
                        new Memo(0, "쇼케이스 이상 없음", "오늘 아침 쇼케이스 점검했고 문제 없었어요.", false, true))));
        list.add(new Shop("수진네 분식", "음식점", null, "서울특별시 성동구 왕십리로 83", "1층", "10:00", "21:00", "SJB-1003", 1,
                List.of(new Part("lunch", "점심 파트", "10:00", "15:00"), new Part("dinner", "저녁 파트", "15:00", "21:00")),
                List.of(new Staff("staff7", "윤태오", "20020111", "010-6120-3398", "점심 파트", MON_SAT, "10:00", "15:00", 10320, 10320, false),
                        new Staff("staff8", "강예린", "19990829", "010-8841-7752", "저녁 파트", MON_FRI, "15:00", "21:00", 10500, 10900, false)),
                List.of(new Item("8801234500011", "떡볶이 떡 1kg", "냉장·냉동", "1kg", 10, 25, List.of(b(15, 6))),
                        new Item("8801234500028", "사각 어묵 2kg", "냉장·냉동", "2kg", 8, 16, List.of(b(4, 2))),
                        new Item("8801234500035", "순대 500g", "냉장·냉동", "500g", 5, 12, List.of(b(6, 1))),
                        new Item("8801234500042", "고춧가루 1kg", "식재료", "1kg", 2, 5, List.of(b(3, 300))),
                        new Item("8801234500059", "튀김가루 1kg", "식재료", "1kg", 4, 10, List.of(b(9, 150))),
                        new Item("8801234500066", "콜라 355ml", "음료", "캔", 24, 48, List.of(b(24, 90))),
                        new Item("8801234500073", "사이다 355ml", "음료", "캔", 24, 48, List.of(b(12, 90))),
                        new Item("8801234500080", "종이컵 (1000입)", "소모품", "1000입", 100, 400, List.of(b(200, null))),
                        new Item("8801234500097", "포장 용기 (100입)", "소모품", "100입", 60, 150, List.of(b(35, null)))),
                List.of(new Task("튀김 기름 교체", "점심 장사 후 기름을 교체하고 필터를 세척해 주세요.", false, 0, false, null),
                        new Task("어묵 육수 간 맞추기", "저녁 장사 전에 육수 농도를 확인해 주세요.", true, 1, false, null),
                        new Task("테이블 위생 점검", "소스통과 테이블 상판을 소독해 주세요.", false, 0, true, "소독 마쳤어요")),
                List.of(new Memo(0, "어묵 재고 부족", "사각 어묵이 4봉지 남았어요. 내일 오전 납품 전까지 아껴 쓰는 게 좋겠어요.", true, false),
                        new Memo(1, "포장 용기 주문", "포장 용기가 곧 떨어져요. 이번 주 안에 발주 부탁드려요.", false, false))));
        return list;
    }

    // ---------- 실행 ----------
    @Override
    public void run(ApplicationArguments args) {
        String url = env.getProperty("spring.datasource.url", "");
        if (!url.contains("storemate_demo")) {
            throw new IllegalStateException("시연 데이터는 storemate_demo DB 에서만 만들 수 있어요. 현재 DB: " + url);
        }
        if (accounts.count() > 0) {
            log.info("[demo] 이미 데이터가 있어 시연 데이터를 만들지 않아요.");
            return;
        }
        tx.executeWithoutResult(status -> seed());
        log.info("[demo] 시연 데이터를 만들었어요. 사장님: owner1 / owner2, 직원: staff1 ~ staff8, 비밀번호: {}", PASSWORD);
    }

    private Account account(String username, Role role, String name, String birth) {
        return accounts.save(new Account(username, encoder.encode(PASSWORD), role, name, birth));
    }

    private static void set(Object target, String field, Object value) {
        try {
            Field f = target.getClass().getDeclaredField(field);
            f.setAccessible(true);
            f.set(target, value);
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException(e);
        }
    }

    private static LocalDateTime at(LocalDate day, String hhmm) {
        return day.atTime(LocalTime.parse(hhmm));
    }

    private void seed() {
        LocalDate today = LocalDate.now();
        LocalDateTime now = LocalDateTime.now().withNano(0);
        LocalDate firstDay = today.minusMonths(2).withDayOfMonth(1);
        LocalDate raiseDay = today.minusMonths(1).withDayOfMonth(1);
        List<Account> owners = List.of(account("owner1", Role.OWNER, "박서준", "19850712"), account("owner2", Role.OWNER, "이수진", "19780303"));

        for (Shop shop : shops()) {
            Account owner = owners.get(shop.owner());
            Store store = stores.save(new Store(shop.name(), shop.type(), shop.branch(), shop.address(), shop.detail(), shop.open(), shop.close(), shop.code(), owner));
            set(store, "createdAt", firstDay.atTime(9, 0));
            members.save(new StoreMember(owner, store, Role.OWNER, MemberStatus.APPROVED));

            StoreOperationSettings ops = new StoreOperationSettings(store.getId());
            ops.update(3, 3, shop.parts().stream().map(p -> new StoreOperationSettings.Part(p.id(), p.name(), p.start(), p.end())).toList());
            settings.save(ops);

            List<Account> staffAccounts = new ArrayList<>();
            List<StoreMember> staffMembers = new ArrayList<>();
            for (Staff s : shop.staff()) {
                Account a = account(s.username(), Role.STAFF, s.name(), s.birth());
                StoreMember m = new StoreMember(a, store, Role.STAFF, s.pending() ? MemberStatus.PENDING : MemberStatus.APPROVED);
                m.setWorkPart(s.part());
                if (!s.pending()) {
                    m.setHourlyWage(s.raisedWage());
                    m.contact(s.name(), s.phone());
                    set(m, "requestedAt", firstDay.atTime(10, 0));
                } else {
                    set(m, "requestedAt", now.minusHours(2));
                }
                m = members.save(m);
                staffAccounts.add(a);
                staffMembers.add(m);
                if (!s.pending()) {
                    wageRates.save(new WageRate(m, firstDay, s.wage(), s.wage() == 10320, owner));
                    if (s.raisedWage() != s.wage()) wageRates.save(new WageRate(m, raiseDay, s.raisedWage(), false, owner));
                }
            }

            // 근무 일정·출퇴근 기록
            Map<Integer, WorkSession> lastSession = new HashMap<>();
            Map<Integer, List<WorkSession>> twoMonthsAgo = new HashMap<>();
            YearMonth finalMonth = YearMonth.from(today.minusMonths(2));
            for (int i = 0; i < shop.staff().size(); i++) {
                Staff s = shop.staff().get(i);
                if (s.pending()) continue;
                StoreMember m = staffMembers.get(i);
                Account a = staffAccounts.get(i);
                for (LocalDate d = firstDay; !d.isAfter(today.plusDays(10)); d = d.plusDays(1)) {
                    if (!s.days().contains(d.getDayOfWeek())) continue;
                    shifts.save(new WorkShift(m, d, s.start(), s.end()));
                    if (d.isAfter(today)) continue;
                    if (d.isBefore(today) && rnd.nextInt(100) >= 94) continue; // 가끔 결근
                    LocalDateTime in = at(d, s.start()).plusMinutes(rnd.nextInt(11) - 5);
                    LocalDateTime out = at(d, s.end()).plusMinutes(rnd.nextInt(16) - 3);
                    boolean current = false;
                    if (d.equals(today)) {
                        if (now.isBefore(in)) continue;
                        if (now.isBefore(out)) { out = null; current = true; }
                    }
                    int wage = d.isBefore(raiseDay) ? s.wage() : s.raisedWage();
                    WorkSession ws = new WorkSession(a, store);
                    set(ws, "clockIn", in);
                    if (out != null) set(ws, "clockOut", out);
                    long hours = out == null ? 0 : Duration.between(in, out).toHours();
                    if (hours >= 6) {
                        LocalDateTime bs = in.plusHours(3).plusMinutes(rnd.nextInt(30));
                        LocalDateTime be = bs.plusMinutes(30);
                        ws.breaks("[{\"from\":\"" + ISO.format(bs) + "\",\"to\":\"" + ISO.format(be) + "\"}]", 1800, be);
                    }
                    ws.assignWage(wage, wage == 10320 ? "DEFAULT" : "SNAPSHOT", owner);
                    ws = sessions.save(ws);
                    if (!current) lastSession.put(i, ws);
                    if (YearMonth.from(d).equals(finalMonth)) twoMonthsAgo.computeIfAbsent(i, k -> new ArrayList<>()).add(ws);
                    if (current) {
                        notifications.save(notice(store, Role.OWNER, a.getId(), "clockin", a.getName() + " 님이 출근했어요", in.toLocalTime().toString().substring(0, 5), in));
                    }
                }
                // 두 달 전 급여는 확정된 상태로 둔다
                BigDecimal pay = BigDecimal.ZERO;
                for (WorkSession ws : twoMonthsAgo.getOrDefault(i, List.of())) {
                    long secs = Duration.between(ws.getClockIn(), ws.getClockOut()).getSeconds() - ws.getBreakSeconds();
                    pay = pay.add(BigDecimal.valueOf(secs).multiply(BigDecimal.valueOf(ws.getHourlyWage())).divide(BigDecimal.valueOf(3600), 12, RoundingMode.HALF_UP));
                }
                if (pay.signum() > 0) {
                    PayrollStatement st = new PayrollStatement(m, finalMonth.toString(), pay.setScale(0, RoundingMode.HALF_UP).longValueExact(), 0, 0, owner);
                    set(st, "finalizedAt", finalMonth.plusMonths(1).atDay(3).atTime(10, 0));
                    statements.save(st);
                    notifications.save(toStaff(store, owner, staffAccounts.get(i), "pay", "급여 명세가 확정됐어요", finalMonth + " · " + staffAccounts.get(i).getName(), finalMonth.plusMonths(1).atDay(3).atTime(10, 0)));
                }
            }

            // 재고: 상품마다 입고·출고 기록과 유통기한별 묶음
            for (Item item : shop.items()) {
                int stock = item.batches().stream().mapToInt(Batch::qty).sum();
                LocalDate earliest = item.batches().stream().filter(x -> x.qty() > 0 && x.expiryDays() != null)
                        .map(x -> today.plusDays(x.expiryDays())).min(Comparator.naturalOrder()).orElse(null);
                Product p = new Product(store, item.barcode(), item.name(), item.category(), stock, item.min(), earliest);
                p.metadata(item.category(), item.spec(), item.target());
                p = products.save(p);
                for (Batch x : item.batches()) {
                    StockBatch sb = new StockBatch(p, x.qty(), x.expiryDays() == null ? null : today.plusDays(x.expiryDays()), "RECEIPT");
                    set(sb, "receivedAt", today.minusDays(7 + rnd.nextInt(14)).atTime(10, 30));
                    batches.save(sb);
                }
                int sold = 2 + rnd.nextInt(7);
                int initial = stock + sold;
                StockMovement in = new StockMovement(p, owner, MovementType.IN, 0, initial);
                set(in, "createdAt", today.minusDays(14 + rnd.nextInt(10)).atTime(10, 0));
                movements.save(in);
                int mid = initial - sold / 2;
                StockMovement o1 = new StockMovement(p, staffAccounts.get(0), MovementType.OUT, initial, mid);
                set(o1, "createdAt", today.minusDays(5).atTime(15, 20));
                movements.save(o1);
                StockMovement o2 = new StockMovement(p, staffAccounts.get(staffAccounts.size() > 1 ? 1 : 0), MovementType.OUT, mid, stock);
                set(o2, "createdAt", today.minusDays(2).atTime(17, 40));
                movements.save(o2);
            }

            // 업무
            int n = 0;
            for (Task t : shop.tasks()) {
                Account assignee = t.assignee() >= 0 ? staffAccounts.get(t.assignee()) : null;
                StoreTask task = new StoreTask(store, owner, "demo-" + shop.code() + "-" + (++n), t.title(), t.text(), t.urgent(), assignee);
                set(task, "createdAt", now.minusDays(1).minusHours(n));
                if (t.done()) task.report(assignee, t.note());
                tasks.save(task);
            }

            // 인수인계
            for (Memo memo : shop.memos()) {
                Account author = staffAccounts.get(memo.author());
                Handover h = new Handover(store, author, memo.text(), memo.urgent());
                h.describe(memo.title(), null);
                WorkSession ws = lastSession.get(memo.author());
                if (ws != null) {
                    h.attachWork(ws, shop.staff().get(memo.author()).part());
                    set(h, "createdAt", ws.getClockOut());
                }
                h.setResolved(memo.resolved());
                handovers.save(h);
            }

            // 알림: 참여 요청, 발주 요청
            for (int i = 0; i < shop.staff().size(); i++) {
                if (shop.staff().get(i).pending()) {
                    notifications.save(notice(store, Role.OWNER, staffAccounts.get(i).getId(), "join", staffAccounts.get(i).getName() + " 님이 매장 참여를 요청했어요", "초대 코드 · " + staffAccounts.get(i).getUsername(), now.minusHours(2)));
                }
            }
            Item low = shop.items().stream().min(Comparator.comparingInt(x -> x.batches().stream().mapToInt(Batch::qty).sum() - x.min())).orElseThrow();
            Notification order = notice(store, Role.OWNER, staffAccounts.get(0).getId(), "order-request", "발주 요청 · " + low.name(),
                    staffAccounts.get(0).getName() + " · 현재 재고 " + low.batches().stream().mapToInt(Batch::qty).sum() + "개", now.minusHours(5));
            order.targetProduct(low.barcode());
            notifications.save(order);
        }
    }

    private Notification notice(Store store, Role audience, Long actorId, String kind, String title, String sub, LocalDateTime when) {
        Notification n = new Notification(store, audience, actorId, kind, title.substring(0, Math.min(100, title.length())), sub);
        set(n, "createdAt", when.withNano(0));
        return n;
    }

    private Notification toStaff(Store store, Account actor, Account recipient, String kind, String title, String sub, LocalDateTime when) {
        Notification n = notice(store, Role.STAFF, actor.getId(), kind, title, sub, when);
        n.to(recipient.getId());
        return n;
    }
}

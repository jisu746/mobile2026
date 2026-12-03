package com.storemate.backend.demo;

import com.storemate.backend.domain.Role;
import com.storemate.backend.repo.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.support.TransactionTemplate;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class DemoDataSeederTest {
    // storemate_demo 가 아닌 DB 에서는 아무것도 지우거나 만들지 않고 거부한다
    @Test
    void refusesToRunOnAnyOtherDatabase() {
        var accounts = mock(AccountRepository.class);
        var seeder = new DemoDataSeeder(new MockEnvironment().withProperty("spring.datasource.url", "jdbc:mysql://localhost:3306/smartstore"),
                mock(TransactionTemplate.class), accounts, mock(StoreRepository.class), mock(StoreMemberRepository.class),
                mock(StoreOperationSettingsRepository.class), mock(WorkShiftRepository.class), mock(WorkSessionRepository.class),
                mock(WageRateRepository.class), mock(ProductRepository.class), mock(StockBatchRepository.class),
                mock(StockMovementRepository.class), mock(StoreTaskRepository.class), mock(HandoverRepository.class),
                mock(NotificationRepository.class), mock(PayrollStatementRepository.class));
        assertThrows(IllegalStateException.class, () -> seeder.run(new DefaultApplicationArguments()));
        verifyNoInteractions(accounts);
    }
}

// 실제로 시연 데이터를 만들어 보는 검사: 엔티티가 바뀌어 시드가 깨지면 여기서 알 수 있다
@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:storemate_demo;MODE=MySQL;NON_KEYWORDS=DAY;DB_CLOSE_DELAY=-1")
@ActiveProfiles("demo")
class DemoDataSeedingIntegrationTest {
    @Autowired AccountRepository accounts;
    @Autowired StoreRepository stores;
    @Autowired StoreMemberRepository members;
    @Autowired ProductRepository products;

    @Test
    void createsStoresStaffAndStock() {
        assertEquals(3, stores.count());
        assertTrue(accounts.findAll().stream().filter(a -> a.getRole() == Role.OWNER).count() >= 2);
        for (var store : stores.findAll()) {
            long staff = members.findAll().stream().filter(m -> m.getStore().getId().equals(store.getId()) && m.getRole() == Role.STAFF
                    && m.getStatus() == com.storemate.backend.domain.MemberStatus.APPROVED).count();
            assertTrue(staff >= 2, store.getName() + " 직원 수");
            var items = products.findByStoreOrderByIdAsc(store);
            assertTrue(items.size() >= 5, store.getName() + " 상품 수");
            assertTrue(items.stream().map(p -> p.getStock()).distinct().count() > 1, "상품마다 재고가 달라야 해요");
        }
    }
}

// 근로계약서 조회·저장 창구
package com.storemate.backend.repo;

import com.storemate.backend.domain.Account;
import com.storemate.backend.domain.EmploymentContract;
import com.storemate.backend.domain.Store;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface EmploymentContractRepository extends JpaRepository<EmploymentContract, Long> {
    // 목록·표시에는 사진을 읽지 않는다
    interface State {
        Long getAccountId();
        LocalDateTime getRegisteredAt();
        LocalDateTime getSeenAt();
    }

    @Query("select c.account.id as accountId, c.registeredAt as registeredAt, c.seenAt as seenAt from EmploymentContract c where c.store = :store")
    List<State> states(@Param("store") Store store);

    @Query("select c.account.id as accountId, c.registeredAt as registeredAt, c.seenAt as seenAt from EmploymentContract c where c.store = :store and c.account = :account")
    Optional<State> state(@Param("store") Store store, @Param("account") Account account);

    Optional<EmploymentContract> findByStoreAndAccount(Store store, Account account);

    void deleteByStoreAndAccount(Store store, Account account);
}

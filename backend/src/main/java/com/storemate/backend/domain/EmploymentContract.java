// 근로계약서 테이블. 매장과 직원 계정마다 한 건이고 계약서 사진을 담는다
package com.storemate.backend.domain;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "employment_contracts", uniqueConstraints = @UniqueConstraint(columnNames = {"store_id", "account_id"}))
public class EmploymentContract {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Store store;

    // 계약서의 주인(직원)
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Account account;

    // 크기를 지정하지 않으면 MySQL 에 tinyblob(255바이트)로 만들어진다. 16777215 = mediumblob
    @Lob
    @Column(nullable = false, length = 16777215)
    private byte[] image;

    @Column(nullable = false)
    private LocalDateTime registeredAt;

    // 직원이 지금 계약서를 처음 열어 본 시각. 등록·교체하면 다시 null
    private LocalDateTime seenAt;

    protected EmploymentContract() {
    }

    public EmploymentContract(Store store, Account account, byte[] image) {
        this.store = store;
        this.account = account;
        replace(image);
    }

    public void replace(byte[] image) {
        this.image = image;
        this.registeredAt = LocalDateTime.now().withNano(0);
        this.seenAt = null;
    }

    public void markSeen() {
        if (seenAt == null) seenAt = LocalDateTime.now().withNano(0);
    }

    public byte[] getImage() { return image; }
    public LocalDateTime getRegisteredAt() { return registeredAt; }
    public LocalDateTime getSeenAt() { return seenAt; }
}

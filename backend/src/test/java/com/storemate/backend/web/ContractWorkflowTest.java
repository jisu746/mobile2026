package com.storemate.backend.web;

import com.storemate.backend.domain.*;
import com.storemate.backend.repo.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.util.Base64;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class ContractWorkflowTest {
    @Autowired ContractController contracts;
    @Autowired MemberController memberController;
    @Autowired NotificationController notifications;
    @Autowired AccountRepository accounts;
    @Autowired StoreRepository stores;
    @Autowired StoreMemberRepository members;
    @Autowired EmploymentContractRepository repository;

    Account owner, staff, colleague, otherOwner;
    Store store, otherStore;
    StoreMember staffMember, colleagueMember;

    @BeforeEach
    void setup() {
        String id = UUID.randomUUID().toString().substring(0, 8);
        owner = account("c-o" + id, Role.OWNER, "사장");
        staff = account("c-s" + id, Role.STAFF, "김직원");
        colleague = account("c-t" + id, Role.STAFF, "김직원"); // 동명이인
        otherOwner = account("c-x" + id, Role.OWNER, "옆가게사장");
        store = stores.save(new Store("계약 매장", "카페", null, "주소", null, "09:00", "22:00", "c1" + id, owner));
        otherStore = stores.save(new Store("옆 매장", "카페", null, "주소", null, "09:00", "22:00", "c2" + id, otherOwner));
        join(owner, store, Role.OWNER);
        join(otherOwner, otherStore, Role.OWNER);
        staffMember = join(staff, store, Role.STAFF);
        colleagueMember = join(colleague, store, Role.STAFF);
    }

    private Account account(String username, Role role, String name) {
        return accounts.save(new Account(username, "unused", role, name, "20000101"));
    }

    private StoreMember join(Account a, Store s, Role role) {
        return members.save(new StoreMember(a, s, role, MemberStatus.APPROVED));
    }

    private static String photo(int width, int height) {
        try {
            var out = new ByteArrayOutputStream();
            ImageIO.write(new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB), "png", out);
            return Base64.getEncoder().encodeToString(out.toByteArray());
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private static BufferedImage image(ContractController.ContractView view) throws Exception {
        return ImageIO.read(new ByteArrayInputStream(Base64.getDecoder().decode(view.imageBase64())));
    }

    private ContractController.ContractView register(StoreMember member, int width, int height) {
        return contracts.put(owner, store.getId(), member.getId(), new ContractController.Upload(photo(width, height)));
    }

    private long contractNotices(Account a) {
        return notifications.list(a, store.getId()).stream().filter(n -> n.kind().equals("contract")).count();
    }

    @Test
    void ownerRegistersAndOnlyThatEmployeeReadsIt() throws Exception {
        register(staffMember, 3000, 4000);
        var mine = contracts.mine(staff, store.getId());
        assertEquals(2000, image(mine).getHeight());
        assertEquals(1500, image(mine).getWidth());
        assertThrows(ApiException.class, () -> contracts.mine(colleague, store.getId()));
        var list = contracts.list(owner, store.getId());
        assertEquals(2, list.size());
        assertNotNull(list.stream().filter(s -> s.memberId().equals(staffMember.getId())).findFirst().orElseThrow().registeredAt());
        assertNull(list.stream().filter(s -> s.memberId().equals(colleagueMember.getId())).findFirst().orElseThrow().registeredAt());
    }

    @Test
    void othersCannotReadOrChangeContracts() {
        register(staffMember, 800, 1000);
        var upload = new ContractController.Upload(photo(100, 100));
        for (Account intruder : new Account[]{staff, colleague, otherOwner}) {
            assertThrows(ApiException.class, () -> contracts.list(intruder, store.getId()));
            assertThrows(ApiException.class, () -> contracts.get(intruder, store.getId(), staffMember.getId()));
            assertThrows(ApiException.class, () -> contracts.put(intruder, store.getId(), staffMember.getId(), upload));
            assertThrows(ApiException.class, () -> contracts.delete(intruder, store.getId(), staffMember.getId()));
        }
        // 다른 매장 사장이 자기 매장 번호에 남의 직원 번호를 넣어도 찾지 못한다
        assertThrows(ApiException.class, () -> contracts.get(otherOwner, otherStore.getId(), staffMember.getId()));
        assertThrows(ApiException.class, () -> contracts.mine(otherOwner, store.getId()));
    }

    @Test
    void replacingKeepsOneContractAndMarksItNewAgain() throws Exception {
        register(staffMember, 800, 1000);
        assertTrue(contracts.status(staff, store.getId()).unseen());
        contracts.mine(staff, store.getId());
        assertFalse(contracts.status(staff, store.getId()).unseen());
        register(staffMember, 600, 700);
        assertTrue(contracts.status(staff, store.getId()).unseen());
        assertEquals(600, image(contracts.get(owner, store.getId(), staffMember.getId())).getWidth());
        assertEquals(1, repository.states(store).size());
    }

    @Test
    void notificationReachesOnlyThatEmployeeOnRegisterAndReplace() {
        register(staffMember, 800, 1000);
        assertEquals(1, contractNotices(staff));
        register(staffMember, 800, 1000);
        assertEquals(2, contractNotices(staff));
        assertEquals(0, contractNotices(colleague));
        assertEquals(0, contractNotices(owner));
        contracts.delete(owner, store.getId(), staffMember.getId());
        assertEquals(2, contractNotices(staff)); // 삭제할 때는 알리지 않는다
    }

    @Test
    void ownerCanDeleteContract() {
        register(staffMember, 800, 1000);
        contracts.delete(owner, store.getId(), staffMember.getId());
        assertFalse(contracts.status(staff, store.getId()).registered());
        assertThrows(ApiException.class, () -> contracts.mine(staff, store.getId()));
        assertThrows(ApiException.class, () -> contracts.delete(owner, store.getId(), staffMember.getId()));
    }

    @Test
    void removingEmployeeDeletesOnlyThatContract() {
        register(staffMember, 800, 1000);
        register(colleagueMember, 800, 1000);
        memberController.remove(owner, store.getId(), staffMember.getId());
        assertTrue(repository.findByStoreAndAccount(store, staff).isEmpty());
        assertTrue(repository.findByStoreAndAccount(store, colleague).isPresent());
    }

    @Test
    void rejectsInvalidPhoto() {
        for (String bad : new String[]{null, "not-base64!!", Base64.getEncoder().encodeToString("그림이 아닌 글자".getBytes())})
            assertThrows(ApiException.class, () -> contracts.put(owner, store.getId(), staffMember.getId(), new ContractController.Upload(bad)));
        assertTrue(repository.states(store).isEmpty());
    }
}

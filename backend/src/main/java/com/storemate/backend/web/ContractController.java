// 근로계약서: 사장님은 자기 매장 직원의 계약서를 등록·교체·삭제하고, 직원은 본인 것만 본다
package com.storemate.backend.web;

import com.storemate.backend.domain.*;
import com.storemate.backend.repo.EmploymentContractRepository;
import com.storemate.backend.repo.StoreMemberRepository;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.Base64;
import java.util.List;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/stores/{storeId}")
public class ContractController {
    private static final int MAX_SIDE = 2000; // 글씨를 읽을 수 있는 크기
    private static final int MAX_BYTES = 4 * 1024 * 1024;

    public record Upload(String imageBase64) {}
    public record StaffContract(Long memberId, String name, String username, String workPart, String registeredAt) {}
    public record ContractView(String registeredAt, String imageBase64) {}
    public record Status(boolean registered, boolean unseen) {}

    private final StoreAccess access;
    private final StoreMemberRepository members;
    private final EmploymentContractRepository contracts;
    private final Notifier notifier;
    private final StockBatchService locks;

    public ContractController(StoreAccess access, StoreMemberRepository members, EmploymentContractRepository contracts,
                              Notifier notifier, StockBatchService locks) {
        this.access = access;
        this.members = members;
        this.contracts = contracts;
        this.notifier = notifier;
        this.locks = locks;
    }

    // 이 매장의 승인된 직원만. 다른 매장의 직원 번호는 찾지 못한 것으로 처리한다
    private StoreMember employee(Store store, Long memberId) {
        return members.findById(memberId)
                .filter(m -> m.getStore().getId().equals(store.getId()) && m.getRole() == Role.STAFF && m.getStatus() == MemberStatus.APPROVED)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "승인된 직원을 찾을 수 없어요"));
    }

    private static ApiException missing() {
        return new ApiException(HttpStatus.NOT_FOUND, "등록된 근로계약서가 없어요");
    }

    private static ContractView view(EmploymentContract c) {
        return new ContractView(c.getRegisteredAt().toString(), Base64.getEncoder().encodeToString(c.getImage()));
    }

    // ───── 사장님
    @GetMapping("/staff-contracts")
    @Transactional(readOnly = true)
    public List<StaffContract> list(@RequestAttribute(AuthInterceptor.ACCOUNT) Account owner, @PathVariable Long storeId) {
        Store store = access.requireOwner(owner, storeId);
        var states = contracts.states(store).stream()
                .collect(Collectors.toMap(EmploymentContractRepository.State::getAccountId, Function.identity()));
        return members.findByStoreAndStatusOrderByIdAsc(store, MemberStatus.APPROVED).stream()
                .filter(m -> m.getRole() == Role.STAFF)
                .map(m -> {
                    var state = states.get(m.getAccount().getId());
                    return new StaffContract(m.getId(), m.getDisplayName(), m.getAccount().getUsername(), m.getWorkPart(),
                            state == null ? null : state.getRegisteredAt().toString());
                })
                .toList();
    }

    @GetMapping("/staff/{memberId}/contract")
    @Transactional(readOnly = true)
    public ContractView get(@RequestAttribute(AuthInterceptor.ACCOUNT) Account owner, @PathVariable Long storeId,
                            @PathVariable Long memberId) {
        Store store = access.requireOwner(owner, storeId);
        return contracts.findByStoreAndAccount(store, employee(store, memberId).getAccount()).map(ContractController::view)
                .orElseThrow(ContractController::missing);
    }

    // 등록하거나 새 사진으로 교체하고, 그 직원에게만 알린다
    @PutMapping("/staff/{memberId}/contract")
    @Transactional
    public ContractView put(@RequestAttribute(AuthInterceptor.ACCOUNT) Account owner, @PathVariable Long storeId,
                            @PathVariable Long memberId, @RequestBody Upload request) {
        Store store = access.requireOwner(owner, storeId);
        employee(store, memberId);
        byte[] image = decode(request.imageBase64()); // 매장 잠금 전에 읽고 줄인다
        locks.lock(store);
        Account employee = employee(store, memberId).getAccount();
        var existing = contracts.findByStoreAndAccount(store, employee);
        EmploymentContract contract = existing.orElseGet(() -> new EmploymentContract(store, employee, image));
        if (existing.isPresent()) contract.replace(image);
        contracts.save(contract);
        notifier.toMember(store, owner, employee, "contract",
                existing.isPresent() ? "근로계약서가 변경됐어요" : "근로계약서가 등록됐어요", store.getName() + " · MY의 근로계약서에서 확인하세요");
        return view(contract);
    }

    @DeleteMapping("/staff/{memberId}/contract")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void delete(@RequestAttribute(AuthInterceptor.ACCOUNT) Account owner, @PathVariable Long storeId,
                       @PathVariable Long memberId) {
        Store store = access.requireOwner(owner, storeId);
        locks.lock(store);
        var contract = contracts.findByStoreAndAccount(store, employee(store, memberId).getAccount())
                .orElseThrow(ContractController::missing);
        contracts.delete(contract);
    }

    // ───── 직원 본인
    @GetMapping("/contract/me/status")
    @Transactional(readOnly = true)
    public Status status(@RequestAttribute(AuthInterceptor.ACCOUNT) Account account, @PathVariable Long storeId) {
        StoreMember me = access.requireApproved(account, storeId);
        var state = contracts.state(me.getStore(), account);
        return new Status(state.isPresent(), state.map(s -> s.getSeenAt() == null).orElse(false));
    }

    // 열어 보면 '새 계약서' 표시가 사라진다
    @GetMapping("/contract/me")
    @Transactional
    public ContractView mine(@RequestAttribute(AuthInterceptor.ACCOUNT) Account account, @PathVariable Long storeId) {
        StoreMember me = access.requireApproved(account, storeId);
        var contract = contracts.findByStoreAndAccount(me.getStore(), account).orElseThrow(ContractController::missing);
        contract.markSeen();
        return view(contract);
    }

    private static byte[] decode(String base64) {
        if (base64 == null || base64.length() > 5_600_000)
            throw new ApiException(HttpStatus.BAD_REQUEST, "사진은 4MB 이하로 촬영해주세요");
        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(base64);
        } catch (IllegalArgumentException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "사진 형식을 확인해주세요");
        }
        if (bytes.length < 8 || bytes.length > MAX_BYTES)
            throw new ApiException(HttpStatus.BAD_REQUEST, "사진은 4MB 이하의 JPEG·PNG를 사용해주세요");
        return ProductPhotoController.resizeJpeg(bytes, MAX_SIDE, MAX_BYTES);
    }
}

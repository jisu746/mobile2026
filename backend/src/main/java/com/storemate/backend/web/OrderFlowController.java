package com.storemate.backend.web;
import com.storemate.backend.domain.*;import com.storemate.backend.repo.*;
import org.springframework.web.bind.annotation.*;import org.springframework.transaction.annotation.Transactional;import org.springframework.http.HttpStatus;
@RestController @RequestMapping("/api/stores/{storeId}/order-plans/{planId}")
public class OrderFlowController {
 private final StoreAccess access;private final StockBatchService locks;private final OrderPlanRepository plans;
 public OrderFlowController(StoreAccess a,StockBatchService l,OrderPlanRepository p){access=a;locks=l;plans=p;}
 public record Revision(long revision){}
 private OrderPlan plan(Account a,Long sid,Long id){access.requireMember(a,sid);return plans.findById(id).filter(p->p.getStore().getId().equals(sid)).orElseThrow(()->new ApiException(HttpStatus.NOT_FOUND,"발주 계획을 찾을 수 없어요."));}
 @GetMapping @Transactional(readOnly=true) public InventoryOperationsController.SavedPlan get(@RequestAttribute(AuthInterceptor.ACCOUNT)Account a,@PathVariable Long storeId,@PathVariable Long planId){return InventoryOperationsController.planView(plan(a,storeId,planId));}
 @PostMapping("/submit") @Transactional public InventoryOperationsController.SavedPlan submit(@RequestAttribute(AuthInterceptor.ACCOUNT)Account a,@PathVariable Long storeId,@PathVariable Long planId,@RequestBody Revision r){var s=access.requireOwner(a,storeId);locks.lock(s);var p=plan(a,storeId,planId);if(p.getOrderedAt()==null&&r.revision()!=p.getRevision())throw new ApiException(HttpStatus.CONFLICT,"계획이 변경됐어요. 다시 조회해주세요.");p.submit();return InventoryOperationsController.planView(p);}
}

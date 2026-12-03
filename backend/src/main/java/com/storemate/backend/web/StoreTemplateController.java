package com.storemate.backend.web;
import com.storemate.backend.domain.*;import com.storemate.backend.repo.*;import org.springframework.http.HttpStatus;import org.springframework.web.bind.annotation.*;import org.springframework.transaction.annotation.Transactional;import java.util.*;
@RestController @RequestMapping("/api/stores/{storeId}/template") public class StoreTemplateController {
 private final StoreAccess access;private final StoreTemplateRepository templates;
 public StoreTemplateController(StoreAccess access,StoreTemplateRepository templates){this.access=access;this.templates=templates;}
 public record Template(String industry,boolean expiryEnabled,List<String> categories,List<String> examples,long revision){}
 static Template preset(String name){return switch(name==null?"":name){case "카페"->new Template(name,true,List.of("원두","우유·음료","디저트","소모품"),List.of("커피 머신 청소","우유 유통기한 확인","테이블 정리"),0);case "만화카페"->new Template(name,true,List.of("도서","식음료","소모품"),List.of("도서 정리","좌석 정리","식음료 재고 확인"),0);case "음식점"->new Template(name,true,List.of("식재료","냉장·냉동","음료","소모품"),List.of("식재료 유통기한 확인","주방 위생 점검","마감 청소"),0);case "화장품"->new Template(name,true,List.of("스킨케어","메이크업","클렌징","헤어·바디","소품"),List.of("테스터 위생 점검","진열대 정리","사용기한 확인"),0);case "의류점"->new Template(name,false,List.of("상의","하의","아우터","신발","액세서리"),List.of("진열 정리","피팅룸 점검"),0);case "소매점"->new Template(name,true,List.of("식품","생활용품","잡화"),List.of("진열대 정리","재고 보충","유통기한 확인"),0);default->new Template("기타",true,List.of("기타"),List.of("매장 정리","비품 점검"),0);};}
 private Template view(StoreTemplate t){return new Template(t.getIndustry(),t.isExpiryEnabled(),List.copyOf(t.getCategories()),List.copyOf(t.getExamples()),t.getRevision());}
 @GetMapping @Transactional(readOnly=true) public Template get(@RequestAttribute(AuthInterceptor.ACCOUNT)Account a,@PathVariable Long storeId){Store s=access.requireMember(a,storeId);return templates.findById(storeId).map(this::view).orElse(preset(s.getType()));}
}

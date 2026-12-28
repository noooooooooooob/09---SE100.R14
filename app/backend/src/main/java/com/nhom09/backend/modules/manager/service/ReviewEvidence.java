package com.nhom09.backend.modules.manager.service;

import java.math.BigDecimal;
import java.text.Normalizer;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Matches recorded clinical evidence to the current package, not to a historical invoice.
 * A group with unspecified components is never priced from a partial match.
 */
final class ReviewEvidence {
    private ReviewEvidence() {}

    private static final String BASIC = "xet nghiem co ban";
    private static final String LIPID = "xet nghiem mo mau";
    private static final String GLUCOSE_FASTING = "duong huyet luc doi";
    private static final String CHOLESTEROL = "cholesterol toan phan";

    private static String key(Object value) {
        String normalized = Normalizer.normalize(Objects.toString(value, ""), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "").toLowerCase(Locale.ROOT).replace('đ', 'd')
                .replaceAll("[^\\p{L}\\p{N}]+", " ").strip();
        return switch (normalized) {
            case "ecg", "dien tim", "dien tim ecg", "do dien tim", "do dien tim ecg" -> "dien tim ecg";
            case "xet nghiem duong huyet luc doi", "glucose luc doi", "fasting glucose" -> GLUCOSE_FASTING;
            case "xet nghiem cholesterol toan phan", "total cholesterol" -> CHOLESTEROL;
            default -> normalized;
        };
    }

    private static boolean yes(Map<String,Object> row, String field) {
        return Boolean.TRUE.equals(row.get(field));
    }

    private static String name(Map<String,Object> row) {
        return Objects.toString(row.get("name"), "").strip();
    }

    private static Map<String,List<Map<String,Object>>> group(List<Map<String,Object>> rows) {
        return rows.stream().filter(row -> !key(name(row)).isBlank())
                .collect(Collectors.groupingBy(row -> key(name(row)), TreeMap::new, Collectors.toList()));
    }

    private static String names(List<Map<String,Object>> rows) {
        return rows.stream().map(ReviewEvidence::name).distinct().sorted().collect(Collectors.joining(", "));
    }

    private static long values(List<Map<String,Object>> rows) {
        return rows.stream().filter(row -> yes(row, "hasValue")).count();
    }

    private static BigDecimal price(List<Map<String,Object>> plans) {
        BigDecimal price = null;
        for (var row : plans) {
            if (!(row.get("price") instanceof Number n)) return null;
            var next = new BigDecimal(n.toString());
            if (next.signum() < 0 || (price != null && price.compareTo(next) != 0)) return null;
            price = next;
        }
        return price;
    }

    private record Match(String status, long count, String source) {
        static Match found(long count, String source) { return new Match("MATCHED", count, source); }
        static Match partial(long count, String source) { return new Match("PARTIAL", count, source); }
        static Match missing(String source) { return new Match("MISSING", 0, source); }
    }

    private static Match clinical(String service, Map<String,Object> facts) {
        return switch (service) {
            case "do sinh hieu" -> yes(facts,"reviewVitalsFull")
                    ? Match.found(1,"SINHHIEU: có huyết áp, nhịp tim, nhiệt độ")
                    : yes(facts,"reviewVitalsAny") ? Match.partial(1,"SINHHIEU: mới có một phần chỉ số")
                    : Match.missing("Chưa có chỉ số sinh hiệu");
            case "do huyet ap" -> yes(facts,"reviewBloodPressure")
                    ? Match.found(1,"SINHHIEU: có huyết áp tâm thu và tâm trương")
                    : Match.missing("Chưa đủ hai chỉ số huyết áp");
            case "danh gia bmi" -> yes(facts,"reviewBmi")
                    ? Match.found(1,"SINHHIEU: có BMI")
                    : Match.missing("Chưa có BMI");
            case "kham tong quat" -> yes(facts,"reviewExamConclusion")
                    ? Match.found(1,"PHIEUKHAM: đã hoàn tất, có kết luận và mức nguy cơ xác nhận")
                    : Match.missing("Phiếu chưa đủ căn cứ kết luận và mức nguy cơ xác nhận");
            case "tu van suc khoe" -> yes(facts,"reviewAdvice")
                    ? Match.found(1,"PHIEUKHAM: có lời dặn sau khám")
                    : Match.missing("Chưa có lời dặn sau khám");
            case "tu van dinh duong", "tu van suc khoe tim mach" -> yes(facts,"reviewAdvice")
                    ? Match.partial(1,"Có lời dặn chung; chưa xác định nội dung tư vấn chuyên biệt")
                    : Match.missing("Chưa có lời dặn sau khám");
            default -> null;
        };
    }

    private static Map<String,Object> item(String name, BigDecimal price, Boolean mandatory,
                                           boolean inPackage, Match match) {
        Map<String,Object> item = new LinkedHashMap<>();
        item.put("name",name);
        item.put("price",price);
        item.put("mandatory",mandatory);
        item.put("inPackage",inPackage);
        item.put("resultCount",match.count());
        item.put("evidenceStatus",match.status());
        item.put("evidenceSource",match.source());
        item.put("countedInReference",inPackage && price != null && "MATCHED".equals(match.status()));
        return item;
    }

    static void describe(Map<String,Object> row, List<Map<String,Object>> plannedRows,
                         List<Map<String,Object>> labRows) {
        Map<Object,Map<String,Object>> planById = new HashMap<>();
        for (var planned : plannedRows) planById.put(planned.get("maChiDinh"), planned);
        var plansByName = group(plannedRows);
        Map<String,List<Map<String,Object>>> directResults = new HashMap<>();
        Set<Object> linkedIds = new HashSet<>();
        List<Map<String,Object>> unlinkedLegacy = new ArrayList<>();
        List<Map<String,Object>> unresolved = new ArrayList<>();
        for (var lab : labRows) {
            Object id = lab.get("maChiDinh");
            String labName = key(name(lab));
            var namedPlans = plansByName.getOrDefault(labName, List.of());
            // A stored ID must belong to this package. Only results without an ID may fall back to a unique name.
            var planned = id != null ? planById.get(id) : namedPlans.size() == 1 ? namedPlans.getFirst() : null;
            if (planned != null) {
                linkedIds.add(planned.get("maChiDinh"));
                directResults.computeIfAbsent(key(name(planned)), ignored -> new ArrayList<>()).add(lab);
            } else if (id == null && namedPlans.isEmpty()) {
                unlinkedLegacy.add(lab);
            } else {
                unresolved.add(lab);
            }
        }
        var plans = group(plannedRows.stream()
                .filter(planned -> yes(planned, "active") || linkedIds.contains(planned.get("maChiDinh"))).toList());
        var legacyResults = group(unlinkedLegacy);
        Set<String> related = new HashSet<>();
        List<Map<String,Object>> items = new ArrayList<>();
        for (var entry : plans.entrySet()) {
            String service = entry.getKey();
            var planned = entry.getValue();
            var direct = directResults.getOrDefault(service,List.of());
            long directCount = values(direct);
            Match match = clinical(service,row);
            if (match == null) {
                match = directCount > 0 ? Match.found(directCount,"KETQUACANLAMSANG: " + names(direct))
                        : Match.missing(direct.isEmpty() ? "Chưa có kết quả tương ứng" : "Có tên xét nghiệm nhưng chưa nhập giá trị");
            }
            if (BASIC.equals(service) || LIPID.equals(service)) {
                // The schema stores group names, not group membership. Known physician
                // result names are only candidates until components are independently verified.
                List<String> candidates = LIPID.equals(service) ? List.of(CHOLESTEROL)
                        : plans.containsKey(LIPID) ? List.of(GLUCOSE_FASTING)
                        : List.of(GLUCOSE_FASTING,CHOLESTEROL);
                List<Map<String,Object>> possible = new ArrayList<>();
                for (String candidate : candidates) {
                    if (directResults.containsKey(candidate)) continue;
                    var results = legacyResults.getOrDefault(candidate,List.of());
                    if (values(results) > 0) {
                        possible.addAll(results);
                        related.add(candidate);
                    }
                }
                // Do not add a bundle's reference price on top of separately matched components.
                boolean overlap = (BASIC.equals(service) && plans.containsKey(LIPID))
                        || (BASIC.equals(service) && values(directResults.getOrDefault(GLUCOSE_FASTING,List.of())) > 0)
                        || values(directResults.getOrDefault(CHOLESTEROL,List.of())) > 0;
                if (values(possible) > 0) {
                    match = Match.partial(values(possible) + directCount,
                            "KETQUACANLAMSANG: " + names(possible)
                                    + " — chưa có cấu hình thành phần để xác nhận đủ nhóm");
                } else if (directCount > 0 && overlap) {
                    match = Match.partial(directCount,"Có kết quả theo tên nhóm nhưng có khả năng chồng lặp chỉ định; cần đối chiếu");
                } else if (overlap && directCount == 0) {
                    match = Match.missing("Có chỉ định thành phần hoặc nhóm liên quan; chưa xác nhận đủ nhóm và không cộng giá trùng");
                }
            }
            // When both a general measurement and its individual component are evidenced by
            // the same source, show the component, but exclude its price from the subtotal.
            BigDecimal price = price(planned);
            var result = item(names(planned),price,planned.stream().anyMatch(p -> yes(p,"mandatory")),true,match);
            if (price == null) {
                result.put("countedInReference",false);
                result.put("evidenceSource",match.source() + " · Thiếu đơn giá hoặc đơn giá không thống nhất");
            }
            if ("do huyet ap".equals(service) && plans.containsKey("do sinh hieu") && yes(row,"reviewVitalsFull")) {
                result.put("countedInReference",false);
                result.put("evidenceSource",match.source() + " · Trùng nguồn với đo sinh hiệu; chưa cộng giá riêng");
            }
            items.add(result);
        }
        List<String> unmatched = new ArrayList<>();
        unlinkedLegacy.stream().filter(lab -> !related.contains(key(name(lab)))).forEach(unresolved::add);
        for (var results : group(unresolved).values()) {
            String name = names(results);
            unmatched.add(name);
            items.add(item(name,null,null,false,new Match("UNMAPPED",values(results),
                    values(results)>0 ? "Có kết quả cận lâm sàng nhưng chưa xác định chỉ định tương ứng trong gói hiện tại"
                            : "Có tên xét nghiệm nhưng chưa có giá trị và chưa xác định chỉ định tương ứng")));
        }
        items.sort(Comparator.comparing(i -> Objects.toString(i.get("name"),"")));
        List<BigDecimal> prices = items.stream().filter(i -> yes(i,"countedInReference"))
                .map(i -> (BigDecimal)i.get("price")).toList();
        row.put("costItems",items);
        row.put("referenceCost",prices.isEmpty() ? null : prices.stream().reduce(BigDecimal.ZERO,BigDecimal::add));
        row.put("canDoiChieu",unmatched.isEmpty() ? null : String.join(", ",unmatched));
        for (String field : List.of("reviewVitalsFull","reviewVitalsAny","reviewBloodPressure","reviewBmi","reviewExamConclusion","reviewAdvice")) row.remove(field);
    }
}

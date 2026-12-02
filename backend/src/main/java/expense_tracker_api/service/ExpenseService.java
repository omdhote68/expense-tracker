package expense_tracker_api.service;

import expense_tracker_api.dto.*;
import expense_tracker_api.exception.ApiException;
import expense_tracker_api.model.Expense;
import expense_tracker_api.repository.ExpenseRepository;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ExpenseService {

    private static final int MAX_PAGE_SIZE = 100;
    private static final int TREND_MONTHS = 6;

    private final ExpenseRepository expenseRepository;

    @Transactional
    public ExpenseResponse addExpense(Long userId, ExpenseRequest request) {
        Expense expense = new Expense();
        expense.setUserId(userId);
        apply(expense, request);
        return ExpenseResponse.from(expenseRepository.save(expense));
    }

    @Transactional
    public ExpenseResponse updateExpense(Long userId, Long expenseId, ExpenseRequest request) {
        Expense expense = findOwned(userId, expenseId);
        apply(expense, request);
        return ExpenseResponse.from(expenseRepository.save(expense));
    }

    @Transactional(readOnly = true)
    public ExpenseResponse getExpense(Long userId, Long expenseId) {
        return ExpenseResponse.from(findOwned(userId, expenseId));
    }

    @Transactional
    public void deleteExpense(Long userId, Long expenseId) {
        expenseRepository.delete(findOwned(userId, expenseId));
    }

    @Transactional(readOnly = true)
    public PageResponse<ExpenseResponse> search(Long userId, String category, LocalDate from, LocalDate to,
                                                String query, int page, int size) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new ApiException(org.springframework.http.HttpStatus.BAD_REQUEST, "'from' must not be after 'to'");
        }
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        int safePage = Math.max(page, 0);

        Specification<Expense> spec = (root, cq, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("userId"), userId));
            if (hasText(category)) {
                predicates.add(cb.equal(cb.lower(root.get("category")), category.trim().toLowerCase(Locale.ROOT)));
            }
            if (from != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("date"), from));
            }
            if (to != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("date"), to));
            }
            if (hasText(query)) {
                String escaped = query.trim().toLowerCase(Locale.ROOT)
                        .replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
                predicates.add(cb.like(cb.lower(root.get("title")), "%" + escaped + "%", '\\'));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Sort sort = Sort.by(Sort.Direction.DESC, "date").and(Sort.by(Sort.Direction.DESC, "id"));
        return PageResponse.from(expenseRepository.findAll(spec, PageRequest.of(safePage, safeSize, sort))
                .map(ExpenseResponse::from));
    }

    @Transactional(readOnly = true)
    public List<String> getCategories(Long userId) {
        return expenseRepository.findDistinctCategories(userId);
    }

    @Transactional(readOnly = true)
    public AnalyticsResponse getAnalytics(Long userId) {
        BigDecimal total = expenseRepository.sumByUserId(userId);
        long count = expenseRepository.countByUserId(userId);
        List<CategoryTotal> breakdown = expenseRepository.totalsByCategory(userId);

        // Monthly trend: the last N calendar months, including months with no spending.
        YearMonth current = YearMonth.now();
        YearMonth first = current.minusMonths(TREND_MONTHS - 1L);
        Map<YearMonth, BigDecimal> byMonth = expenseRepository
                .findByUserIdAndDateGreaterThanEqual(userId, first.atDay(1)).stream()
                .collect(Collectors.groupingBy(e -> YearMonth.from(e.getDate()),
                        Collectors.reducing(BigDecimal.ZERO, Expense::getAmount, BigDecimal::add)));

        List<MonthlyTotal> monthly = new ArrayList<>();
        for (YearMonth m = first; !m.isAfter(current); m = m.plusMonths(1)) {
            monthly.add(new MonthlyTotal(m.toString(), byMonth.getOrDefault(m, BigDecimal.ZERO)));
        }

        BigDecimal thisMonth = byMonth.getOrDefault(current, BigDecimal.ZERO);
        BigDecimal lastMonth = byMonth.getOrDefault(current.minusMonths(1), BigDecimal.ZERO);

        return new AnalyticsResponse(total, count, thisMonth, lastMonth, breakdown, monthly);
    }

    // ---- helpers -------------------------------------------------------------------------------

    private Expense findOwned(Long userId, Long expenseId) {
        // 404 (not 403) when it belongs to someone else, so ids can't be probed.
        return expenseRepository.findByIdAndUserId(expenseId, userId)
                .orElseThrow(() -> ApiException.notFound("Expense not found"));
    }

    private void apply(Expense expense, ExpenseRequest request) {
        expense.setTitle(request.title().trim());
        expense.setAmount(request.amount());
        expense.setCategory(normalizeCategory(request.category()));
        expense.setDate(request.date() != null ? request.date() : LocalDate.now());
        expense.setNote(hasText(request.note()) ? request.note().trim() : null);
    }

    /** Trim and capitalise the first letter so "food" and "Food" are one category. */
    private static String normalizeCategory(String raw) {
        String c = raw.trim();
        return Character.toUpperCase(c.charAt(0)) + c.substring(1);
    }

    private static boolean hasText(String s) {
        return s != null && !s.isBlank();
    }
}

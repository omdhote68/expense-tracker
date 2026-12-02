package expense_tracker_api.controller;

import expense_tracker_api.dto.*;
import expense_tracker_api.service.ExpenseService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/expenses")
@RequiredArgsConstructor
public class ExpenseController {

    private final ExpenseService expenseService;

    @PostMapping
    public ResponseEntity<ExpenseResponse> add(@AuthenticationPrincipal Long userId,
                                               @Valid @RequestBody ExpenseRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(expenseService.addExpense(userId, request));
    }

    /** Filterable, paginated list: ?category=&from=yyyy-MM-dd&to=yyyy-MM-dd&q=text&page=0&size=20 */
    @GetMapping
    public PageResponse<ExpenseResponse> list(
            @AuthenticationPrincipal Long userId,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false, name = "q") String query,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return expenseService.search(userId, category, from, to, query, page, size);
    }

    @GetMapping("/analytics")
    public AnalyticsResponse analytics(@AuthenticationPrincipal Long userId) {
        return expenseService.getAnalytics(userId);
    }

    @GetMapping("/categories")
    public List<String> categories(@AuthenticationPrincipal Long userId) {
        return expenseService.getCategories(userId);
    }

    @GetMapping("/{id}")
    public ExpenseResponse get(@AuthenticationPrincipal Long userId, @PathVariable Long id) {
        return expenseService.getExpense(userId, id);
    }

    @PutMapping("/{id}")
    public ExpenseResponse update(@AuthenticationPrincipal Long userId, @PathVariable Long id,
                                  @Valid @RequestBody ExpenseRequest request) {
        return expenseService.updateExpense(userId, id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal Long userId, @PathVariable Long id) {
        expenseService.deleteExpense(userId, id);
        return ResponseEntity.noContent().build();
    }
}

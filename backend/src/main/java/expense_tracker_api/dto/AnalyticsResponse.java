package expense_tracker_api.dto;

import java.math.BigDecimal;
import java.util.List;

public record AnalyticsResponse(
        BigDecimal totalSpent,
        long expenseCount,
        BigDecimal thisMonthTotal,
        BigDecimal lastMonthTotal,
        List<CategoryTotal> breakdown,
        List<MonthlyTotal> monthly
) {}

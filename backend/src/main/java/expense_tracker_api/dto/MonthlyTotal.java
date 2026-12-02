package expense_tracker_api.dto;

import java.math.BigDecimal;

/** {@code month} is formatted as yyyy-MM. */
public record MonthlyTotal(String month, BigDecimal total) {}

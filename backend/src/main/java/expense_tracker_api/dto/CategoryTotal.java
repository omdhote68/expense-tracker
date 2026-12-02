package expense_tracker_api.dto;

import java.math.BigDecimal;

public record CategoryTotal(String category, BigDecimal total, Long count) {}

package expense_tracker_api.dto;

public record AuthResponse(String token, Long userId, String username, String email) {}

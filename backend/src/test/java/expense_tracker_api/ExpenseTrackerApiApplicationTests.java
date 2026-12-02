package expense_tracker_api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.hamcrest.Matchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class ExpenseTrackerApiApplicationTests {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    // ---- helpers -------------------------------------------------------------------------------

    private String register(String email) throws Exception {
        MvcResult r = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"Test User\",\"email\":\"" + email + "\",\"password\":\"password123\"}"))
                .andExpect(status().isCreated())
                .andReturn();
        return json.readTree(r.getResponse().getContentAsString()).get("token").asText();
    }

    private String uniqueEmail() {
        return "user-" + UUID.randomUUID() + "@example.com";
    }

    private long createExpense(String token, String title, String amount, String category, LocalDate date) throws Exception {
        String body = "{\"title\":\"" + title + "\",\"amount\":" + amount + ",\"category\":\"" + category
                + "\",\"date\":\"" + date + "\"}";
        MvcResult r = mvc.perform(post("/api/expenses").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode node = json.readTree(r.getResponse().getContentAsString());
        return node.get("id").asLong();
    }

    // ---- auth ----------------------------------------------------------------------------------

    @Test
    void registerLoginAndMe() throws Exception {
        String email = uniqueEmail();
        register(email);

        MvcResult login = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email.toUpperCase() + "\",\"password\":\"password123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn();
        String token = json.readTree(login.getResponse().getContentAsString()).get("token").asText();

        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.password").doesNotExist());
    }

    @Test
    void duplicateEmailIsRejected() throws Exception {
        String email = uniqueEmail();
        register(email);
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"Other\",\"email\":\"" + email + "\",\"password\":\"password123\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    void wrongPasswordIsUnauthorized() throws Exception {
        String email = uniqueEmail();
        register(email);
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"not-the-password\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Invalid email or password"));
    }

    @Test
    void registrationValidationReportsFieldErrors() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"\",\"email\":\"nope\",\"password\":\"short\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.email").exists())
                .andExpect(jsonPath("$.fieldErrors.password").exists())
                .andExpect(jsonPath("$.fieldErrors.username").exists());
    }

    @Test
    void protectedEndpointsRequireAToken() throws Exception {
        mvc.perform(get("/api/expenses")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/expenses").header("Authorization", "Bearer garbage"))
                .andExpect(status().isUnauthorized());
    }

    // ---- expenses ------------------------------------------------------------------------------

    @Test
    void expenseCrudLifecycle() throws Exception {
        String token = register(uniqueEmail());
        long id = createExpense(token, "Lunch", "12.50", "food", LocalDate.now());

        mvc.perform(get("/api/expenses").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].category").value("Food"))
                .andExpect(jsonPath("$.content[0].amount").value(12.50));

        mvc.perform(put("/api/expenses/" + id).header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Dinner\",\"amount\":30.00,\"category\":\"Food\",\"note\":\"with friends\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Dinner"))
                .andExpect(jsonPath("$.note").value("with friends"));

        mvc.perform(delete("/api/expenses/" + id).header("Authorization", "Bearer " + token))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/expenses/" + id).header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound());
    }

    @Test
    void expenseValidation() throws Exception {
        String token = register(uniqueEmail());
        mvc.perform(post("/api/expenses").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"\",\"amount\":-5,\"category\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.title").exists())
                .andExpect(jsonPath("$.fieldErrors.amount").exists())
                .andExpect(jsonPath("$.fieldErrors.category").exists());
    }

    @Test
    void usersCannotSeeOrModifyEachOthersExpenses() throws Exception {
        String alice = register(uniqueEmail());
        String bob = register(uniqueEmail());
        long aliceExpense = createExpense(alice, "Secret", "99.00", "Other", LocalDate.now());

        mvc.perform(get("/api/expenses").header("Authorization", "Bearer " + bob))
                .andExpect(jsonPath("$.totalElements").value(0));
        mvc.perform(get("/api/expenses/" + aliceExpense).header("Authorization", "Bearer " + bob))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/expenses/" + aliceExpense).header("Authorization", "Bearer " + bob))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/expenses/" + aliceExpense).header("Authorization", "Bearer " + alice))
                .andExpect(status().isOk());
    }

    @Test
    void filtersByCategoryDateAndText() throws Exception {
        String token = register(uniqueEmail());
        LocalDate today = LocalDate.now();
        createExpense(token, "Coffee beans", "8.00", "Food", today);
        createExpense(token, "Bus pass", "40.00", "Transport", today.minusDays(10));
        createExpense(token, "Pizza", "15.00", "Food", today.minusDays(20));

        mvc.perform(get("/api/expenses").param("category", "food").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.totalElements").value(2));
        mvc.perform(get("/api/expenses").param("from", today.minusDays(12).toString())
                        .header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.totalElements").value(2));
        mvc.perform(get("/api/expenses").param("q", "PIZ").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].title").value("Pizza"));
        mvc.perform(get("/api/expenses").param("size", "1").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.totalPages").value(3));
        mvc.perform(get("/api/expenses").param("from", "2030-01-02").param("to", "2030-01-01")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest());
    }

    @Test
    void analyticsAddsUpCorrectly() throws Exception {
        String token = register(uniqueEmail());
        LocalDate today = LocalDate.now();
        createExpense(token, "A", "10.10", "Food", today);
        createExpense(token, "B", "20.20", "Food", today);
        createExpense(token, "C", "5.00", "Transport", today.minusMonths(1));

        mvc.perform(get("/api/expenses/analytics").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalSpent").value(35.30))
                .andExpect(jsonPath("$.expenseCount").value(3))
                .andExpect(jsonPath("$.thisMonthTotal").value(30.30))
                .andExpect(jsonPath("$.lastMonthTotal").value(5.00))
                .andExpect(jsonPath("$.breakdown[0].category").value("Food"))
                .andExpect(jsonPath("$.breakdown[0].total").value(30.30))
                .andExpect(jsonPath("$.monthly", hasSize(6)));
    }

    @Test
    void healthEndpointIsPublic() throws Exception {
        mvc.perform(get("/actuator/health")).andExpect(status().isOk());
    }
}

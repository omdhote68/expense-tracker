package expense_tracker_api.repository;

import expense_tracker_api.dto.CategoryTotal;
import expense_tracker_api.model.Expense;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ExpenseRepository extends JpaRepository<Expense, Long>, JpaSpecificationExecutor<Expense> {

    /** Every lookup is scoped by user id so one user can never touch another's data. */
    Optional<Expense> findByIdAndUserId(Long id, Long userId);

    List<Expense> findByUserIdAndDateGreaterThanEqual(Long userId, LocalDate since);

    long countByUserId(Long userId);

    @Query("select coalesce(sum(e.amount), 0) from Expense e where e.userId = :userId")
    BigDecimal sumByUserId(@Param("userId") Long userId);

    @Query("select new expense_tracker_api.dto.CategoryTotal(e.category, sum(e.amount), count(e)) "
            + "from Expense e where e.userId = :userId group by e.category order by sum(e.amount) desc")
    List<CategoryTotal> totalsByCategory(@Param("userId") Long userId);

    @Query("select distinct e.category from Expense e where e.userId = :userId order by e.category")
    List<String> findDistinctCategories(@Param("userId") Long userId);
}

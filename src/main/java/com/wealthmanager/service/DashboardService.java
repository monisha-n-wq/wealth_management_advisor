package com.wealthmanager.service;

import com.wealthmanager.dto.DashboardSummary;
import com.wealthmanager.model.Account;
import com.wealthmanager.model.Goal;
import com.wealthmanager.model.Investment;
import com.wealthmanager.model.Transaction;
import com.wealthmanager.repository.AccountRepository;
import com.wealthmanager.repository.GoalRepository;
import com.wealthmanager.repository.InvestmentRepository;
import com.wealthmanager.repository.TransactionRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class DashboardService {

    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final InvestmentRepository investmentRepository;
    private final GoalRepository goalRepository;
    private final CurrentUserService currentUserService;

    public DashboardService(AccountRepository accountRepository,
                             TransactionRepository transactionRepository,
                             InvestmentRepository investmentRepository,
                             GoalRepository goalRepository,
                             CurrentUserService currentUserService) {
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.investmentRepository = investmentRepository;
        this.goalRepository = goalRepository;
        this.currentUserService = currentUserService;
    }

    public DashboardSummary getSummary() {
        Long userId = currentUserService.getCurrentUser().getId();

        List<Account> accounts = accountRepository.findByUserIdOrderByCreatedAtDesc(userId);
        List<Investment> investments = investmentRepository.findByUserIdOrderByPurchaseDateDesc(userId);
        List<Goal> goals = goalRepository.findByUserIdOrderByDeadlineAsc(userId);

        double assetBalance = accounts.stream()
                .filter(a -> a.getType() != Account.AccountType.CREDIT_CARD && a.getType() != Account.AccountType.LOAN)
                .mapToDouble(Account::getBalance).sum();

        double liabilityBalance = accounts.stream()
                .filter(a -> a.getType() == Account.AccountType.CREDIT_CARD || a.getType() == Account.AccountType.LOAN)
                .mapToDouble(a -> Math.abs(a.getBalance())).sum();

        double investedValue = investments.stream().mapToDouble(Investment::getInvestedValue).sum();
        double currentInvestmentValue = investments.stream().mapToDouble(Investment::getCurrentValue).sum();
        double investmentGainLoss = currentInvestmentValue - investedValue;

        double totalAssets = assetBalance + currentInvestmentValue;
        double netWorth = totalAssets - liabilityBalance;

        YearMonth thisMonth = YearMonth.now();
        LocalDate start = thisMonth.atDay(1);
        LocalDate end = thisMonth.atEndOfMonth();
        List<Transaction> monthTx = transactionRepository.findByUserIdAndDateBetween(userId, start, end);

        double monthlyIncome = monthTx.stream()
                .filter(t -> t.getType() == Transaction.TransactionType.INCOME)
                .mapToDouble(Transaction::getAmount).sum();
        double monthlyExpense = monthTx.stream()
                .filter(t -> t.getType() == Transaction.TransactionType.EXPENSE)
                .mapToDouble(Transaction::getAmount).sum();

        Map<String, Double> expenseByCategory = new HashMap<>();
        for (Transaction t : monthTx) {
            if (t.getType() == Transaction.TransactionType.EXPENSE) {
                expenseByCategory.merge(t.getCategory(), t.getAmount(), Double::sum);
            }
        }

        List<Map<String, Object>> goalsProgress = new ArrayList<>();
        for (Goal g : goals) {
            Map<String, Object> gp = new HashMap<>();
            gp.put("id", g.getId());
            gp.put("name", g.getName());
            gp.put("targetAmount", g.getTargetAmount());
            gp.put("currentAmount", g.getCurrentAmount());
            double pct = g.getTargetAmount() == 0 ? 0 : Math.min(100.0, (g.getCurrentAmount() / g.getTargetAmount()) * 100.0);
            gp.put("percentComplete", Math.round(pct * 10.0) / 10.0);
            gp.put("deadline", g.getDeadline());
            goalsProgress.add(gp);
        }

        return new DashboardSummary(
                totalAssets,
                liabilityBalance,
                netWorth,
                monthlyIncome,
                monthlyExpense,
                monthlyIncome - monthlyExpense,
                investedValue,
                currentInvestmentValue,
                investmentGainLoss,
                expenseByCategory,
                goalsProgress
        );
    }
}

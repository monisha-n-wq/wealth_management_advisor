package com.wealthmanager.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.List;
import java.util.Map;

@Getter
@AllArgsConstructor
public class DashboardSummary {
    private Double totalAssets;
    private Double totalLiabilities;
    private Double netWorth;
    private Double monthlyIncome;
    private Double monthlyExpense;
    private Double monthlySavings;
    private Double totalInvestedValue;
    private Double totalCurrentInvestmentValue;
    private Double totalInvestmentGainLoss;
    private Map<String, Double> expenseByCategory;
    private List<Map<String, Object>> goalsProgress;
}

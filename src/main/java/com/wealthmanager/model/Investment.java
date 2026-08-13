package com.wealthmanager.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "investment")
@Getter
@Setter
@NoArgsConstructor
public class Investment {

    public enum InvestmentType { STOCK, MUTUAL_FUND, ETF, CRYPTO, BOND, GOLD, REAL_ESTATE, OTHER }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private InvestmentType type;

    @Column(nullable = false)
    private Double quantity;

    @Column(nullable = false)
    private Double buyPrice;

    @Column(nullable = false)
    private Double currentPrice;

    private LocalDate purchaseDate;

    @Transient
    public Double getInvestedValue() {
        return quantity * buyPrice;
    }

    @Transient
    public Double getCurrentValue() {
        return quantity * currentPrice;
    }

    @Transient
    public Double getGainLoss() {
        return getCurrentValue() - getInvestedValue();
    }

    @Transient
    public Double getGainLossPercent() {
        double invested = getInvestedValue();
        if (invested == 0) return 0.0;
        return (getGainLoss() / invested) * 100.0;
    }
}

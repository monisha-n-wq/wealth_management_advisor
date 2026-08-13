package com.wealthmanager.repository;

import com.wealthmanager.model.Investment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface InvestmentRepository extends JpaRepository<Investment, Long> {
    List<Investment> findByUserIdOrderByPurchaseDateDesc(Long userId);
}

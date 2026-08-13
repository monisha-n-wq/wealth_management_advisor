package com.wealthmanager.service;

import com.wealthmanager.model.Investment;
import com.wealthmanager.repository.InvestmentRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class InvestmentService {

    private final InvestmentRepository investmentRepository;
    private final CurrentUserService currentUserService;

    public InvestmentService(InvestmentRepository investmentRepository, CurrentUserService currentUserService) {
        this.investmentRepository = investmentRepository;
        this.currentUserService = currentUserService;
    }

    public List<Investment> getAll() {
        return investmentRepository.findByUserIdOrderByPurchaseDateDesc(currentUserService.getCurrentUser().getId());
    }

    public Investment create(Investment investment) {
        investment.setUser(currentUserService.getCurrentUser());
        return investmentRepository.save(investment);
    }

    public Investment update(Long id, Investment updated) {
        Investment existing = getOwned(id);
        existing.setName(updated.getName());
        existing.setType(updated.getType());
        existing.setQuantity(updated.getQuantity());
        existing.setBuyPrice(updated.getBuyPrice());
        existing.setCurrentPrice(updated.getCurrentPrice());
        existing.setPurchaseDate(updated.getPurchaseDate());
        return investmentRepository.save(existing);
    }

    public void delete(Long id) {
        investmentRepository.delete(getOwned(id));
    }

    private Investment getOwned(Long id) {
        Investment investment = investmentRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Investment not found"));
        Long currentUserId = currentUserService.getCurrentUser().getId();
        if (!investment.getUser().getId().equals(currentUserId)) {
            throw new IllegalArgumentException("Not authorized to access this investment");
        }
        return investment;
    }
}

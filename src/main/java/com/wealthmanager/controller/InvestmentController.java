package com.wealthmanager.controller;

import com.wealthmanager.model.Investment;
import com.wealthmanager.service.InvestmentService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/investments")
public class InvestmentController {

    private final InvestmentService investmentService;

    public InvestmentController(InvestmentService investmentService) {
        this.investmentService = investmentService;
    }

    @GetMapping
    public List<Investment> getAll() {
        return investmentService.getAll();
    }

    @PostMapping
    public Investment create(@RequestBody Investment investment) {
        return investmentService.create(investment);
    }

    @PutMapping("/{id}")
    public Investment update(@PathVariable Long id, @RequestBody Investment investment) {
        return investmentService.update(id, investment);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        investmentService.delete(id);
    }
}

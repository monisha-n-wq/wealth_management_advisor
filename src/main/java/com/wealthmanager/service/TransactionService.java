package com.wealthmanager.service;

import com.wealthmanager.model.Transaction;
import com.wealthmanager.model.User;
import com.wealthmanager.repository.AccountRepository;
import com.wealthmanager.repository.TransactionRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final AccountRepository accountRepository;
    private final CurrentUserService currentUserService;

    public TransactionService(TransactionRepository transactionRepository,
                               AccountRepository accountRepository,
                               CurrentUserService currentUserService) {
        this.transactionRepository = transactionRepository;
        this.accountRepository = accountRepository;
        this.currentUserService = currentUserService;
    }

    public List<Transaction> getAll() {
        return transactionRepository.findByUserIdOrderByDateDesc(currentUserService.getCurrentUser().getId());
    }

    public Transaction create(Transaction transaction) {
        User user = currentUserService.getCurrentUser();
        transaction.setUser(user);

        if (transaction.getAccount() != null && transaction.getAccount().getId() != null) {
            accountRepository.findById(transaction.getAccount().getId()).ifPresent(acc -> {
                transaction.setAccount(acc);
                double delta = transaction.getType() == Transaction.TransactionType.INCOME
                        ? transaction.getAmount() : -transaction.getAmount();
                acc.setBalance(acc.getBalance() + delta);
                accountRepository.save(acc);
            });
        } else {
            transaction.setAccount(null);
        }

        return transactionRepository.save(transaction);
    }

    public void delete(Long id) {
        Transaction existing = transactionRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Transaction not found"));
        Long currentUserId = currentUserService.getCurrentUser().getId();
        if (!existing.getUser().getId().equals(currentUserId)) {
            throw new IllegalArgumentException("Not authorized to access this transaction");
        }
        // reverse balance effect if linked to an account
        if (existing.getAccount() != null) {
            double delta = existing.getType() == Transaction.TransactionType.INCOME
                    ? -existing.getAmount() : existing.getAmount();
            existing.getAccount().setBalance(existing.getAccount().getBalance() + delta);
            accountRepository.save(existing.getAccount());
        }
        transactionRepository.delete(existing);
    }
}

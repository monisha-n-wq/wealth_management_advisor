package com.wealthmanager.service;

import com.wealthmanager.model.Account;
import com.wealthmanager.model.User;
import com.wealthmanager.repository.AccountRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AccountService {

    private final AccountRepository accountRepository;
    private final CurrentUserService currentUserService;

    public AccountService(AccountRepository accountRepository, CurrentUserService currentUserService) {
        this.accountRepository = accountRepository;
        this.currentUserService = currentUserService;
    }

    public List<Account> getAll() {
        return accountRepository.findByUserIdOrderByCreatedAtDesc(currentUserService.getCurrentUser().getId());
    }

    public Account create(Account account) {
        User user = currentUserService.getCurrentUser();
        account.setUser(user);
        return accountRepository.save(account);
    }

    public Account update(Long id, Account updated) {
        Account existing = getOwned(id);
        existing.setName(updated.getName());
        existing.setType(updated.getType());
        existing.setBalance(updated.getBalance());
        existing.setInstitution(updated.getInstitution());
        return accountRepository.save(existing);
    }

    public void delete(Long id) {
        Account existing = getOwned(id);
        accountRepository.delete(existing);
    }

    private Account getOwned(Long id) {
        Account account = accountRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Account not found"));
        Long currentUserId = currentUserService.getCurrentUser().getId();
        if (!account.getUser().getId().equals(currentUserId)) {
            throw new IllegalArgumentException("Not authorized to access this account");
        }
        return account;
    }
}

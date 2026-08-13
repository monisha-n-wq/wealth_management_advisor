package com.wealthmanager.service;

import com.wealthmanager.model.Goal;
import com.wealthmanager.model.User;
import com.wealthmanager.repository.GoalRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class GoalService {

    private final GoalRepository goalRepository;
    private final CurrentUserService currentUserService;

    public GoalService(GoalRepository goalRepository, CurrentUserService currentUserService) {
        this.goalRepository = goalRepository;
        this.currentUserService = currentUserService;
    }

    public List<Goal> getAll() {
        return goalRepository.findByUserIdOrderByDeadlineAsc(currentUserService.getCurrentUser().getId());
    }

    public Goal create(Goal goal) {
        goal.setUser(currentUserService.getCurrentUser());
        return goalRepository.save(goal);
    }

    public Goal update(Long id, Goal updated) {
        Goal existing = getOwned(id);
        existing.setName(updated.getName());
        existing.setTargetAmount(updated.getTargetAmount());
        existing.setCurrentAmount(updated.getCurrentAmount());
        existing.setDeadline(updated.getDeadline());
        existing.setNotes(updated.getNotes());
        return goalRepository.save(existing);
    }

    public void delete(Long id) {
        goalRepository.delete(getOwned(id));
    }

    private Goal getOwned(Long id) {
        Goal goal = goalRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Goal not found"));
        Long currentUserId = currentUserService.getCurrentUser().getId();
        if (!goal.getUser().getId().equals(currentUserId)) {
            throw new IllegalArgumentException("Not authorized to access this goal");
        }
        return goal;
    }
}

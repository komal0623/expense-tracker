package com.example.expensetracker;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/expenses")
@CrossOrigin(origins = "*")
public class ExpenseController {

    private final ExpenseRepository repository;

    public ExpenseController(ExpenseRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<Expense> getAll(@RequestParam(required = false) String category) {
        if (category != null && !category.isBlank() && !category.equalsIgnoreCase("ALL")) {
            return repository.findByCategoryIgnoreCase(category.trim());
        }
        return repository.findAll();
    }

    @GetMapping("/summary")
    public Map<String, Object> summary() {
        List<Expense> all = repository.findAll();
        int total = all.stream().mapToInt(e -> e.getAmountInr() == null ? 0 : e.getAmountInr()).sum();
        Map<String, Integer> byCategory = new LinkedHashMap<>();
        for (Expense e : all) {
            byCategory.merge(e.getCategory(), e.getAmountInr() == null ? 0 : e.getAmountInr(), Integer::sum);
        }
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("totalInr", total);
        res.put("count", all.size());
        res.put("byCategory", byCategory);
        return res;
    }

    @PostMapping
    public Expense create(@RequestBody Expense expense) {
        return repository.save(expense);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Expense> update(@PathVariable Long id, @RequestBody Expense updated) {
        return repository.findById(id).map(existing -> {
            existing.setTitle(updated.getTitle());
            existing.setCategory(updated.getCategory());
            existing.setAmountInr(updated.getAmountInr());
            existing.setPaymentMode(updated.getPaymentMode());
            existing.setExpenseDate(updated.getExpenseDate());
            existing.setNotes(updated.getNotes() == null ? "" : updated.getNotes());
            return ResponseEntity.ok(repository.save(existing));
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!repository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        repository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
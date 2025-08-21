import { TransactionService } from '../services/api/transactionService';
import { SavingsGoalService } from '../services/api/savingsGoalService';

test('TransactionService exposes methods', () => {
  expect(typeof TransactionService.getTransactions).toBe('function');
});

test('SavingsGoalService exposes methods', () => {
  expect(typeof SavingsGoalService.getGoals).toBe('function');
});



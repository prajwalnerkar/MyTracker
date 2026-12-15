
import { create } from 'zustand';
import { getAuth } from '@react-native-firebase/auth';
import {
  getDoc,
  setDoc,
  FirebaseFirestoreTypes,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from '@react-native-firebase/firestore';
export type Expense = {
  id: string;
  amount: number;
  category: string;
  description: string;
  date: string;
  createdAt: Date;
};

export type Budget = {
  amount: number;
  updatedAt: Date;
};

type FirestoreExpenseDoc = {
  amount?: number;
  category?: string;
  description?: string;
  date?: string;
  createdAt?: unknown;
};

type ExpenditureStore = {
  expenses: Expense[];
  budget: Budget | null;
  loading: boolean;

  loadExpenses: () => Promise<void>;
  addExpense: (expense: Omit<Expense, 'id' | 'createdAt'>) => Promise<void>;
  updateExpense: (
    id: string,
    expense: Omit<Expense, 'id' | 'createdAt'>,
  ) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;

  loadBudget: () => Promise<void>;
  updateBudget: (amount: number) => Promise<void>;
};

// Get logged-in user's expenses collection
const getUserExpensesCollection = () => {
  const uid = getAuth().currentUser?.uid;

  if (!uid) {
    throw new Error('User is not authenticated.');
  }

  return collection(getFirestore(), 'users', uid, 'expenses');
};

// Get logged-in user's budget document
const getUserBudgetDocument = () => {
  const uid = getAuth().currentUser?.uid;

  if (!uid) {
    throw new Error('User is not authenticated.');
  }

  return doc(getFirestore(), 'users', uid, 'budget', 'current');
};

export const useExpenditureStore = create<ExpenditureStore>(
  (set) => ({
    expenses: [],
    budget: null,
    loading: false,

    // Load all expenses
    loadExpenses: async () => {
      set({ loading: true });

      try {
        const expensesRef = getUserExpensesCollection();

        const expensesQuery = query(
          expensesRef,
          orderBy('createdAt', 'desc'),
        );

        const snapshot = await getDocs(expensesQuery);

const expenses: Expense[] = snapshot.docs.map(
  (docSnap: FirebaseFirestoreTypes.QueryDocumentSnapshot) => {
              const data = docSnap.data() as FirestoreExpenseDoc;

          return {
            id: docSnap.id,
            amount: Number(data.amount ?? 0),
            category: data.category ?? '',
            description: data.description ?? '',
            date: data.date ?? '',
            createdAt: new Date(),
          };
        });

        set({ expenses });
      } catch (error) {
        console.error('Expense loading failed:', error);
        throw error;
      } finally {
        set({ loading: false });
      }
    },

    // Add a new expense
    addExpense: async expense => {
      const expensesRef = getUserExpensesCollection();

      const docRef = await addDoc(expensesRef, {
        amount: expense.amount,
        category: expense.category,
        description: expense.description,
        date: expense.date,
        createdAt: serverTimestamp(),
      });

      const newExpense: Expense = {
        ...expense,
        id: docRef.id,
        createdAt: new Date(),
      };

      set(state => ({
        expenses: [newExpense, ...state.expenses],
      }));
    },

    // Update an existing expense
    updateExpense: async (id, expense) => {
      const expenseRef = doc(
        getUserExpensesCollection(),
        id,
      );

      await updateDoc(expenseRef, {
        amount: expense.amount,
        category: expense.category,
        description: expense.description,
        date: expense.date,
        updatedAt: serverTimestamp(),
      });

      set(state => ({
        expenses: state.expenses.map(item =>
          item.id === id
            ? { ...item, ...expense }
            : item,
        ),
      }));
    },

    // Delete an expense
    deleteExpense: async id => {
      const expenseRef = doc(
        getUserExpensesCollection(),
        id,
      );

      await deleteDoc(expenseRef);

      set(state => ({
        expenses: state.expenses.filter(
          item => item.id !== id,
        ),
      }));
    },

    // Load saved budget
    loadBudget: async () => {
      set({ loading: true });

      try {
        const budgetRef = getUserBudgetDocument();

        const snapshot = await getDoc(budgetRef);

        if (snapshot.exists()) {
          const data = snapshot.data() ?? {};

          set({
            budget: {
              amount: Number(data.amount ?? 0),
              updatedAt: new Date(),
            },
          });
        } else {
          set({ budget: null });
        }
      } catch (error) {
        console.error('Budget loading failed:', error);
        throw error;
      } finally {
        set({ loading: false });
      }
    },

    // Add or update budget
    updateBudget: async amount => {
      const budgetRef = getUserBudgetDocument();

      await setDoc(budgetRef, {
        amount: amount,
        updatedAt: serverTimestamp(),
      });

      set({
        budget: {
          amount: amount,
          updatedAt: new Date(),
        },
      });
    },
  }),
);

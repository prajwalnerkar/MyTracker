import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import FontAwesome from 'react-native-vector-icons/FontAwesome';

import { useExpenditureStore, type Expense } from '../store/expenditureStore';

import GlobalHeader from '../components/GlobalHeader';
import { RootStackParamList } from '../../App';

export default function ExpenditureScreen() {
  const {
    expenses,
    budget,
    loadExpenses,
    addExpense,
    deleteExpense,
    updateExpense,
    loadBudget,
    updateBudget,
  } = useExpenditureStore();

  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  useEffect(() => {
    loadExpenses();
    loadBudget();
  }, [loadExpenses, loadBudget]);

  // Budget states
  const [budgetInput, setBudgetInput] = useState('20000');
  const [isEditing, setIsEditing] = useState(false);

  // Expense states
  const [isExpenseModalVisible, setIsExpenseModalVisible] = useState(false);
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseDescription, setExpenseDescription] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('');
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);

  const categories = [
    { name: 'Food', icon: 'cutlery' },
    { name: 'Transport', icon: 'bus' },
    { name: 'Bills', icon: 'lightbulb-o' },
    { name: 'Shopping', icon: 'shopping-bag' },
    { name: 'Health', icon: 'heart' },
    { name: 'Fun', icon: 'film' },
    { name: 'Other', icon: 'ellipsis-h' },
  ];

  const safeExpenses = expenses ?? [];

  // Budget calculations
  const spentAmount = safeExpenses.reduce(
    (total, expense) => total + expense.amount,
    0,
  );

  const savedBudget = budget?.amount ?? 0;
  const remainingAmount = Math.max(0, savedBudget - spentAmount);

  const remainingPercentage =
    savedBudget > 0 ? Math.min(100, (remainingAmount / savedBudget) * 100) : 0;

  // Save budget
  const handleSaveBudget = async () => {
    if (
      budgetInput.trim() === '' ||
      !Number.isFinite(Number(budgetInput)) ||
      Number(budgetInput) <= 0
    ) {
      return;
    }

    try {
      await updateBudget(Number(budgetInput));
      setIsEditing(false);
    } catch {
      Alert.alert('Error', 'Something went wrong.');
    }
  };

  // Cancel budget editing
  const handleCancel = () => {
    setBudgetInput(savedBudget.toString());
    setIsEditing(false);
  };

  // Open expense for editing
  const handleEditExpense = (expense: Expense) => {
    setEditingExpenseId(expense.id);
    setExpenseAmount(expense.amount.toString());
    setExpenseCategory(expense.category);
    setExpenseDescription(expense.description);
    setIsExpenseModalVisible(true);
  };

  // Save expense
  const handleSaveExpense = async () => {
    const parsedAmount = Number(expenseAmount);
    if (
      !expenseAmount.trim() ||
      !Number.isFinite(parsedAmount) ||
      parsedAmount <= 0
    ) {
      return;
    }

    if (!expenseCategory) {
      return;
    }

    try {
      const expenseData = {
        amount: parsedAmount,
        category: expenseCategory,
        description: expenseDescription,
        date: new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        }),
      };

      if (editingExpenseId) {
        await updateExpense(editingExpenseId, expenseData);
      } else {
        await addExpense(expenseData);
      }

      setExpenseAmount('');
      setExpenseCategory('');
      setExpenseDescription('');
      setEditingExpenseId(null);
      setIsExpenseModalVisible(false);
    } catch {
      Alert.alert('Error', 'Failed to save expense.');
    }
  };

  // Delete expense confirmation
  const handleDeleteExpense = (expenseId: string) => {
    Alert.alert(
      'Delete Expense',
      'Are you sure you want to delete this expense?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteExpense(expenseId);
            } catch {
              Alert.alert('Error', 'Failed to delete expense.');
            }
          },
        },
      ],
    );
  };

  // Reset expense form
  const handleCloseExpenseModal = () => {
    setExpenseAmount('');
    setExpenseCategory('');
    setExpenseDescription('');
    setEditingExpenseId(null);
    setIsExpenseModalVisible(false);
  };

  return (
    <View style={styles.container}>
      <GlobalHeader
        screenTitle="Expenditure"
        onProfilePress={() => navigation.navigate('Profile')}
      />

      {/* Budget Card */}
      <View style={styles.card}>
        <View style={styles.bar}>
          <View style={[styles.fill, { height: `${remainingPercentage}%` }]} />
        </View>

        <View style={styles.budgetInfo}>
          <Text style={styles.monthText}>Left this month</Text>

          <Text style={styles.amountText}>
            ₹{remainingAmount.toLocaleString('en-IN')}
          </Text>

          <Text style={styles.monthText}>
            ₹{spentAmount.toLocaleString('en-IN')} spent of ₹
            {savedBudget.toLocaleString('en-IN')}
          </Text>

          {!isEditing && (
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => {
                setBudgetInput(savedBudget.toString());
                setIsEditing(true);
              }}
            >
              <Text style={styles.editText}>Edit budget</Text>
            </TouchableOpacity>
          )}

          {isEditing && (
            <View style={styles.editContainer}>
              <TextInput
                style={styles.budgetInput}
                value={budgetInput}
                onChangeText={setBudgetInput}
                keyboardType="numeric"
                returnKeyType="done"
                placeholder="Enter budget"
                placeholderTextColor="#777777"
              />

              <View style={styles.buttonRow}>
                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={handleSaveBudget}
                >
                  <Text style={styles.saveButtonText}>Save</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={handleCancel}
                >
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </View>

      {/* Recent Expenses */}
      <View style={styles.expenseListContainer}>
        <View style={styles.expenseHeader}>
          <Text style={styles.expenseHeading}>Recent Expenses</Text>
          <Text style={styles.expenseCount}>{safeExpenses.length} entries</Text>
        </View>

        <FlatList
          data={safeExpenses}
          keyExtractor={item => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.expenseListContent}
          // eslint-disable-next-line react/no-unstable-nested-components
          ItemSeparatorComponent={() => <View style={styles.expenseDivider} />}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No expenses added yet.</Text>
          }
          renderItem={({ item: expense }) => {
            const categoryInfo = categories.find(
              item => item.name === expense.category,
            );

            return (
              <View style={styles.expenseCard}>
                <View style={styles.expenseIcon}>
                  <FontAwesome
                    name={categoryInfo?.icon || 'ellipsis-h'}
                    size={18}
                    color="#03791C"
                  />
                </View>

                <View style={styles.expenseDetails}>
                  <Text style={styles.expenseCategory}>{expense.category}</Text>

                  <Text style={styles.expenseDescription}>
                    {expense.description || expense.date}
                  </Text>

                  {expense.description ? (
                    <Text style={styles.expenseDate}>{expense.date}</Text>
                  ) : null}
                </View>

                <Text style={styles.expenseAmount}>
                  - ₹{expense.amount.toLocaleString('en-IN')}
                </Text>

                <TouchableOpacity
                  style={styles.expenseAction}
                  onPress={() => handleEditExpense(expense)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <FontAwesome name="pencil" size={17} color="#2563EB" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.expenseAction}
                  onPress={() => handleDeleteExpense(expense.id)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <FontAwesome name="trash" size={17} color="#DC2626" />
                </TouchableOpacity>
              </View>
            );
          }}
        />
      </View>

      {/* Fixed Add Expense Button */}
      <TouchableOpacity
        style={styles.addButton}
        activeOpacity={0.8}
        onPress={() => setIsExpenseModalVisible(true)}
      >
        <FontAwesome name="plus" size={15} color="#FFFFFF" />
        <Text style={styles.addButtonText}>Add Expense</Text>
      </TouchableOpacity>

      {/* Add/Edit Expense Modal */}
      <Modal
        visible={isExpenseModalVisible}
        transparent
        animationType="slide"
        onRequestClose={handleCloseExpenseModal}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalContainer}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.modalTitle}>
                {editingExpenseId ? 'Edit Expense' : 'Add Expense'}
              </Text>

              <Text style={styles.inputLabel}>Amount</Text>

              <TextInput
                style={styles.input}
                placeholder="Enter amount"
                placeholderTextColor="#888"
                keyboardType="numeric"
                returnKeyType="done"
                value={expenseAmount}
                onChangeText={setExpenseAmount}
              />

              <Text style={styles.inputLabel}>Category</Text>

              <View style={styles.categoryContainer}>
                {categories.map(category => (
                  <TouchableOpacity
                    key={category.name}
                    style={[
                      styles.categoryButton,
                      expenseCategory === category.name &&
                        styles.selectedCategory,
                    ]}
                    onPress={() => setExpenseCategory(category.name)}
                  >
                    <FontAwesome
                      name={category.icon}
                      size={14}
                      color={
                        expenseCategory === category.name
                          ? '#03791C'
                          : '#555555'
                      }
                    />

                    <Text
                      style={[
                        styles.categoryText,
                        expenseCategory === category.name &&
                          styles.selectedCategoryText,
                      ]}
                    >
                      {category.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>Description</Text>

              <TextInput
                style={[styles.input, styles.descriptionInput]}
                placeholder="Enter description"
                placeholderTextColor="#888"
                multiline
                value={expenseDescription}
                onChangeText={setExpenseDescription}
              />

              <View style={styles.modalButtonRow}>
                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={handleSaveExpense}
                >
                  <Text style={styles.saveButtonText}>Save</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={handleCloseExpenseModal}
                >
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F8FF',
  },

  // Budget Card
  card: {
    backgroundColor: '#DCFCE7',
    borderRadius: 25,
    padding: 15,
    minHeight: 180,
    flexDirection: 'row',
    alignItems: 'center',
  },

  // Progress Bar
  bar: {
    width: 40,
    height: 150,
    backgroundColor: '#E5E7EB',
    borderRadius: 25,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    marginHorizontal: 5,
  },

  fill: {
    width: '100%',
    backgroundColor: '#03791C',
    borderRadius: 25,
  },

  // Budget Information
  budgetInfo: {
    flex: 1,
    minWidth: 0,
    marginLeft: 15,
    justifyContent: 'center',
  },

  monthText: {
    fontSize: 14,
    color: '#555555',
  },

  amountText: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#222222',
    marginVertical: 8,
  },

  // Edit Budget
  editButton: {
    alignSelf: 'flex-start',
    marginTop: 8,
  },

  editText: {
    fontSize: 15,
    color: '#2563EB',
    textDecorationLine: 'underline',
  },

  editContainer: {
    width: '100%',
    marginTop: 8,
  },

  budgetInput: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#2563EB',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 9,
    color: '#000000',
  },

  // Save and Cancel
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },

  saveButton: {
    flex: 1,
    backgroundColor: '#03791C',
    padding: 10,
    borderRadius: 10,
    alignItems: 'center',
  },

  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },

  cancelButton: {
    flex: 1,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#555555',
    alignItems: 'center',
  },

  cancelText: {
    color: '#555555',
    fontSize: 15,
    fontWeight: 'bold',
  },

  // Add Expense Button
  addButton: {
    position: 'absolute',
    bottom: 22,
    left: 20,
    zIndex: 10,
    elevation: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#03791C',
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 10,
    gap: 9,
  },

  addButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },

  // Expense List
  expenseListContainer: {
    flex: 1,
    minHeight: 0,
  },

  expenseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 10,
  },

  expenseHeading: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#222222',
  },

  expenseCount: {
    fontSize: 12,
    color: '#777777',
  },

  expenseListContent: {
    paddingBottom: 90,
  },

  emptyText: {
    textAlign: 'center',
    color: '#777777',
    marginTop: 30,
  },

  expenseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
  },

  expenseIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#DCFCE7',
    justifyContent: 'center',
    alignItems: 'center',
  },

  expenseDetails: {
    flex: 1,
    marginLeft: 12,
  },

  expenseCategory: {
    fontSize: 14,
    fontWeight: '600',
    color: '#222222',
  },

  expenseDescription: {
    fontSize: 12,
    color: '#666666',
    marginTop: 3,
  },

  expenseDate: {
    fontSize: 11,
    color: '#999999',
    marginTop: 2,
  },

  expenseAmount: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#DC2626',
  },

  expenseDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 20,
  },

  expenseAction: {
    marginLeft: 12,
    padding: 4,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  modalContainer: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
  },

  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#222222',
    marginBottom: 20,
  },

  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 7,
  },

  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    color: '#000000',
    marginBottom: 15,
  },

  descriptionInput: {
    height: 80,
    textAlignVertical: 'top',
  },

  modalButtonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 5,
  },

  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 15,
  },

  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },

  selectedCategory: {
    backgroundColor: '#DCFCE7',
    borderColor: '#03791C',
  },

  categoryText: {
    fontSize: 12,
    color: '#555555',
  },

  selectedCategoryText: {
    color: '#03791C',
    fontWeight: 'bold',
  },
});

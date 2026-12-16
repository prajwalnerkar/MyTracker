import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  FlatList,
  Alert,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
} from 'react-native';

import Slider from '@react-native-community/slider';
import DateTimePicker, {
  DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import FontAwesome from 'react-native-vector-icons/FontAwesome';

import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import GlobalHeader from '../components/GlobalHeader';
import { RootStackParamList } from '../../App';
import { useTaskStore } from '../store/taskStore';
import type { Task, Priority } from '../store/taskStore';

type DueDateShortcut = 'Today' | 'Tomorrow' | 'This Week' | 'Custom';
type FilterType = 'All' | 'Active' | 'Done';

const TaskScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const tasks = useTaskStore(state => state.tasks);
  const loadTasks = useTaskStore(state => state.loadTasks);
  const addTask = useTaskStore(state => state.addTask);
  const updateTask = useTaskStore(state => state.updateTask);
  const deleteTask = useTaskStore(state => state.deleteTask);
  const toggleCompleted = useTaskStore(state => state.toggleCompleted);

  // Local UI states
  const [modalVisible, setModalVisible] = useState(false);
  const [detailsVisible, setDetailsVisible] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);

  const [taskTitle, setTaskTitle] = useState('');
  const [priority, setPriority] = useState<Priority | null>(null);
  const [dueDate, setDueDate] = useState<Date | null>(null);
  const [dueDateOption, setDueDateOption] = useState<DueDateShortcut | null>(
    null,
  );

  const [hasProgress, setHasProgress] = useState(false);
  const [progress, setProgress] = useState(0);

  const [activeFilter, setActiveFilter] = useState<FilterType>('All');

  useEffect(() => {
    loadTasks().catch(error => {
      console.error('Task loading failed:', error);
      Alert.alert('Error', 'Unable to load tasks.');
    });
  }, [loadTasks]);

  const selectedTask = tasks.find(task => task.id === selectedTaskId);

  const filteredTasks = tasks.filter(task => {
    if (activeFilter === 'Active') return !task.completed;
    if (activeFilter === 'Done') return task.completed;
    return true;
  });

  const getProgressColor = (value: number) => {
    if (value === 0) return '#9CA3AF';
    if (value < 50) return '#DC2626';
    if (value < 100) return '#D97706';
    return '#16A34A';
  };

  const getPriorityColor = (value: Priority) => {
    switch (value) {
      case 'Low':
        return '#16A34A';
      case 'Medium':
        return '#D97706';
      case 'High':
        return '#DC2626';
    }
  };

  const formatDate = (date: Date) =>
    date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

  const getStartOfToday = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
  };

  const getShortcutDate = (option: 'Today' | 'Tomorrow' | 'This Week') => {
    const date = getStartOfToday();

    if (option === 'Tomorrow') {
      date.setDate(date.getDate() + 1);
    }

    if (option === 'This Week') {
      date.setDate(date.getDate() + ((7 - date.getDay()) % 7));
    }

    return date;
  };

  const selectDueDate = (option: 'Today' | 'Tomorrow' | 'This Week') => {
    setDueDate(getShortcutDate(option));
    setDueDateOption(option);
    setShowDatePicker(false);
  };

  const handleDateChange = (
    event: DateTimePickerEvent,
    selectedDate?: Date,
  ) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
      if (event.type === 'set' && selectedDate) {
        const normalizedDate = new Date(selectedDate);
        normalizedDate.setHours(0, 0, 0, 0);
        setDueDate(normalizedDate);
        setDueDateOption('Custom');
      }
      return;
    }

    // iOS: keep picker open until user taps Done or picks a date
    if (selectedDate) {
      const normalizedDate = new Date(selectedDate);
      normalizedDate.setHours(0, 0, 0, 0);
      setDueDate(normalizedDate);
      setDueDateOption('Custom');
    }
  };

  const resetForm = () => {
    setTaskTitle('');
    setPriority(null);
    setDueDate(null);
    setDueDateOption(null);
    setHasProgress(false);
    setProgress(0);
    setEditingTaskId(null);
    setShowDatePicker(false);
  };

  const openAddTask = () => {
    resetForm();
    setDetailsVisible(false);
    setModalVisible(true);
  };

  const handleSaveTask = async () => {
    if (saving) return;

    if (!taskTitle.trim()) {
      Alert.alert('Required', 'Please enter a task description.');
      return;
    }

    const taskData = {
      title: taskTitle.trim(),
      priority,
      dueDate,
      progress: hasProgress ? progress : 0,
      hasProgress,
      completed: hasProgress ? progress >= 100 : false,
    };

    try {
      setSaving(true);

      if (editingTaskId !== null) {
        const existingTask = tasks.find(task => task.id === editingTaskId);

        await updateTask(editingTaskId, {
          ...taskData,
          completed: hasProgress
            ? progress >= 100
            : existingTask?.completed ?? false,
        });

        Alert.alert('Success', 'Task updated successfully.');
      } else {
        await addTask(taskData);
        Alert.alert('Success', 'Task added successfully.');
      }

      resetForm();
      setModalVisible(false);
    } catch (error) {
      console.error('Task save failed:', error);
      Alert.alert('Error', 'Unable to save task.');
    } finally {
      setSaving(false);
    }
  };

  const handleEditTask = (task: Task) => {
    setEditingTaskId(task.id);
    setTaskTitle(task.title);
    setPriority(task.priority);
    setDueDate(task.dueDate);
    setHasProgress(task.hasProgress);
    setProgress(task.progress);
    setDueDateOption(task.dueDate ? 'Custom' : null);

    setDetailsVisible(false);
    setModalVisible(true);
  };

  const handleDeleteTask = (id: string) => {
    Alert.alert('Delete Task', 'Are you sure you want to delete this task?', [
      {
        text: 'Cancel',
        style: 'cancel',
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteTask(id);
            setSelectedTaskId(null);
            setDetailsVisible(false);
          } catch (error) {
            console.error('Task deletion failed:', error);
            Alert.alert('Error', 'Unable to delete task.');
          }
        },
      },
    ]);
  };

  const renderFilters = () => {
    const filters: FilterType[] = ['All', 'Active', 'Done'];

    const counts = {
      All: tasks.length,
      Active: tasks.filter(task => !task.completed).length,
      Done: tasks.filter(task => task.completed).length,
    };

    return (
      <View style={styles.filterContainer}>
        {filters.map(item => (
          <TouchableOpacity
            key={item}
            style={[
              styles.filterButton,
              activeFilter === item && styles.activeFilterButton,
            ]}
            onPress={() => setActiveFilter(item)}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.filterText,
                activeFilter === item && styles.activeFilterText,
              ]}
            >
              {item} ({counts[item]})
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderTask = ({ item }: { item: Task }) => {
    const color = getProgressColor(item.progress);

    return (
      <TouchableOpacity
        style={styles.taskCard}
        activeOpacity={0.8}
        onPress={() => {
          setSelectedTaskId(item.id);
          setProgress(item.progress);
          setHasProgress(item.hasProgress);
          setDetailsVisible(true);
        }}
      >
        <View style={styles.taskTopRow}>
          <TouchableOpacity
            style={[
              styles.checkbox,
              item.completed && styles.completedCheckbox,
            ]}
            onPress={() => {
              toggleCompleted(item.id).catch(error => {
                console.error('Completion update failed:', error);
                Alert.alert('Error', 'Unable to update task.');
              });
            }}
          >
            {item.completed && <Text style={styles.checkmark}>✓</Text>}
          </TouchableOpacity>

          <View style={styles.taskMainContent}>
            <Text
              style={[
                styles.taskTitle,
                item.completed && styles.completedTaskTitle,
              ]}
            >
              {item.title}
            </Text>

            <View style={styles.taskDetails}>
              {item.dueDate && (
                <Text style={styles.dueDateText}>
                  Due: {formatDate(item.dueDate)}
                </Text>
              )}

              {item.priority && (
                <Text
                  style={[
                    styles.taskPriorityText,
                    { color: getPriorityColor(item.priority) },
                  ]}
                >
                  {item.priority}
                </Text>
              )}
            </View>
          </View>

          <View
            style={[styles.percentageBadge, { backgroundColor: color + '20' }]}
          >
            <Text style={[styles.percentageText, { color }]}>
              {Math.round(item.progress)}%
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <GlobalHeader
        screenTitle="Tasks"
        onProfilePress={() => navigation.navigate('Profile')}
      />

      <FlatList
        data={filteredTasks}
        keyExtractor={item => item.id}
        renderItem={renderTask}
        ListHeaderComponent={renderFilters}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              {activeFilter === 'Done'
                ? 'No completed tasks yet.'
                : activeFilter === 'Active'
                ? 'No active tasks.'
                : 'No tasks added yet.'}
            </Text>

            <Text style={styles.emptySubText}>
              Tap the button below to create your first task.
            </Text>
          </View>
        }
      />

      <TouchableOpacity
        style={styles.addButton}
        onPress={openAddTask}
        activeOpacity={0.8}
      >
        <FontAwesome name="plus" size={15} color="#FFFFFF" />
        <Text style={styles.addButtonText}>New Task</Text>
      </TouchableOpacity>

      {/* TASK DETAILS MODAL */}
      <Modal
        visible={detailsVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setDetailsVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.detailsContainer}>
            <View style={styles.detailsHeader}>
              <Text style={styles.modalTitle}>Task Details</Text>

              <TouchableOpacity onPress={() => setDetailsVisible(false)}>
                <FontAwesome name="times" size={22} color="#555555" />
              </TouchableOpacity>
            </View>

            {selectedTask && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={styles.createdDate}>
                  Created: {formatDate(selectedTask.createdAt)}
                </Text>

                {selectedTask.dueDate && (
                  <Text style={styles.detailText}>
                    Due Date: {formatDate(selectedTask.dueDate)}
                  </Text>
                )}

                {selectedTask.priority && (
                  <Text
                    style={[
                      styles.detailText,
                      { color: getPriorityColor(selectedTask.priority) },
                    ]}
                  >
                    Priority: {selectedTask.priority}
                  </Text>
                )}

                <View style={styles.detailStatus}>
                  <Text style={styles.detailLabel}>Status</Text>
                  <Text style={styles.detailText}>
                    {selectedTask.completed ? 'Completed' : 'Active'}
                  </Text>
                </View>

                <View style={styles.detailProgress}>
                  <View style={styles.progressHeader}>
                    <Text style={styles.detailLabel}>Progress</Text>
                    <Text
                      style={[
                        styles.progressValue,
                        { color: getProgressColor(selectedTask.progress) },
                      ]}
                    >
                      {Math.round(selectedTask.progress)}%
                    </Text>
                  </View>

                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${Math.min(
                            100,
                            Math.max(0, selectedTask.progress),
                          )}%`,
                          backgroundColor: getProgressColor(
                            selectedTask.progress,
                          ),
                        },
                      ]}
                    />
                  </View>
                </View>

                <View style={styles.detailActions}>
                  <TouchableOpacity
                    style={styles.editIconButton}
                    onPress={() => handleEditTask(selectedTask)}
                  >
                    <FontAwesome name="pencil" size={16} color="#FFFFFF" />
                    <Text style={styles.actionButtonText}>Edit Task</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.deleteIconButton}
                    onPress={() => handleDeleteTask(selectedTask.id)}
                  >
                    <FontAwesome name="trash-o" size={16} color="#FFFFFF" />
                    <Text style={styles.actionButtonText}>Delete Task</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* ADD / EDIT TASK MODAL */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => {
          setModalVisible(false);
          resetForm();
        }}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalContainer}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.modalTitle}>
                {editingTaskId !== null ? 'Edit Task' : 'Create New Task'}
              </Text>

              <Text style={styles.sectionTitle}>Task Description</Text>

              <TextInput
                style={styles.taskInput}
                placeholder="Enter your task..."
                placeholderTextColor="#999999"
                multiline
                value={taskTitle}
                onChangeText={setTaskTitle}
                textAlignVertical="top"
              />

              {/* Priority */}
              <Text style={styles.sectionTitle}>Priority (Optional)</Text>

              <View style={styles.optionRow}>
                {(['Low', 'Medium', 'High'] as Priority[]).map(item => (
                  <TouchableOpacity
                    key={item}
                    style={[
                      styles.optionButton,
                      priority === item && {
                        backgroundColor: getPriorityColor(item),
                        borderColor: getPriorityColor(item),
                      },
                    ]}
                    onPress={() =>
                      setPriority(previous => (previous === item ? null : item))
                    }
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        priority === item && styles.selectedOptionText,
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Due Date */}
              <Text style={styles.sectionTitle}>Due Date (Optional)</Text>

              <View style={styles.dateOptions}>
                {(['Today', 'Tomorrow', 'This Week'] as const).map(item => (
                  <TouchableOpacity
                    key={item}
                    style={[
                      styles.dateButton,
                      dueDateOption === item && styles.selectedDateButton,
                    ]}
                    onPress={() => selectDueDate(item)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.dateButtonText,
                        dueDateOption === item && styles.selectedDateButtonText,
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                ))}

                <TouchableOpacity
                  style={[
                    styles.dateButton,
                    dueDateOption === 'Custom' && styles.selectedDateButton,
                  ]}
                  onPress={() => {
                    if (!dueDate) {
                      setDueDate(getStartOfToday());
                    }
                    setShowDatePicker(prev => !prev);
                  }}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.dateButtonText,
                      dueDateOption === 'Custom' &&
                        styles.selectedDateButtonText,
                    ]}
                  >
                    {dueDateOption === 'Custom' && dueDate
                      ? formatDate(dueDate)
                      : 'Pick a Date'}
                  </Text>
                </TouchableOpacity>
              </View>

              {dueDate && (
                <TouchableOpacity
                  style={styles.clearDateButton}
                  onPress={() => {
                    setDueDate(null);
                    setDueDateOption(null);
                    setShowDatePicker(false);
                  }}
                >
                  <Text style={styles.clearDateText}>Clear due date</Text>
                </TouchableOpacity>
              )}

              {showDatePicker && (
                <View style={styles.datePickerWrapper}>
                  <DateTimePicker
                    value={dueDate || getStartOfToday()}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    minimumDate={getStartOfToday()}
                    onChange={handleDateChange}
                  />
                  {Platform.OS === 'ios' && (
                    <TouchableOpacity
                      style={styles.doneDateButton}
                      onPress={() => {
                        if (!dueDate) {
                          setDueDate(getStartOfToday());
                        }
                        setDueDateOption('Custom');
                        setShowDatePicker(false);
                      }}
                    >
                      <Text style={styles.doneDateText}>Done</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}

              {/* Progress toggle */}
              <TouchableOpacity
                style={styles.progressToggle}
                onPress={() => {
                  if (hasProgress) {
                    setProgress(0);
                  }
                  setHasProgress(previous => !previous);
                }}
              >
                <View
                  style={[
                    styles.checkbox,
                    hasProgress && styles.checkedCheckbox,
                  ]}
                >
                  {hasProgress && <Text style={styles.checkmark}>✓</Text>}
                </View>

                <Text style={styles.progressToggleText}>
                  Track task progress
                </Text>
              </TouchableOpacity>

              {hasProgress && (
                <View style={styles.modalProgressContainer}>
                  <View style={styles.progressHeader}>
                    <Text style={styles.detailLabel}>Initial Progress</Text>
                    <Text
                      style={[
                        styles.progressValue,
                        { color: getProgressColor(progress) },
                      ]}
                    >
                      {Math.round(progress)}%
                    </Text>
                  </View>

                  <Slider
                    minimumValue={0}
                    maximumValue={100}
                    step={1}
                    value={progress}
                    minimumTrackTintColor={getProgressColor(progress)}
                    maximumTrackTintColor="#D1D5DB"
                    thumbTintColor={getProgressColor(progress)}
                    onValueChange={setProgress}
                  />
                </View>
              )}

              {/* Cancel and Save */}
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => {
                    setModalVisible(false);
                    resetForm();
                  }}
                  activeOpacity={0.8}
                  disabled={saving}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.saveButton, saving && styles.savingSaveButton]}
                  onPress={handleSaveTask}
                  activeOpacity={0.8}
                  disabled={saving}
                >
                  <Text style={styles.saveButtonText}>
                    {saving
                      ? 'Saving...'
                      : editingTaskId !== null
                      ? 'Save Changes'
                      : 'Add Task'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

export default TaskScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F8FF',
  },

  listContent: {
    padding: 16,
    paddingBottom: 100,
    flexGrow: 1,
  },

  filterContainer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 5,
    marginBottom: 16,
  },

  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 17,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDDDDD',
  },

  activeFilterButton: {
    backgroundColor: '#03791C',
    borderColor: '#03791C',
  },

  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#555555',
  },

  activeFilterText: {
    color: '#FFFFFF',
  },

  emptyContainer: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 35,
  },

  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
  },

  emptySubText: {
    fontSize: 14,
    color: '#777777',
    marginTop: 8,
    textAlign: 'center',
  },

  taskCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
  },

  taskTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  taskMainContent: {
    flex: 1,
  },

  taskTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#222222',
  },

  completedTaskTitle: {
    color: '#888888',
    textDecorationLine: 'line-through',
  },

  createdDate: {
    fontSize: 12,
    color: '#999999',
    marginTop: 6,
  },

  taskDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    marginTop: 7,
  },

  dueDateText: {
    fontSize: 13,
    color: '#666666',
  },

  taskPriorityText: {
    fontSize: 13,
    fontWeight: '600',
  },

  checkbox: {
    width: 25,
    height: 25,
    borderWidth: 1.5,
    borderColor: '#D1DADD',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },

  completedCheckbox: {
    backgroundColor: '#16A34A',
    borderColor: '#16A34A',
  },

  checkedCheckbox: {
    backgroundColor: '#03791C',
    borderColor: '#03791C',
  },

  checkmark: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },

  percentageBadge: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
  },

  percentageText: {
    fontSize: 13,
    fontWeight: 'bold',
  },

  addButton: {
    position: 'absolute',
    bottom: 22,
    left: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#03791C',
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 10,
    elevation: 5,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    gap: 9,
  },

  addButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 18,
  },

  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    maxHeight: '90%',
  },

  detailsContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    maxHeight: '85%',
  },

  detailsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },

  modalTitle: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#222222',
    marginBottom: 20,
  },

  detailText: {
    fontSize: 14,
    color: '#555555',
    marginTop: 12,
  },

  detailStatus: {
    marginTop: 20,
    padding: 14,
    backgroundColor: '#F5F7F9',
    borderRadius: 10,
  },

  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#555555',
  },

  detailProgress: {
    marginTop: 22,
  },

  progressTrack: {
    height: 9,
    backgroundColor: '#E5E7EB',
    borderRadius: 10,
    marginTop: 12,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    borderRadius: 10,
  },

  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  progressValue: {
    fontSize: 14,
    fontWeight: 'bold',
  },

  detailActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
    marginTop: 28,
    marginBottom: 12,
  },

  editIconButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    paddingHorizontal: 15,
    borderRadius: 8,
    backgroundColor: '#2563EB',
  },

  deleteIconButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    paddingHorizontal: 15,
    borderRadius: 8,
    backgroundColor: '#D9534F',
  },

  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },

  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 9,
    marginTop: 12,
  },

  taskInput: {
    minHeight: 85,
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: '#222222',
  },

  optionRow: {
    flexDirection: 'row',
    gap: 10,
  },

  optionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
  },

  optionText: {
    color: '#555555',
    fontSize: 13,
    fontWeight: '600',
  },

  selectedOptionText: {
    color: '#FFFFFF',
  },

  dateOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 17,
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
  },

  selectedDateButton: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },

  dateButtonText: {
    fontSize: 13,
    color: '#555555',
    fontWeight: '600',
  },

  selectedDateButtonText: {
    color: '#FFFFFF',
  },

  clearDateButton: {
    alignSelf: 'flex-start',
    marginTop: 10,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#FEE2E2',
  },

  clearDateText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '600',
  },

  datePickerWrapper: {
    marginTop: 10,
    alignItems: 'center',
  },

  doneDateButton: {
    alignSelf: 'flex-end',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: '#2563EB',
    marginTop: 6,
  },

  doneDateText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },

  progressToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    gap: 10,
  },

  progressToggleText: {
    fontSize: 14,
    color: '#333333',
  },

  modalProgressContainer: {
    marginTop: 14,
  },

  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 24,
    marginBottom: 5,
  },

  cancelButton: {
    backgroundColor: '#E5E7EB',
    paddingVertical: 12,
    paddingHorizontal: 17,
    borderRadius: 8,
  },

  cancelButtonText: {
    color: '#333333',
    fontWeight: '600',
    fontSize: 14,
  },

  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#03791C',
    paddingVertical: 12,
    paddingHorizontal: 17,
    borderRadius: 8,
  },

  savingSaveButton: {
    opacity: 0.6,
  },

  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
});

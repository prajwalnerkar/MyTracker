import { create } from 'zustand';
import { getAuth } from '@react-native-firebase/auth';
import {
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

export type Priority = 'Low' | 'Medium' | 'High';

export type Task = {
  id: string;
  title: string;
  priority: Priority | null;
  dueDate: Date | null;
  createdAt: Date;
  completedAt: Date | null;
  progress: number;
  hasProgress: boolean;
  completed: boolean;
};

type TaskInput = {
  title: string;
  priority: Priority | null;
  dueDate: Date | null;
  progress: number;
  hasProgress: boolean;
  completed: boolean;
};

type FirestoreTaskDoc = {
  title?: string;
  priority?: Priority | null;
  dueDate?: string | null;
  createdAt?: unknown;
  completedAt?: string | null;
  progress?: number;
  hasProgress?: boolean;
  completed?: boolean;
};

type TaskStore = {
  tasks: Task[];
  loading: boolean;
  loadTasks: () => Promise<void>;
  addTask: (task: TaskInput) => Promise<void>;
  updateTask: (id: string, task: TaskInput) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  toggleCompleted: (id: string) => Promise<void>;
  updateProgress: (id: string, progress: number) => Promise<void>;
};

const toDateOrNull = (value: unknown): Date | null => {
  if (!value) return null;
  if (
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate();
  }
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const getUserTasksCollection = () => {
  const uid = getAuth().currentUser?.uid;
  if (!uid) {
    throw new Error('User is not authenticated.');
  }
  return collection(getFirestore(), 'users', uid, 'tasks');
};

const mapDocToTask = (
  docSnap: FirebaseFirestoreTypes.QueryDocumentSnapshot,
): Task => {
  const data = docSnap.data() as FirestoreTaskDoc;
  return {
    id: docSnap.id,
    title: data.title ?? '',
    priority: data.priority ?? null,
    dueDate: toDateOrNull(data.dueDate),
    createdAt: toDateOrNull(data.createdAt) ?? new Date(),
    completedAt: toDateOrNull(data.completedAt),
    progress: Number(data.progress ?? 0),
    hasProgress: Boolean(data.hasProgress),
    completed: Boolean(data.completed),
  };
};

export const useTaskStore = create<TaskStore>((set, get) => ({
  tasks: [],
  loading: false,

  // Load tasks
  loadTasks: async () => {
    set({ loading: true });

    try {
      const tasksRef = getUserTasksCollection();
      const q = query(tasksRef, orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);

      const tasks: Task[] = snapshot.docs.map(mapDocToTask);
      set({ tasks });
    } catch (error) {
      console.error('Failed to load tasks:', error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  // Add task
  addTask: async task => {
    try {
      const tasksRef = getUserTasksCollection();
      const now = new Date();
      const completedAtIso = task.completed ? now.toISOString() : null;

      const docRef = await addDoc(tasksRef, {
        title: task.title,
        priority: task.priority,
        dueDate: task.dueDate ? task.dueDate.toISOString() : null,
        createdAt: serverTimestamp(),
        completedAt: completedAtIso,
        progress: task.progress,
        hasProgress: task.hasProgress,
        completed: task.completed,
        updatedAt: serverTimestamp(),
      });

      const newTask: Task = {
        id: docRef.id,
        title: task.title,
        priority: task.priority,
        dueDate: task.dueDate,
        createdAt: now,
        completedAt: completedAtIso ? new Date(completedAtIso) : null,
        progress: task.progress,
        hasProgress: task.hasProgress,
        completed: task.completed,
      };

      set(state => ({
        tasks: [newTask, ...state.tasks],
      }));
    } catch (error) {
      console.error('Failed to add task:', error);
      throw error;
    }
  },

  // Update task
  updateTask: async (id, task) => {
    try {
      const existing = get().tasks.find(item => item.id === id);
      const tasksRef = getUserTasksCollection();
      const taskDocRef = doc(tasksRef, id);
      const completedAtIso = task.completed
        ? existing?.completedAt?.toISOString() ?? new Date().toISOString()
        : null;

      await updateDoc(taskDocRef, {
        title: task.title,
        priority: task.priority,
        dueDate: task.dueDate ? task.dueDate.toISOString() : null,
        completedAt: completedAtIso,
        progress: task.progress,
        hasProgress: task.hasProgress,
        completed: task.completed,
        updatedAt: serverTimestamp(),
      });

      const updatedTask: Task = {
        id,
        title: task.title,
        priority: task.priority,
        dueDate: task.dueDate,
        createdAt: existing?.createdAt ?? new Date(),
        completedAt: completedAtIso ? new Date(completedAtIso) : null,
        progress: task.progress,
        hasProgress: task.hasProgress,
        completed: task.completed,
      };

      set(state => ({
        tasks: state.tasks.map(item =>
          item.id === id ? updatedTask : item,
        ),
      }));
    } catch (error) {
      console.error('Failed to update task:', error);
      throw error;
    }
  },

  // Delete task
  deleteTask: async id => {
    try {
      const tasksRef = getUserTasksCollection();
      const taskDocRef = doc(tasksRef, id);

      await deleteDoc(taskDocRef);

      set(state => ({
        tasks: state.tasks.filter(task => task.id !== id),
      }));
    } catch (error) {
      console.error('Failed to delete task:', error);
      throw error;
    }
  },

  // Complete / uncomplete task
  toggleCompleted: async id => {
    const task = get().tasks.find(item => item.id === id);
    if (!task) return;

    const completed = !task.completed;
    const nextProgress = completed ? 100 : 0;
    const completedAtIso = completed ? new Date().toISOString() : null;

    try {
      const tasksRef = getUserTasksCollection();
      const taskDocRef = doc(tasksRef, id);

      await updateDoc(taskDocRef, {
        completed,
        progress: nextProgress,
        hasProgress: task.hasProgress,
        completedAt: completedAtIso,
        updatedAt: serverTimestamp(),
      });

      const updatedTask: Task = {
        ...task,
        completed,
        progress: nextProgress,
        completedAt: completedAtIso ? new Date(completedAtIso) : null,
      };

      set(state => ({
        tasks: state.tasks.map(item =>
          item.id === id ? updatedTask : item,
        ),
      }));
    } catch (error) {
      console.error('Failed to toggle task completion:', error);
      throw error;
    }
  },

  // Update task progress
  updateProgress: async (id, progress) => {
    if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
      throw new Error('Progress must be between 0 and 100.');
    }

    const task = get().tasks.find(item => item.id === id);
    if (!task) return;

    const completed = progress === 100;
    const completedAtIso = completed
      ? task.completedAt?.toISOString() ?? new Date().toISOString()
      : null;

    try {
      const tasksRef = getUserTasksCollection();
      const taskDocRef = doc(tasksRef, id);

      await updateDoc(taskDocRef, {
        progress,
        completed,
        hasProgress: true,
        completedAt: completedAtIso,
        updatedAt: serverTimestamp(),
      });

      const updatedTask: Task = {
        ...task,
        progress,
        completed,
        hasProgress: true,
        completedAt: completedAtIso ? new Date(completedAtIso) : null,
      };

      set(state => ({
        tasks: state.tasks.map(item =>
          item.id === id ? updatedTask : item,
        ),
      }));
    } catch (error) {
      console.error('Failed to update task progress:', error);
      throw error;
    }
  },
}));
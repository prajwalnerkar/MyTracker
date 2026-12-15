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
  serverTimestamp,
  updateDoc,
} from '@react-native-firebase/firestore';

export type Note = {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  isPinned: boolean;
};

type NewNote = {
  title: string;
  description: string;
  isPinned: boolean;
};

type NoteStore = {
  notes: Note[];
  loadNotes: () => Promise<void>;
  addNote: (note: NewNote) => Promise<void>;
  updateNote: (note: Note) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
};

const sortNotes = (notes: Note[]): Note[] =>
  [...notes].sort(
    (a, b) =>
      Number(b.isPinned) - Number(a.isPinned) ||
      b.createdAt.localeCompare(a.createdAt) ||
      b.id.localeCompare(a.id),
  );

const getNotesCollection = () => {
  const uid = getAuth().currentUser?.uid;
  if (!uid) {
    throw new Error('User is not authenticated.');
  }
  return collection(getFirestore(), 'users', uid, 'notes');
};

const toIsoString = (value: unknown): string => {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    return value;
  }
  return new Date().toISOString();
};

export const useNoteStore = create<NoteStore>(set => ({
  notes: [],

  loadNotes: async () => {
    try {
      const notesRef = getNotesCollection();
      const snapshot = await getDocs(notesRef);

     const loadedNotes: Note[] = snapshot.docs.map(
  (docSnap: FirebaseFirestoreTypes.QueryDocumentSnapshot) => {
    const data = docSnap.data() as Partial<Note>;
    return {
      id: docSnap.id,
      title: data.title ?? '',
      description: data.description ?? '',
      createdAt: toIsoString(data.createdAt),
      isPinned: Boolean(data.isPinned),
    };
  },
);

      set({
        notes: sortNotes(loadedNotes),
      });
    } catch (error) {
      console.error('Failed to load notes:', error);
      throw error;
    }
  },

  addNote: async note => {
    try {
      const notesRef = getNotesCollection();
      const createdAtIso = new Date().toISOString();

      const docRef = await addDoc(notesRef, {
        title: note.title,
        description: note.description,
        isPinned: note.isPinned,
        createdAt: createdAtIso,
        updatedAt: serverTimestamp(),
      });

      const newNote: Note = {
        id: docRef.id,
        title: note.title,
        description: note.description,
        createdAt: createdAtIso,
        isPinned: note.isPinned,
      };

      set(state => ({
        notes: sortNotes([newNote, ...state.notes]),
      }));
    } catch (error) {
      console.error('Failed to add note:', error);
      throw error;
    }
  },

  updateNote: async updatedNote => {
    try {
      const notesRef = getNotesCollection();
      const noteRef = doc(notesRef, updatedNote.id);

      await updateDoc(noteRef, {
        title: updatedNote.title,
        description: updatedNote.description,
        isPinned: updatedNote.isPinned,
        updatedAt: serverTimestamp(),
      });

      const savedNote: Note = {
        ...updatedNote,
      };

      set(state => ({
        notes: sortNotes(
          state.notes.map(note =>
            note.id === savedNote.id ? savedNote : note,
          ),
        ),
      }));
    } catch (error) {
      console.error('Failed to update note:', error);
      throw error;
    }
  },

  deleteNote: async id => {
    try {
      const notesRef = getNotesCollection();
      const noteRef = doc(notesRef, id);

      await deleteDoc(noteRef);

      set(state => ({
        notes: state.notes.filter(note => note.id !== id),
      }));
    } catch (error) {
      console.error('Failed to delete note:', error);
      throw error;
    }
  },
}));
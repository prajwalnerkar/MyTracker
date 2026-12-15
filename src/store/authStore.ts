import { create } from 'zustand';
import {
  FirebaseAuthTypes,
  createUserWithEmailAndPassword,
  getAuth,
  getIdToken,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from '@react-native-firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getFirestore,
  serverTimestamp,
  setDoc,
} from '@react-native-firebase/firestore';

export type AuthUser = {
  user_uuid: string;
  username: string;
  name: string;
  email: string;
};

type UserProfileDoc = {
  user_uuid?: string;
  username?: string;
  name?: string;
  email?: string;
};

type UsernameLookupDoc = {
  email?: string;
  uid?: string;
};

type AuthStore = {
  token: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;

  syncUserFromFirebase: (
    firebaseUser: FirebaseAuthTypes.User | null,
  ) => Promise<void>;

  login: (identifier: string, password: string) => Promise<void>;

  register: (data: {
    username: string;
    name: string;
    email: string;
    password: string;
    confirm_password: string;
  }) => Promise<void>;

  logout: () => Promise<void>;
};

export const useAuthStore = create<AuthStore>(set => ({
  token: null,
  user: null,
  isAuthenticated: false,

  syncUserFromFirebase: async firebaseUser => {
    if (!firebaseUser) {
      set({
        token: null,
        user: null,
        isAuthenticated: false,
      });
      return;
    }

    const db = getFirestore();
    const idToken = await getIdToken(firebaseUser);
    const userDoc = await getDoc(doc(collection(db, 'users'), firebaseUser.uid));

    const profile = userDoc.data() as UserProfileDoc | undefined;
    const resolvedEmail = profile?.email || firebaseUser.email || '';

    set({
      token: idToken,
      user: {
        user_uuid: firebaseUser.uid,
        username: profile?.username || resolvedEmail.split('@')[0] || 'user',
        name: profile?.name || firebaseUser.displayName || '',
        email: resolvedEmail,
      },
      isAuthenticated: true,
    });
  },

  login: async (identifier, password) => {
    const cleanInput = identifier.trim();
    let loginEmail = cleanInput.toLowerCase();
    const authInstance = getAuth();
    const db = getFirestore();

    if (!cleanInput.includes('@')) {
      const usernameDoc = await getDoc(
        doc(collection(db, 'usernames'), loginEmail),
      );

      const usernameData = usernameDoc.data() as UsernameLookupDoc | undefined;
      const mappedEmail = usernameData?.email;
      if (!mappedEmail) {
        throw new Error('Username not found. Please check your username.');
      }
      loginEmail = mappedEmail.trim().toLowerCase();
    }

    const credential = await signInWithEmailAndPassword(
      authInstance,
      loginEmail,
      password,
    );

    const idToken = await getIdToken(credential.user);
    const userDoc = await getDoc(
      doc(collection(db, 'users'), credential.user.uid),
    );

    const profile = userDoc.data() as UserProfileDoc | undefined;
    const resolvedEmail = profile?.email || credential.user.email || loginEmail;

    set({
      token: idToken,
      user: {
        user_uuid: credential.user.uid,
        username: profile?.username || resolvedEmail.split('@')[0] || 'user',
        name: profile?.name || credential.user.displayName || '',
        email: resolvedEmail,
      },
      isAuthenticated: true,
    });
  },

  register: async data => {
    const cleanUsername = data.username.trim();
    const usernameLower = cleanUsername.toLowerCase();
    const cleanName = data.name.trim();
    const cleanEmail = data.email.trim().toLowerCase();

    const authInstance = getAuth();
    const db = getFirestore();

    const existingUsername = await getDoc(
      doc(collection(db, 'usernames'), usernameLower),
    );

    if (existingUsername.exists()) {
      throw new Error('Username is already taken.');
    }

    const credential = await createUserWithEmailAndPassword(
      authInstance,
      cleanEmail,
      data.password,
    );

    const uid = credential.user.uid;

    if (cleanName) {
      await updateProfile(credential.user, { displayName: cleanName });
    }

    await setDoc(doc(collection(db, 'users'), uid), {
      user_uuid: uid,
      username: cleanUsername,
      name: cleanName,
      email: cleanEmail,
      createdAt: serverTimestamp(),
    });

    await setDoc(doc(collection(db, 'usernames'), usernameLower), {
      email: cleanEmail,
      uid,
    });

    await signOut(authInstance);
  },

  logout: async () => {
    const authInstance = getAuth();
    if (authInstance.currentUser) {
      await signOut(authInstance);
    }

    set({
      token: null,
      user: null,
      isAuthenticated: false,
    });
  },
}));
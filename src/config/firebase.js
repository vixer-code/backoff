// Firebase configuration for Admin Backoffice
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getDatabase } from 'firebase/database';
import { getFunctions } from 'firebase/functions';

const firebaseConfig = {
  apiKey: "AIzaSyABjJMmPTnCUegUtAFd9P8L-qf2_OY30xs",
  authDomain: "vixter-451b3.firebaseapp.com",
  databaseURL: "https://vixter-451b3-default-rtdb.firebaseio.com/",
  projectId: "vixter-451b3",
  storageBucket: "vixter-451b3.firebasestorage.app",
  messagingSenderId: "429636386363",
  appId: "1:429636386363:web:7f2ac94bca7961ba70a61e",
  measurementId: "G-Z0FBX7E8RY"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const rtdb = getDatabase(app, "https://vixter-451b3-default-rtdb.firebaseio.com");
export const functions = getFunctions(app, 'us-east1');

export default app;

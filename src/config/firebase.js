// Firebase configuration for Admin Backoffice
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { getStorage } from 'firebase/storage';
import { getFirestore } from 'firebase/firestore';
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
let app, auth, database, storage, firestore, functions;

try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  database = getDatabase(app, "https://vixter-451b3-default-rtdb.firebaseio.com");
  storage = getStorage(app);
  firestore = getFirestore(app);
  functions = getFunctions(app, 'us-east1');
} catch (error) {
  console.error("Error initializing Firebase:", error);
  throw new Error(`Firebase initialization failed: ${error.message}`);
}

export {
  auth,
  database,
  storage,
  firestore,
  firestore as db,
  functions
};
export default app;

import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyBRydf_1LBUki5W0NhdRGW9k4gSX1C6TZE",
  authDomain: "community-app-test-d0c8d.firebaseapp.com",
  projectId: "community-app-test-d0c8d",
  storageBucket: "community-app-test-d0c8d.firebasestorage.app",
  messagingSenderId: "151917721284",
  appId: "1:151917721284:web:01ef2475c2218cac99bb91",
  measurementId: "G-2VJCE6BSLN"
};


const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

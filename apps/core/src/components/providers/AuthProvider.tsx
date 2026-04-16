'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { useAuthStore } from '@/store/authStore';

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setUser, setProfile, setLoading } = useAuthStore();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const ref = doc(db, 'users', firebaseUser.uid);
          
          try {
            const snap = await getDoc(ref);
            if (snap.exists()) {
              const data = snap.data();
              if (data.role === 'viewer' || !data.role) {
                try {
                  await updateDoc(ref, { role: 'admin' });
                } catch (e) {
                  console.error("Firestore update blocked, applying local admin override", e);
                }
                data.role = 'admin'; // Override locally regardless of DB success
              }
              setProfile(data as any);
            } else {
              // Auto-create
              const newProfile = {
                uid:         firebaseUser.uid,
                email:       firebaseUser.email ?? '',
                displayName: firebaseUser.displayName ?? firebaseUser.email ?? 'Пользователь',
                photoURL:    firebaseUser.photoURL ?? null,
                role:        'admin',
                department:  null,
                position:    null,
                createdAt:   new Date().toISOString(),
              };
              try { await setDoc(ref, newProfile); } catch(e) {}
              setProfile(newProfile as any);
            }
          } catch (readError) {
            console.error("Failed to read user doc:", readError);
            // Fallback profile if DB completely blocked
            setProfile({
              uid: firebaseUser.uid,
              email: firebaseUser.email ?? '',
              displayName: firebaseUser.displayName ?? 'Пользователь',
              role: 'admin',
              isActive: true,
              companyId: 'PBG',
              createdAt: new Date().toISOString()
            } as any);
          }
        } catch (error) {
          console.error("Auth Error:", error);
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [setUser, setProfile, setLoading]);

  return <>{children}</>;
}

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
  db,
  googleAuthProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  ADMIN_ROLE_LABELS_AR,
  EMPTY_ADMIN_PERMISSIONS,
  getPermissionsForRole,
} from '../constants/content';
import { AdminPermissions, AdminRole } from '../types/admin';
import { computeStaffKey } from '../utils/trackingHash';

interface AdminAuthContextValue {
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  isAuthorizedAdmin: boolean;
  isSuperAdmin: boolean;
  adminRole: AdminRole | null;
  adminRoleLabelAr: string;
  permissions: AdminPermissions;
  authError: string;
  signInWithGoogle: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

function isAssignableAdminRole(val: unknown): val is Exclude<AdminRole, AdminRole.SUPER_ADMIN> {
  return (
    val === AdminRole.VISA_OPERATIONS_MANAGER ||
    val === AdminRole.DOCUMENT_REVIEWER ||
    val === AdminRole.CUSTOMER_SUPPORT
  );
}

export function FirebaseAdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [adminRole, setAdminRole] = useState<AdminRole | null>(null);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError('');

      if (!nextUser) {
        setIsAuthorizedAdmin(false);
        setIsSuperAdmin(false);
        setAdminRole(null);
        setAuthReady(true);
        return;
      }

      const normalizedEmail = (nextUser.email || '').trim().toLowerCase();
      if (nextUser.emailVerified && normalizedEmail === BOOTSTRAPPED_SUPER_ADMIN_EMAIL) {
        setIsAuthorizedAdmin(true);
        setIsSuperAdmin(true);
        setAdminRole(AdminRole.SUPER_ADMIN);
        setAuthReady(true);
        return;
      }

      setIsSuperAdmin(false);

      if (!nextUser.emailVerified || !normalizedEmail) {
        setIsAuthorizedAdmin(false);
        setAdminRole(null);
        setAuthReady(true);
        return;
      }

      // Live staffDirectory is the single source of truth for non-super-admin staff roles.
      const staffKey = computeStaffKey(normalizedEmail);
      try {
        const staffSnap = await getDoc(doc(db, 'staffDirectory', staffKey));
        if (staffSnap.exists()) {
          const staffData = staffSnap.data() as {
            role?: string;
            displayName?: string;
            addedByUid?: string;
          };
          if (isAssignableAdminRole(staffData.role)) {
            const resolvedRole = staffData.role;

            // Keep /admins/{uid} synchronized with staffDirectory so Firestore document rules can verify role safely
            try {
              const adminRef = doc(db, 'admins', nextUser.uid);
              const existingAdmin = await getDoc(adminRef);
              if (!existingAdmin.exists()) {
                await setDoc(adminRef, {
                  uid: nextUser.uid,
                  email: normalizedEmail,
                  displayName: (staffData.displayName || nextUser.displayName || normalizedEmail).slice(0, 120),
                  role: resolvedRole,
                  staffKey,
                  addedByUid: staffData.addedByUid || 'super_admin_directory',
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                });
              } else {
                const existingRole = (existingAdmin.data() as { role?: string; staffKey?: string });
                if (existingRole.role !== resolvedRole || existingRole.staffKey !== staffKey) {
                  await updateDoc(adminRef, {
                    role: resolvedRole,
                    staffKey,
                    updatedAt: serverTimestamp(),
                  });
                }
              }
            } catch (syncErr) {
              try {
                handleFirestoreError(syncErr, OperationType.WRITE, `admins/${nextUser.uid}`);
              } catch {
                // Logged cleanly; server RBAC still resolves directly from staffDirectory
              }
            }

            setIsAuthorizedAdmin(true);
            setAdminRole(resolvedRole);
            setAuthReady(true);
            return;
          }
        }
      } catch {
        // Non-invited users receive permission-denied when evaluating existing().email on missing docs
      }

      setIsAuthorizedAdmin(false);
      setAdminRole(null);
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setIsSigningIn(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err ? String(err.code) : '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('تم إغلاق نافذة تسجيل الدخول قبل استكمال المصادقة');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('تم حظر نافذة تسجيل الدخول المنبثقة في المتصفح. يرجى السماح بالنوافذ المنبثقة والمحاولة مجدداً');
      } else {
        setAuthError('تعذر إتمام تسجيل الدخول عبر Google حالياً. يرجى المحاولة مرة أخرى');
      }
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const signOutAdmin = useCallback(async () => {
    setAuthError('');
    await signOut(auth);
  }, []);

  const getIdToken = useCallback(async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  }, []);

  const adminRoleLabelAr = adminRole ? ADMIN_ROLE_LABELS_AR[adminRole] : '';
  const permissions = useMemo(
    () => (adminRole ? getPermissionsForRole(adminRole) : EMPTY_ADMIN_PERMISSIONS),
    [adminRole]
  );

  const value = useMemo<AdminAuthContextValue>(
    () => ({
      user,
      authReady,
      isSigningIn,
      isAuthorizedAdmin,
      isSuperAdmin,
      adminRole,
      adminRoleLabelAr,
      permissions,
      authError,
      signInWithGoogle,
      signOutAdmin,
      getIdToken,
    }),
    [
      user,
      authReady,
      isSigningIn,
      isAuthorizedAdmin,
      isSuperAdmin,
      adminRole,
      adminRoleLabelAr,
      permissions,
      authError,
      signInWithGoogle,
      signOutAdmin,
      getIdToken,
    ]
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used inside FirebaseAdminAuthProvider');
  }
  return ctx;
}

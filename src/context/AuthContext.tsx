import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  adminLogin as adminLoginService,
  adminLogout as adminLogoutService,
  getCurrentAdmin,
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
  type RegisterInput,
} from '../services/authService';
import { KEYS, STORAGE_CHANGE_EVENT } from '../services/storageService';
import type { AdminUser, User } from '../types';

interface AuthContextValue {
  user: User | null;
  admin: AdminUser | null;
  login: (email: string, password: string) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => void;
  refreshUser: () => void;
  adminLogin: (email: string, password: string) => Promise<AdminUser>;
  adminLogout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => getCurrentUser());
  const [admin, setAdmin] = useState<AdminUser | null>(() => getCurrentAdmin());

  const refreshUser = useCallback(() => {
    setUser(getCurrentUser());
  }, []);

  useEffect(() => {
    const onStorageChange = (event: Event) => {
      const key = (event as CustomEvent<{ key?: string }>).detail?.key;
      if (key === KEYS.session || key === KEYS.users) setUser(getCurrentUser());
      if (key === KEYS.adminSession || key === KEYS.admins) setAdmin(getCurrentAdmin());
    };
    window.addEventListener(STORAGE_CHANGE_EVENT, onStorageChange);
    return () => window.removeEventListener(STORAGE_CHANGE_EVENT, onStorageChange);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      admin,
      login: async (email, password) => {
        const nextUser = await loginUser(email, password);
        setUser(nextUser);
        return nextUser;
      },
      register: async (input: RegisterInput) => {
        const nextUser = await registerUser(input);
        setUser(nextUser);
        return nextUser;
      },
      logout: () => {
        logoutUser();
        setUser(null);
      },
      refreshUser: () => setUser(getCurrentUser()),
      adminLogin: async (email, password) => {
        const nextAdmin = await adminLoginService(email, password);
        setAdmin(nextAdmin);
        return nextAdmin;
      },
      adminLogout: () => {
        adminLogoutService();
        setAdmin(null);
      },
    }),
    [user, admin],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}

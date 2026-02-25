import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';

interface User {
  id: string;
  username: string;
  name: string;
  role: 'admin' | 'user';
}

interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  updateProfile: (data: Partial<User>) => void;
  updateCredentials: (username: string, currentPassword?: string, newPassword?: string) => Promise<{ success: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check locally stored session
    const checkSession = async () => {
      const storedUserId = localStorage.getItem('custom_auth_user_id');

      if (storedUserId) {
        try {
          const { data, error } = await supabase
            .from('admin_users')
            .select('*')
            .eq('id', storedUserId)
            .single();

          if (data && !error) {
            setUser({
              id: data.id,
              username: data.username,
              name: data.full_name || data.username,
              role: data.role as 'admin' | 'user',
            });
          } else {
            localStorage.removeItem('custom_auth_user_id');
          }
        } catch (error) {
          console.error('Session restore error:', error);
          localStorage.removeItem('custom_auth_user_id');
        }
      }
      setLoading(false);
    };

    checkSession();
  }, []);

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      // We call a secure Postgres function to verify the password using pgcrypto.
      // E.g., SELECT * FROM verify_admin_login('admin', 'password')
      const { data, error } = await supabase.rpc('verify_admin_login', {
        p_username: username,
        p_password: password
      });

      if (error || !data || data.length === 0) {
        console.error('Login error:', error?.message || 'Invalid credentials');
        return false;
      }

      const userData = data[0];

      // Store session locally
      localStorage.setItem('custom_auth_user_id', userData.id);

      setUser({
        id: userData.id,
        username: userData.username,
        name: userData.full_name || userData.username,
        role: userData.role as 'admin' | 'user',
      });

      return true;
    } catch (err) {
      console.error('Login exception:', err);
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem('custom_auth_user_id');
    setUser(null);
  };

  const updateProfile = async (data: Partial<User>) => {
    if (!user) return;

    const updatedUser = { ...user, ...data };
    setUser(updatedUser);

    const { error } = await supabase
      .from('admin_users')
      .update({
        full_name: data.name,
      })
      .eq('id', user.id);

    if (error) {
      console.error('Error updating profile:', error);
    }
  };

  const updateCredentials = async (newUsername: string, currentPassword?: string, newPassword?: string) => {
    if (!user) return { success: false, error: 'Not logged in' };

    try {
      const { error } = await supabase.rpc('update_admin_credentials', {
        p_user_id: user.id,
        p_new_username: newUsername,
        p_current_password: currentPassword || null,
        p_new_password: newPassword || null
      });

      if (error) {
        console.error('Error updating credentials:', error);
        return { success: false, error: error.message };
      }

      // Update local state with the new username
      setUser({ ...user, username: newUsername });
      return { success: true };
    } catch (err: any) {
      console.error('Exception updating credentials:', err);
      return { success: false, error: err.message || 'An unexpected error occurred' };
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, updateProfile, updateCredentials }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

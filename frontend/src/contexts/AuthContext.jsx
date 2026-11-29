import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import apiClient from '../utils/axiosConfig';
import { presenceAPI } from '../utils/apiServices';
import {
  ACTIVITY_EVENTS,
  IDLE_TIMEOUT_LABEL,
  clearActivity,
  isIdleExpired,
  markActivity,
} from '../utils/idleSession';

// How often an open tab checks whether the inactivity limit has passed.
const IDLE_CHECK_INTERVAL_MS = 60 * 1000;

function notifyIdleLogout() {
  // Deferred so the ToastContainer (mounted once auth loading finishes) is
  // there to show it.
  setTimeout(() => {
    toast.info(`You were signed out after ${IDLE_TIMEOUT_LABEL} of inactivity. Please sign in again.`, {
      toastId: 'idle-logout',
      autoClose: 8000,
    });
  }, 0);
}

const AuthContext = createContext();

// Export AuthContext for components that need direct access
export { AuthContext };

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !user) return;

    let intervalId = null;
    let inFlight = false;

    const sendHeartbeat = async () => {
      if (document.visibilityState !== 'visible' || inFlight) return;
      inFlight = true;
      try {
        await presenceAPI.heartbeat();
      } catch (error) {
        console.warn('Presence heartbeat failed:', error.response?.status || error.message);
      } finally {
        inFlight = false;
      }
    };

    const stopHeartbeat = () => {
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
    };

    const startHeartbeat = () => {
      if (document.visibilityState !== 'visible') return;
      sendHeartbeat();
      if (!intervalId) {
        intervalId = setInterval(sendHeartbeat, 25000);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        startHeartbeat();
      } else {
        stopHeartbeat();
      }
    };

    startHeartbeat();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      stopHeartbeat();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isAuthenticated, user]);

  // Check if user is authenticated on page load/refresh
  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        const authToken = localStorage.getItem('auth_token');

        // If we already have a user, just finish
        if (user) {
          setLoading(false);
          return;
        }

        // The browser was reopened (or the tab left open) after the
        // inactivity limit passed: end the session on the server too,
        // instead of silently restoring it.
        if (isIdleExpired()) {
          console.log('⏱️ Inactivity limit passed since last visit - signing out');
          try {
            await apiClient.post('/auth/logout', {}, { skipAuthRedirect: true });
          } catch {
            /* already invalid server-side — nothing to undo */
          }
          localStorage.removeItem('auth_token');
          clearActivity();
          setUser(null);
          setIsAuthenticated(false);
          setLoading(false);
          notifyIdleLogout();
          return;
        }

        // Prefer JWT if present
        if (authToken) {
          console.log('🔑 Found auth_token on page load - fetching user data');
          const { default: client } = await import('../utils/axiosConfig');
          // skipAuthRedirect: a stale token is not an error worth a redirect;
          // the visitor simply continues as signed out on whatever page
          // they opened (route guards handle protected pages).
          const response = await client.get('/api/users/profile-data', { skipAuthRedirect: true });

          if (response.data && response.data.profile) {
            const profile = response.data.profile;
            const userData = {
              id: profile.user?.id || profile.user,
              username: profile.user?.username || profile.name || profile.username,
              email: profile.user?.email || profile.email,
              role: profile.user?.role || profile.role,
              onboarding_completed: response.data.onboarding_completed,
              emailVerified: true,
              is_staff: profile.user?.is_staff || false,
              is_superuser: profile.user?.is_superuser || false,
            };
            setUser(userData);
            setIsAuthenticated(true);
            markActivity(true); // opening the site counts as activity
            console.log('✅ User restored via JWT:', userData.username);
            setLoading(false);
            return;
          }
          // Fallback: treat as authenticated even if profile missing
          markActivity(true);
          setIsAuthenticated(true);
          console.log('⚠️ JWT present but profile missing; marking as authenticated');
          setLoading(false);
          return;
        }

        // No bearer token — try restoring from the Django session instead.
        // This used to be gated on `Cookies.get('sessionid')`, but the session
        // cookie is HttpOnly in production, so JavaScript cannot see it and the
        // restore never ran: a session-authenticated user looked logged out
        // after a refresh. The cookie rides along automatically
        // (withCredentials), so just attempt it and let the 401 decide.
        console.log('🍪 No bearer token - attempting session-based restore');
        {
          const { default: client } = await import('../utils/axiosConfig');
          try {
            // skipAuthRedirect: for an anonymous visitor this 401 is the
            // expected answer, not an expired session. Without it every
            // visitor opening the landing page was redirected to /login.
            const response = await client.get('/api/users/profile-data', { skipAuthRedirect: true });
            if (response.data && response.data.profile) {
              const profile = response.data.profile;
              const userData = {
                id: profile.user?.id || profile.user,
                username: profile.user?.username || profile.name || profile.username,
                email: profile.user?.email || profile.email,
                role: profile.user?.role || profile.role,
                onboarding_completed: response.data.onboarding_completed,
                emailVerified: true,
                is_staff: profile.user?.is_staff || false,
                is_superuser: profile.user?.is_superuser || false,
              };
              setUser(userData);
              setIsAuthenticated(true);
              markActivity(true);
              console.log('✅ User restored via session cookie:', userData.username);
              setLoading(false);
              return;
            }
            // If profile missing but session exists, consider authenticated
            markActivity(true);
            setIsAuthenticated(true);
            console.log('⚠️ Session present but profile missing; marking as authenticated');
            setLoading(false);
            return;
          } catch (error) {
            // Session might be invalid/expired
            console.warn('❌ Session restore failed:', error.response?.status, error.response?.data || error.message);
            setIsAuthenticated(false);
            setUser(null);
            setLoading(false);
            return;
          }
        }
      } catch (e) {
        if (e?.response?.status === 401) {
          // Stored token no longer valid server-side: forget it so the next
          // visit doesn't retry it.
          console.warn('❌ Stored auth token rejected - continuing signed out');
          localStorage.removeItem('auth_token');
          clearActivity();
        } else {
          console.error('❌ Unexpected error during auth restore:', e);
        }
        setIsAuthenticated(false);
        setUser(null);
        setLoading(false);
      }
    };

    checkAuthStatus();
  }, []);

  const login = async (email, password) => {
    try {
      const response = await apiClient.post('/auth/login', {
        email,
        password
      });

      console.log('Login response:', response.data);

      if (response.data.user) {
        const user = response.data.user;
        const authToken = response.data.auth_token;
        console.log('Login user data:', user);
        console.log('Auth token received:', authToken ? 'Yes' : 'No');
        
        // Store auth token in localStorage
        if (authToken) {
          localStorage.setItem('auth_token', authToken);
          console.log('🔑 Auth token stored in localStorage');
        }
        markActivity(true);

        // Set user and authenticate
        const userData = {
          ...user,
          onboarding_completed: response.data.user?.onboarding_completed
        };
        setUser(userData);
        setIsAuthenticated(true);
        
        return { success: true, user: userData, auth_token: authToken };
      } else {
        console.warn('No user data in login response');
        return { success: false, error: 'No user data received' };
      }
    } catch (error) {
      console.error('Login failed:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || error.response?.data?.message || 'Login failed' 
      };
    }
  };

  const signup = async (username, email, password, role = 'entrepreneur', phone_number = '', full_name = '', is_google_user = false) => {
    try {
      const requestData = {
        username,
        email,
        password,
        role,
        is_google_user
      };
      
      // Only include phone_number if provided
      if (phone_number && phone_number.trim()) {
        requestData.phone_number = phone_number.trim();
      }

      // Only include full_name if provided
      if (full_name && full_name.trim()) {
        requestData.full_name = full_name.trim();
      }
      
      console.log('📝 Signup request data:', requestData);
      
      const response = await apiClient.post('/signup', requestData);

      console.log('Signup response:', response.data);

      if (response.data.user) {
        const user = response.data.user;
        const authToken = response.data.auth_token;
        console.log('Signup user data:', user);
        console.log('Auth token received:', authToken ? 'Yes' : 'No');
        
        // Store auth token in localStorage (same as login flow)
        if (authToken) {
          localStorage.setItem('auth_token', authToken);
          console.log('🔑 Auth token stored in localStorage after signup');
        }
        markActivity(true);

        // Simplified - automatically set as authenticated after signup
        const userData = {
          ...user,
          onboarding_completed: response.data.user?.onboarding_completed
        };
        setUser(userData);
        setIsAuthenticated(true);
        
        return { 
          success: true, 
          user: user,
          auth_token: authToken,
          requiresVerification: false // Simplified - no verification needed
        };
      } else {
        console.warn('No user data in signup response');
        return { success: false, error: 'No user data received' };
      }
    } catch (error) {
      console.error('Signup failed:', error);
      
      let errorMessage = 'Signup failed';
      const data = error.response?.data;

      if (data) {
        if (typeof data === 'string') {
          errorMessage = data;
        } else if (data.message) {
          errorMessage = data.message;
        } else if (data.error) {
          errorMessage = data.error;
        } else if (typeof data === 'object') {
          // Handle DRF validation errors like {"email": ["..."], "username": ["..."]}
          const fieldErrors = Object.entries(data)
            .map(([field, errors]) => {
              const errorText = Array.isArray(errors) ? errors[0] : errors;
              return `${field}: ${errorText}`;
            })
            .join(' | ');
          if (fieldErrors) errorMessage = fieldErrors;
        }
      }
                          
      return { 
        success: false, 
        error: errorMessage
      };
    }
  };

  const verifyEmail = async (verificationCode, email) => {
    // Simplified - just return success
    return { success: true, message: 'Email verified successfully' };
  };

  const resendVerificationCode = async (email) => {
    // Simplified - just return success
    return {
      success: true,
      message: 'Verification code sent successfully'
    };
  };

  const requestNewVerificationToken = async (email) => {
    // Simplified - just return success
    return { 
      success: true, 
      message: 'Verification code sent to your email' 
    };
  };

  const logout = async ({ reason } = {}) => {
    try {
      // skipAuthRedirect: if the session already expired server-side this
      // returns 401; that must not trigger a hard reload, which would also
      // swallow the "signed out" message below.
      await apiClient.post('/auth/logout', {}, { skipAuthRedirect: true });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear auth token (other open tabs see this via the storage event)
      localStorage.removeItem('auth_token');
      clearActivity();
      console.log('🔑 Auth token cleared from localStorage');

      setUser(null);
      setIsAuthenticated(false);
      if (reason === 'idle') notifyIdleLogout();
    }
  };

  // The idle watcher below is set up once per sign-in; a ref lets it always
  // call the current logout without re-subscribing every render.
  const logoutRef = useRef(logout);
  logoutRef.current = logout;

  // ── Inactivity sign-out ─────────────────────────────────────────────────
  // While signed in: record real user input, and sign out once nothing has
  // happened in ANY tab for IDLE_TIMEOUT_MS. Also follows sign-outs that
  // happen in another tab.
  useEffect(() => {
    if (!isAuthenticated) return undefined;

    let signingOut = false;

    const signOutIfIdle = () => {
      if (signingOut || !isIdleExpired()) return;
      signingOut = true;
      console.log('⏱️ Inactivity limit reached - signing out');
      logoutRef.current({ reason: 'idle' });
    };

    const onActivity = () => {
      // Check first: coming back to an expired tab must sign out, not have
      // the first mouse movement quietly renew the session.
      if (isIdleExpired()) {
        signOutIfIdle();
      } else {
        markActivity();
      }
    };

    // Background tabs get their timers throttled, so also check the moment
    // a tab becomes visible again.
    const onVisibility = () => {
      if (document.visibilityState === 'visible') signOutIfIdle();
    };

    // Another tab signed out (manually or idle): mirror it here.
    const onStorage = (event) => {
      if (event.key === 'auth_token' && event.newValue === null) {
        setUser(null);
        setIsAuthenticated(false);
      }
    };

    ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, onActivity, { passive: true }));
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('storage', onStorage);
    const intervalId = setInterval(signOutIfIdle, IDLE_CHECK_INTERVAL_MS);
    signOutIfIdle();

    return () => {
      ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, onActivity));
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('storage', onStorage);
      clearInterval(intervalId);
    };
  }, [isAuthenticated]);

  const setAuthData = (userData, authToken) => {
    if (authToken) {
      localStorage.setItem('auth_token', authToken);
      console.log('🔑 Auth token stored in localStorage via setAuthData');
    }
    markActivity(true);
    setUser(userData);
    setIsAuthenticated(true);
  };

  const updateUser = (userData) => {
    setUser(prevUser => ({ ...prevUser, ...userData }));
  };

  // Debug function to check current auth state
  const getAuthStatus = () => {
    const authToken = localStorage.getItem('auth_token');
    return {
      isAuthenticated,
      hasAuthToken: !!authToken,
      hasVerificationToken: false,
      userEmailVerified: user?.emailVerified || false,
      userName: user?.username || user?.name || 'Unknown'
    };
  };

  // Role-based access helpers
  const isEntrepreneur = () => user?.role === 'entrepreneur';
  const isStudent = () => user?.role === 'student';
  const isInvestor = () => user?.role === 'investor';
  const isAdmin = () => !!(user?.is_staff || user?.is_superuser);

  const canCreateStartups = () => isEntrepreneur();
  const canApplyToJobs = () => isStudent();
  const canInvest = () => isInvestor();

  const value = {
    user,
    isAuthenticated,
    loading,
    login,
    signup,
    verifyEmail,
    resendVerificationCode,
    requestNewVerificationToken,
    logout,
    updateUser,
    getAuthStatus,
    isEntrepreneur,
    isStudent,
    isInvestor,
    isAdmin,
    canCreateStartups,
    canApplyToJobs,
    canInvest,
    setAuthData
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

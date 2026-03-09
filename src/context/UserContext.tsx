import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface UserProfile {
    firstName: string;
    lastName: string;
    dateOfBirth: string;   // YYYY-MM-DD
    email: string;
    phone: string;
    emailVerified: boolean;
    registeredAt: string;  // ISO timestamp
}

interface UserContextValue {
    userProfile: UserProfile | null;
    isUserLoaded: boolean;
    saveUserProfile: (profile: UserProfile) => Promise<void>;
    updateUserProfile: (partial: Partial<UserProfile>) => Promise<void>;
    logout: () => void;
}

const UserContext = createContext<UserContextValue | null>(null);

const STORAGE_KEY = 'leger_user_profile';

export function UserProvider({ children }: { children: React.ReactNode }) {
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [isUserLoaded, setIsUserLoaded] = useState(false);

    useEffect(() => {
        AsyncStorage.getItem(STORAGE_KEY).then(raw => {
            if (raw) {
                try { setUserProfile(JSON.parse(raw)); } catch { /* ignore */ }
            }
            setIsUserLoaded(true);
        });
    }, []);

    const saveUserProfile = useCallback(async (profile: UserProfile) => {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
        setUserProfile(profile);
    }, []);

    const updateUserProfile = useCallback(async (partial: Partial<UserProfile>) => {
        setUserProfile(prev => {
            if (!prev) return prev;
            const updated = { ...prev, ...partial };
            AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
            return updated;
        });
    }, []);

    const logout = useCallback(() => {
        setUserProfile(null); // clear session; profile stays in AsyncStorage for re-login
    }, []);

    return (
        <UserContext.Provider value={{ userProfile, isUserLoaded, saveUserProfile, updateUserProfile, logout }}>
            {children}
        </UserContext.Provider>
    );
}

export function useUser() {
    const ctx = useContext(UserContext);
    if (!ctx) throw new Error('useUser must be used inside UserProvider');
    return ctx;
}

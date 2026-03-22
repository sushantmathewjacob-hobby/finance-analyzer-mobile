import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../config/supabase';
import type { User, Session } from '@supabase/supabase-js';

export interface UserProfile {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    dateOfBirth?: string;
}

interface UserContextValue {
    user: User | null;
    session: Session | null;
    userProfile: UserProfile | null;
    isUserLoaded: boolean;
    logout: () => Promise<void>;
    updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [session, setSession] = useState<Session | null>(null);
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [isUserLoaded, setIsUserLoaded] = useState(false);

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            setUser(session?.user ?? null);
            if (session?.user) {
                setUserProfile({
                    firstName: session.user.user_metadata?.firstName || 'User',
                    lastName: session.user.user_metadata?.lastName || '',
                    email: session.user.email || '',
                    phone: session.user.user_metadata?.phone || '',
                    dateOfBirth: session.user.user_metadata?.dateOfBirth || '',
                });
            }
            setIsUserLoaded(true);
        });

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setSession(session);
            setUser(session?.user ?? null);
            if (session?.user) {
                setUserProfile({
                    firstName: session.user.user_metadata?.firstName || 'User',
                    lastName: session.user.user_metadata?.lastName || '',
                    email: session.user.email || '',
                    phone: session.user.user_metadata?.phone || '',
                    dateOfBirth: session.user.user_metadata?.dateOfBirth || '',
                });
            } else {
                setUserProfile(null);
            }
        });

        return () => subscription.unsubscribe();
    }, []);

    const logout = async () => {
        await supabase.auth.signOut();
    };

    const updateProfile = async (updates: Partial<UserProfile>) => {
        const { error } = await supabase.auth.updateUser({
            data: updates
        });
        if (error) {
            console.error('Error updating profile:', error);
            throw error;
        }
        setUserProfile(prev => prev ? { ...prev, ...updates } : null);
    };

    return (
        <UserContext.Provider value={{ user, session, userProfile, isUserLoaded, logout, updateProfile }}>
            {children}
        </UserContext.Provider>
    );
}

export function useUser() {
    const ctx = useContext(UserContext);
    if (!ctx) throw new Error('useUser must be used inside UserProvider');
    return ctx;
}

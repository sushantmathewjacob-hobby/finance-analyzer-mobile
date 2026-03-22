import React, { useState } from 'react';
import {
    View, Text, TextInput, TouchableOpacity, StyleSheet,
    KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useAppTheme, AppTheme } from '../styles/theme';
import { supabase } from '../config/supabase';

function Field({ label, value, onChange, placeholder, keyboardType, autoCapitalize, secureTextEntry, theme, maxLength }: {
    label: string; value: string; onChange: (v: string) => void;
    placeholder: string; keyboardType?: any; autoCapitalize?: any;
    secureTextEntry?: boolean; theme: AppTheme; maxLength?: number;
}) {
    const s = fStyles(theme);
    return (
        <View style={s.fieldWrap}>
            <Text style={s.label}>{label}</Text>
            <TextInput
                style={s.input}
                value={value}
                onChangeText={onChange}
                placeholder={placeholder}
                placeholderTextColor={theme.colors.textSecondary}
                keyboardType={keyboardType ?? 'default'}
                autoCapitalize={autoCapitalize ?? 'words'}
                autoCorrect={false}
                secureTextEntry={secureTextEntry}
                maxLength={maxLength}
            />
        </View>
    );
}

const fStyles = (theme: AppTheme) => StyleSheet.create({
    fieldWrap: { marginBottom: 16 },
    label: { ...theme.typography.subhead, color: theme.colors.textSecondary, marginBottom: 6, fontWeight: '500' },
    input: {
        backgroundColor: theme.colors.surface,
        borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14,
        ...theme.typography.body, color: theme.colors.textPrimary,
        borderWidth: 1, borderColor: theme.colors.border,
    },
});

export function RegisterScreen() {
    const theme = useAppTheme();
    const styles = getStyles(theme);

    const [mode, setMode] = useState<'signup' | 'login'>('login');
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [dateOfBirth, setDateOfBirth] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const formatPhoneNumber = (val: string) => {
        if (!val) return val;
        const p = val.replace(/[^\d]/g, '');
        if (p.length < 4) return p;
        if (p.length < 7) return `${p.slice(0, 3)}-${p.slice(3)}`;
        return `${p.slice(0, 3)}-${p.slice(3, 6)}-${p.slice(6, 10)}`;
    };

    const handleAuth = async () => {
        if (!email.trim() || !password.trim()) {
            return Alert.alert('Required', 'Please enter your email and password.');
        }

        setIsLoading(true);
        try {
            if (mode === 'signup') {
                if (!firstName.trim() || !lastName.trim()) {
                    setIsLoading(false);
                    return Alert.alert('Required', 'Please enter your first and last name.');
                }
                const { error } = await supabase.auth.signUp({
                    email: email.trim(),
                    password,
                    options: { data: { firstName: firstName.trim(), lastName: lastName.trim(), phone: phone.trim(), dateOfBirth: dateOfBirth.trim() } }
                });
                if (error) throw error;
            } else {
                const { error } = await supabase.auth.signInWithPassword({
                    email: email.trim(),
                    password,
                });
                if (error) throw error;
            }
        } catch (err: any) {
            Alert.alert('Authentication Error', err.message || 'An error occurred.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.safe}>
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
                <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

                    <View style={styles.logoArea}>
                        <Text style={styles.logoText}>Leger</Text>
                        <Text style={styles.tagline}>Your personal finance assistant</Text>
                    </View>

                    <View style={styles.form}>
                        {mode === 'signup' && (
                            <>
                                <View style={styles.otpIconWrap}>
                                    <Feather name="user-plus" size={32} color="#2979FF" />
                                </View>
                                <Text style={styles.formTitle}>Create Account</Text>
                                <Text style={styles.formSub}>Join Leger securely via Supabase.</Text>

                                <View style={{ flexDirection: 'row', gap: 12 }}>
                                    <View style={{ flex: 1 }}>
                                        <Field label="First Name" value={firstName} onChange={setFirstName} placeholder="Jane" theme={theme} />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Field label="Last Name" value={lastName} onChange={setLastName} placeholder="Smith" theme={theme} />
                                    </View>
                                </View>
                                
                                <Field label="Phone Number (Optional)" value={phone} onChange={(val) => setPhone(formatPhoneNumber(val))} placeholder="xxx-xxx-xxxx" keyboardType="phone-pad" theme={theme} maxLength={12} />

                                <Field label="Date of Birth" value={dateOfBirth} onChange={setDateOfBirth} placeholder="MM/DD/YYYY" keyboardType="numbers-and-punctuation" theme={theme} />
                            </>
                        )}

                        {mode === 'login' && (
                            <>
                                <View style={styles.otpIconWrap}>
                                    <Feather name="log-in" size={32} color="#2979FF" />
                                </View>
                                <Text style={styles.formTitle}>Welcome Back</Text>
                                <Text style={styles.formSub}>Log in to access your synced finances.</Text>
                            </>
                        )}

                        <Field label="Email" value={email} onChange={setEmail} placeholder="jane@example.com" keyboardType="email-address" autoCapitalize="none" theme={theme} />
                        <Field label="Password" value={password} onChange={setPassword} placeholder="••••••••" secureTextEntry theme={theme} />

                        <TouchableOpacity style={[styles.primaryBtn, isLoading && { opacity: 0.6 }]} onPress={handleAuth} disabled={isLoading}>
                            {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>{mode === 'signup' ? 'Create Account' : 'Log In'}</Text>}
                        </TouchableOpacity>

                        <View style={styles.resendRow}>
                            <Text style={styles.resendLabel}>{mode === 'login' ? 'New here? ' : 'Already have an account? '}</Text>
                            <TouchableOpacity onPress={() => { setMode(mode === 'login' ? 'signup' : 'login'); }}>
                                <Text style={styles.resendLink}>{mode === 'login' ? 'Sign up' : 'Log in'}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const getStyles = (theme: AppTheme) => StyleSheet.create({
    safe: { flex: 1, backgroundColor: theme.colors.background },
    scroll: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 48, paddingBottom: 40 },
    logoArea: { alignItems: 'center', marginBottom: 36 },
    logoText: { fontSize: 36, fontWeight: '800', letterSpacing: 2, color: theme.colors.textPrimary },
    tagline: { ...theme.typography.subhead, color: theme.colors.textSecondary, marginTop: 6 },
    form: { backgroundColor: theme.colors.surface, borderRadius: 20, padding: 24, ...theme.shadows.md },
    formTitle: { ...theme.typography.title2, color: theme.colors.textPrimary, fontWeight: '700', marginBottom: 6 },
    formSub: { ...theme.typography.subhead, color: theme.colors.textSecondary, marginBottom: 24, lineHeight: 20 },
    primaryBtn: { backgroundColor: '#2979FF', borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 8 },
    primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
    otpIconWrap: {
        width: 64, height: 64, borderRadius: 32,
        backgroundColor: 'rgba(41,121,255,0.12)',
        alignItems: 'center', justifyContent: 'center',
        alignSelf: 'center', marginBottom: 16,
    },
    resendRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
    resendLabel: { ...theme.typography.subhead, color: theme.colors.textSecondary },
    resendLink: { ...theme.typography.subhead, color: '#2979FF', fontWeight: '600' },
});

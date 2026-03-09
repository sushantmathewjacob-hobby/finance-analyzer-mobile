import React, { useState, useRef, useEffect } from 'react';
import {
    View, Text, TextInput, TouchableOpacity, StyleSheet,
    KeyboardAvoidingView, Platform, ScrollView, Alert, Linking, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import { useUser, UserProfile } from '../context/UserContext';
import { useAppTheme, AppTheme } from '../styles/theme';

const STORAGE_KEY = 'leger_user_profile';

// ── OTP ────────────────────────────────────────────────────────────────────
function generateOTP(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
}



// ── Step dots ──────────────────────────────────────────────────────────────
function Steps({ current, total }: { current: number; total: number }) {
    return (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 28 }}>
            {Array.from({ length: total }, (_, i) => (
                <View key={i} style={{
                    width: i + 1 === current ? 24 : 8, height: 8, borderRadius: 4,
                    backgroundColor: i + 1 <= current ? '#2979FF' : 'rgba(128,128,128,0.3)',
                }} />
            ))}
        </View>
    );
}

// ── Field ──────────────────────────────────────────────────────────────────
function Field({ label, value, onChange, placeholder, keyboardType, autoCapitalize, maxLength, theme }: {
    label: string; value: string; onChange: (v: string) => void;
    placeholder: string; keyboardType?: any; autoCapitalize?: any;
    maxLength?: number; theme: AppTheme;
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
                maxLength={maxLength}
                spellCheck={false}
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

// ── Validation ─────────────────────────────────────────────────────────────
function isValidEmail(e: string) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }
function isValidPhone(p: string) { return p.replace(/\D/g, '').length === 10; }
function isValidDOB(d: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
    const age = (Date.now() - new Date(d).getTime()) / (1000 * 60 * 60 * 24 * 365.25);
    return age >= 13 && age <= 120;
}

// ── Main ───────────────────────────────────────────────────────────────────
export function RegisterScreen() {
    const { saveUserProfile } = useUser();
    const theme = useAppTheme();
    const styles = getStyles(theme);

    const [mode, setMode] = useState<'signup' | 'login'>('login');

    // Sign-up state — declared before useEffect that reads `step`
    const [step, setStep] = useState<1 | 2>(1);
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [dob, setDob] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [generatedOTP, setGeneratedOTP] = useState('');
    const [enteredOTP, setEnteredOTP] = useState('');
    const [isSending, setIsSending] = useState(false);

    // Login state
    const [loginEmail, setLoginEmail] = useState('');
    const [isLoggingIn, setIsLoggingIn] = useState(false);

    // Ref for hidden OTP input — needed to force keyboard on step 2
    const otpInputRef = useRef<TextInput>(null);

    // ── Face ID auto-login on mount ────────────────────────────────────────
    useEffect(() => {
        let cancelled = false;
        async function tryFaceId() {
            try {
                const raw = await AsyncStorage.getItem(STORAGE_KEY);
                if (!raw) return;
                const faceIdRaw = await AsyncStorage.getItem('requireFaceId');
                if (faceIdRaw !== 'true') return;

                const result = await LocalAuthentication.authenticateAsync({
                    promptMessage: 'Log in to Leger',
                    fallbackLabel: 'Use email instead',
                });
                if (!cancelled && result.success) {
                    const profile: UserProfile = JSON.parse(raw);
                    await saveUserProfile(profile);
                }
            } catch { /* ignore */ }
        }
        tryFaceId();
        return () => { cancelled = true; };
    }, []);

    // ── Manual Face ID trigger ──────────────────────────────────────────────
    const handleFaceIdLogin = async () => {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (!raw) {
            Alert.alert('No Account', 'No registered account found. Please sign up first.');
            return;
        }
        const result = await LocalAuthentication.authenticateAsync({ promptMessage: 'Log in to Leger' });
        if (result.success) {
            await saveUserProfile(JSON.parse(raw));
        } else {
            Alert.alert('Authentication Failed', 'Face ID was not recognised.');
        }
    };

    // Focus OTP field as soon as step 2 renders
    useEffect(() => {
        if (step === 2) {
            const t = setTimeout(() => otpInputRef.current?.focus(), 300);
            return () => clearTimeout(t);
        }
    }, [step]);

    // Switch tabs — clear state
    const handleModeChange = (t: 'signup' | 'login') => {
        setMode(t);
        setStep(1);
        setEnteredOTP('');
        setGeneratedOTP('');
    };

    const handleDOBChange = (text: string) => {
        const digits = text.replace(/\D/g, '').slice(0, 8);
        let f = digits;
        if (digits.length > 6) f = `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`;
        else if (digits.length > 4) f = `${digits.slice(0, 4)}-${digits.slice(4, 6)}`;
        else if (digits.length > 0) f = digits;
        setDob(f);
    };

    const handlePhoneChange = (text: string) => {
        const digits = text.replace(/\D/g, '').slice(0, 10);
        let f = digits;
        if (digits.length > 6) f = `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
        else if (digits.length > 3) f = `${digits.slice(0, 3)}-${digits.slice(3)}`;
        setPhone(f);
    };

    // ── Sign Up: step 1 → send OTP ──────────────────────────────────────────
    const handleNext = () => {
        if (!firstName.trim()) return Alert.alert('Required', 'Please enter your first name.');
        if (!lastName.trim()) return Alert.alert('Required', 'Please enter your last name.');
        if (!isValidDOB(dob)) return Alert.alert('Invalid Date', 'Enter DOB as YYYY-MM-DD (must be 13+).');
        if (!isValidEmail(email)) return Alert.alert('Invalid Email', 'Please enter a valid email address.');
        if (!isValidPhone(phone)) return Alert.alert('Invalid Phone', 'Please enter a 10-digit US phone number (xxx-xxx-xxxx).');

        const otp = generateOTP();
        setGeneratedOTP(otp);
        setIsSending(true);

        const subject = encodeURIComponent('Your Leger Verification Code');
        const body = encodeURIComponent(
            `Hi ${firstName},\n\nYour Leger verification code is:\n\n${otp}\n\nDo not share this code.\n\n— The Leger team`
        );
        Linking.openURL(`mailto:${email}?subject=${subject}&body=${body}`)
            .catch(() => Alert.alert('Verification Code', `Your code is: ${otp}`))
            .finally(() => { setIsSending(false); setStep(2); });
    };

    // ── Sign Up: step 2 → verify OTP ───────────────────────────────────────
    const handleVerify = async () => {
        if (enteredOTP.trim() !== generatedOTP) {
            return Alert.alert('Incorrect Code', 'The code does not match. Please try again.');
        }
        const profile: UserProfile = {
            firstName: firstName.trim(), lastName: lastName.trim(),
            dateOfBirth: dob, email: email.trim().toLowerCase(),
            phone: phone.trim(), emailVerified: true,
            registeredAt: new Date().toISOString(),
        };
        await saveUserProfile(profile);
    };

    // ── Login ───────────────────────────────────────────────────────────────
    const handleLogin = async () => {
        if (!isValidEmail(loginEmail)) return Alert.alert('Invalid Email', 'Please enter your registered email address.');
        setIsLoggingIn(true);
        try {
            const raw = await AsyncStorage.getItem(STORAGE_KEY);
            if (!raw) {
                Alert.alert('No Account Found', 'No registered account exists on this device. Please sign up first.');
                return;
            }
            const profile: UserProfile = JSON.parse(raw);
            if (profile.email.toLowerCase() !== loginEmail.trim().toLowerCase()) {
                Alert.alert('Email Not Found', 'This email does not match any registered account on this device.');
                return;
            }
            // Email matches — restore session
            await saveUserProfile(profile);
        } catch {
            Alert.alert('Error', 'Something went wrong. Please try again.');
        } finally {
            setIsLoggingIn(false);
        }
    };

    return (
        <SafeAreaView style={styles.safe}>
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
                <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

                    {/* Branding */}
                    <View style={styles.logoArea}>
                        <Text style={styles.logoText}>Leger</Text>
                        <Text style={styles.tagline}>Your personal finance assistant</Text>
                    </View>

                    {/* ── SIGN UP ── */}
                    {mode === 'signup' && (
                        <>
                            <Steps current={step} total={2} />
                            <View style={styles.form}>
                                {step === 1 ? (
                                    <>
                                        <Text style={styles.formTitle}>Create your account</Text>
                                        <Text style={styles.formSub}>We need a few details to get you set up.</Text>

                                        <View style={{ flexDirection: 'row', gap: 12 }}>
                                            <View style={{ flex: 1 }}>
                                                <Field label="First Name" value={firstName} onChange={setFirstName} placeholder="Jane" theme={theme} />
                                            </View>
                                            <View style={{ flex: 1 }}>
                                                <Field label="Last Name" value={lastName} onChange={setLastName} placeholder="Smith" theme={theme} />
                                            </View>
                                        </View>
                                        <Field label="Date of Birth" value={dob} onChange={handleDOBChange} placeholder="YYYY-MM-DD" keyboardType="numeric" autoCapitalize="none" maxLength={10} theme={theme} />
                                        <Field label="Email" value={email} onChange={setEmail} placeholder="jane@example.com" keyboardType="email-address" autoCapitalize="none" theme={theme} />
                                        <Field label="Phone" value={phone} onChange={handlePhoneChange} placeholder="xxx-xxx-xxxx" keyboardType="phone-pad" autoCapitalize="none" theme={theme} />

                                        <TouchableOpacity style={[styles.primaryBtn, isSending && { opacity: 0.6 }]} onPress={handleNext} disabled={isSending}>
                                            {isSending ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Send verification code →</Text>}
                                        </TouchableOpacity>
                                    </>
                                ) : (
                                    <>
                                        <View style={styles.otpIconWrap}>
                                            <Feather name="mail" size={32} color="#2979FF" />
                                        </View>
                                        <Text style={styles.formTitle}>Check your email</Text>
                                        <Text style={styles.formSub}>
                                            We've opened your mail app with a 6-digit code for{'\n'}
                                            <Text style={{ color: '#2979FF', fontWeight: '600' }}>{email}</Text>
                                        </Text>

                                        <TouchableOpacity activeOpacity={1} onPress={() => otpInputRef.current?.focus()}>
                                            <View style={styles.otpRow}>
                                                {[0, 1, 2, 3, 4, 5].map(i => (
                                                    <View key={i} style={[styles.otpBox, !!enteredOTP[i] && styles.otpBoxFilled]}>
                                                        <Text style={styles.otpDigit}>{enteredOTP[i] ?? ''}</Text>
                                                    </View>
                                                ))}
                                            </View>
                                        </TouchableOpacity>

                                        <TextInput
                                            ref={otpInputRef}
                                            style={styles.hiddenInput}
                                            value={enteredOTP}
                                            onChangeText={t => setEnteredOTP(t.replace(/\D/g, '').slice(0, 6))}
                                            keyboardType="number-pad"
                                            maxLength={6}
                                            caretHidden
                                            autoCorrect={false}
                                        />

                                        <TouchableOpacity style={[styles.primaryBtn, enteredOTP.length !== 6 && { opacity: 0.5 }]} onPress={handleVerify} disabled={enteredOTP.length !== 6}>
                                            <Text style={styles.primaryBtnText}>Verify & Continue</Text>
                                        </TouchableOpacity>

                                        <View style={styles.resendRow}>
                                            <Text style={styles.resendLabel}>Didn't get it? </Text>
                                            <TouchableOpacity onPress={() => { setEnteredOTP(''); handleNext(); }}>
                                                <Text style={styles.resendLink}>Resend code</Text>
                                            </TouchableOpacity>
                                        </View>

                                        <TouchableOpacity style={styles.backBtn} onPress={() => setStep(1)}>
                                            <Feather name="arrow-left" size={16} color={theme.colors.textSecondary} />
                                            <Text style={styles.backBtnText}>Back</Text>
                                        </TouchableOpacity>
                                    </>
                                )}
                            </View>
                        </>
                    )}

                    {/* ── LOG IN ── */}
                    {mode === 'login' && (
                        <View style={styles.form}>
                            <View style={styles.otpIconWrap}>
                                <Feather name="user" size={32} color="#2979FF" />
                            </View>
                            <Text style={styles.formTitle}>Welcome back</Text>
                            <Text style={styles.formSub}>Enter the email you registered with to access your account.</Text>

                            <Field
                                label="Registered Email"
                                value={loginEmail}
                                onChange={setLoginEmail}
                                placeholder="jane@example.com"
                                keyboardType="email-address"
                                autoCapitalize="none"
                                theme={theme}
                            />

                            <TouchableOpacity style={[styles.primaryBtn, isLoggingIn && { opacity: 0.6 }]} onPress={handleLogin} disabled={isLoggingIn}>
                                {isLoggingIn ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Log In →</Text>}
                            </TouchableOpacity>

                            {/* Face ID alternative */}
                            <TouchableOpacity
                                style={styles.faceIdBtn}
                                onPress={handleFaceIdLogin}
                            >
                                <Feather name="smartphone" size={18} color="#2979FF" />
                                <Text style={styles.faceIdBtnText}>Use Face ID</Text>
                            </TouchableOpacity>

                            <View style={[styles.resendRow, { marginTop: 20 }]}>
                                <Text style={styles.resendLabel}>New here? </Text>
                                <TouchableOpacity onPress={() => handleModeChange('signup')}>
                                    <Text style={styles.resendLink}>Create an account</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}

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
    otpRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginBottom: 8 },
    otpBox: {
        width: 46, height: 56, borderRadius: 12, borderWidth: 1.5,
        borderColor: theme.colors.border, backgroundColor: theme.colors.background,
        alignItems: 'center', justifyContent: 'center',
    },
    otpBoxFilled: { borderColor: '#2979FF', backgroundColor: 'rgba(41,121,255,0.08)' },
    otpDigit: { fontSize: 22, fontWeight: '700', color: theme.colors.textPrimary },
    hiddenInput: { position: 'absolute', opacity: 0, width: '100%', height: 56 },
    resendRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 16 },
    resendLabel: { ...theme.typography.subhead, color: theme.colors.textSecondary },
    resendLink: { ...theme.typography.subhead, color: '#2979FF', fontWeight: '600' },
    backBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 16, gap: 6 },
    backBtnText: { ...theme.typography.subhead, color: theme.colors.textSecondary },
    faceIdBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: 8, paddingVertical: 14, marginTop: 12,
        borderRadius: 14, borderWidth: 1.5, borderColor: '#2979FF',
    },
    faceIdBtnText: { ...theme.typography.body, color: '#2979FF', fontWeight: '600' },
});

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Switch, TextInput, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { useFinance } from '../../context/FinanceContext';
import { useUser } from '../../context/UserContext';
import { SAMPLE_CSV } from '../../utils/testData';
import { useAppTheme, AppTheme } from '../../styles/theme';

interface SettingsModalProps {
    visible: boolean;
    onClose: () => void;
}

export function SettingsModal({ visible, onClose }: SettingsModalProps) {
    const { loadFiles, clearData, requireFaceId, setRequireFaceId, months, darkMode, setDarkMode, isDemoMode, setIsDemoMode } = useFinance();
    const { userProfile, logout, updateProfile } = useUser();
    const theme = useAppTheme(darkMode === 'on' ? 'dark' : undefined);
    const styles = getStyles(theme);
    const insets = useSafeAreaInsets();
    const [isParsing, setIsParsing] = useState(false);
    
    // Profile Editing State
    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [isSavingProfile, setIsSavingProfile] = useState(false);
    const [editForm, setEditForm] = useState({
        firstName: '',
        lastName: '',
        phone: '',
        dateOfBirth: ''
    });

    const formatPhoneNumber = (val: string) => {
        if (!val) return val;
        const p = val.replace(/[^\d]/g, '');
        if (p.length < 4) return p;
        if (p.length < 7) return `${p.slice(0, 3)}-${p.slice(3)}`;
        return `${p.slice(0, 3)}-${p.slice(3, 6)}-${p.slice(6, 10)}`;
    };

    useEffect(() => {
        if (userProfile && visible && !isEditingProfile) {
            setEditForm({
                firstName: userProfile.firstName || '',
                lastName: userProfile.lastName || '',
                phone: userProfile.phone || '',
                dateOfBirth: userProfile.dateOfBirth || ''
            });
        }
    }, [userProfile, visible, isEditingProfile]);

    const handleSaveProfile = async () => {
        setIsSavingProfile(true);
        try {
            await updateProfile({
                firstName: editForm.firstName.trim(),
                lastName: editForm.lastName.trim(),
                phone: editForm.phone.trim(),
                dateOfBirth: editForm.dateOfBirth.trim()
            });
            setIsEditingProfile(false);
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to update profile.');
        } finally {
            setIsSavingProfile(false);
        }
    };

    const handleLoadDemoData = async () => {
        setIsParsing(true);
        try {
            await clearData(); // Reset first, then load fresh demo data
            await loadFiles([{ name: 'demo_data.csv', rawText: SAMPLE_CSV }], 'card');
            setIsDemoMode(true);
            onClose();
        } catch (err) {
            console.error('Demo load error:', err);
        } finally {
            setIsParsing(false);
        }
    };

    const handleReset = async () => {
        await clearData();
        onClose();
    };

    const handleExport = async () => {
        try {
            if (months.length === 0) {
                Alert.alert('No Data', 'There are no transactions to export.');
                return;
            }
            const headers = 'Date,Description,Amount,Category\n';
            const rows = months
                .flatMap(m => m.transactions)
                .map(t => `${t.date},"${t.description.replace(/"/g, '""')}",${t.amount},${t.category}`)
                .join('\n');
            const csv = headers + rows;
            const baseDir = FileSystem.cacheDirectory ?? '';
            const fileUri = baseDir + 'leger_export.csv';
            await FileSystem.writeAsStringAsync(fileUri, csv, { encoding: 'utf8' as any });
            await Sharing.shareAsync(fileUri, { mimeType: 'text/csv', dialogTitle: 'Export Transactions' });
        } catch (err) {
            console.error('Export error', err);
        }
    };

    return (
        <Modal animationType="slide" transparent={false} visible={visible} onRequestClose={onClose}>
            <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
                <LinearGradient
                    colors={['#02341D', '#07824B', theme.colors.background, theme.colors.background]}
                    locations={[0, 0.15, 0.4, 1]}
                    style={StyleSheet.absoluteFillObject}
                />
                <View style={[styles.container, { paddingTop: insets.top || 59, paddingBottom: insets.bottom || 34 }]}>
                    {/* Header */}
                    <View style={styles.header}>
                        <TouchableOpacity onPress={onClose} hitSlop={{ top: 25, bottom: 25, left: 25, right: 25 }} style={{ padding: 4 }}>
                            <Feather name="x" size={28} color="#FFFFFF" />
                        </TouchableOpacity>
                        <Text style={styles.headerTitle}>Settings</Text>
                        <View style={{ width: 36 }} />
                    </View>

                <ScrollView style={styles.scrollContent} contentContainerStyle={styles.scrollInner}>

                    {/* Account — unified profile + settings */}
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingRight: 16 }}>
                        <SectionLabel title="Account" theme={theme} />
                        {userProfile && (
                            <TouchableOpacity onPress={() => isEditingProfile ? handleSaveProfile() : setIsEditingProfile(true)} disabled={isSavingProfile} style={{ marginTop: 16 }}>
                                {isSavingProfile ? (
                                    <ActivityIndicator size="small" color="#34C759" />
                                ) : (
                                    <Text style={{ ...theme.typography.subhead, color: isEditingProfile ? theme.colors.danger : '#34C759', fontWeight: '600' }}>
                                        {isEditingProfile ? 'Save' : 'Edit'}
                                    </Text>
                                )}
                            </TouchableOpacity>
                        )}
                    </View>
                    <View style={styles.card}>

                        {userProfile && (
                            <>
                                {isEditingProfile ? (
                                    <>
                                        <InputRow label="First Name" value={editForm.firstName} onChangeText={t => setEditForm(prev => ({...prev, firstName: t}))} theme={theme} autoCapitalize="words" />
                                        <Divider theme={theme} />
                                        <InputRow label="Last Name" value={editForm.lastName} onChangeText={t => setEditForm(prev => ({...prev, lastName: t}))} theme={theme} autoCapitalize="words" />
                                        <Divider theme={theme} />
                                        <InputRow label="Phone" value={editForm.phone} onChangeText={t => setEditForm(prev => ({...prev, phone: formatPhoneNumber(t)}))} theme={theme} keyboardType="phone-pad" maxLength={12} />
                                        <Divider theme={theme} />
                                        <InputRow label="DOB" value={editForm.dateOfBirth} onChangeText={t => setEditForm(prev => ({...prev, dateOfBirth: t}))} theme={theme} keyboardType="numbers-and-punctuation" />
                                        <Divider theme={theme} />
                                    </>
                                ) : (
                                    <>
                                        <View style={{ alignItems: 'center', paddingVertical: 20 }}>
                                            <View style={{
                                                width: 64, height: 64, borderRadius: 32,
                                                backgroundColor: '#34C759', alignItems: 'center', justifyContent: 'center', marginBottom: 10,
                                            }}>
                                                <Text style={{ fontSize: 24, fontWeight: '700', color: '#fff' }}>
                                                    {userProfile.firstName[0]}{userProfile.lastName[0]}
                                                </Text>
                                            </View>
                                            <Text style={{ ...theme.typography.title2, color: theme.colors.textPrimary, fontWeight: '700' }}>
                                                {userProfile.firstName} {userProfile.lastName}
                                            </Text>
                                        </View>
                                        <Divider theme={theme} />
                                        <Row label="Email" valueText={userProfile.email} theme={theme} />
                                        <Divider theme={theme} />
                                        <Row label="Phone" valueText={userProfile.phone || '—'} theme={theme} />
                                        <Divider theme={theme} />
                                        <Row label="DOB" valueText={userProfile.dateOfBirth || '—'} theme={theme} />
                                        <Divider theme={theme} />
                                    </>
                                )}
                            </>
                        )}

                        {/* Security & data */}
                        <Row
                            label="Require Face ID"
                            hasSwitch
                            value={requireFaceId}
                            onToggle={(v: boolean) => setRequireFaceId(v)}
                            theme={theme}
                        />
                        <Divider theme={theme} />
                        <Row
                            label="Dark Mode"
                            hasSwitch
                            value={darkMode === 'on'}
                            onToggle={(v: boolean) => setDarkMode(v ? 'on' : 'automatic')}
                            theme={theme}
                        />
                        <Divider theme={theme} />
                        <Row label="Demo mode" onPress={handleLoadDemoData} isLink theme={theme} />
                        <Divider theme={theme} />
                        <Row label="Reset" onPress={handleReset} isLink theme={theme} />
                        <Divider theme={theme} />
                        <Row label="Export" onPress={handleExport} isLink theme={theme} />
                        {userProfile && (
                            <>
                                <Divider theme={theme} />
                                <Row
                                    label="Log Out"
                                    isLink
                                    onPress={() =>
                                        Alert.alert(
                                            'Log Out',
                                            `Log out of ${userProfile.firstName}'s account? You can log back in with your email or Face ID.`,
                                            [
                                                { text: 'Cancel', style: 'cancel' },
                                                { text: 'Log Out', style: 'destructive', onPress: () => { onClose(); logout(); } },
                                            ]
                                        )
                                    }
                                    theme={theme}
                                    labelStyle={{ color: '#FF5252' }}
                                />
                            </>
                        )}
                    </View>

                    <View style={{ height: 60 }} />
                </ScrollView>
            </View>
            </View>
        </Modal>
    );
}

function SectionLabel({ title, theme }: { title: string; theme: AppTheme }) {
    return (
        <Text style={{
            ...theme.typography.subhead,
            color: '#34C759',
            fontWeight: '600',
            marginLeft: 16,
            marginTop: 24,
            marginBottom: 8,
        }}>
            {title}
        </Text>
    );
}

function Divider({ theme }: { theme: AppTheme }) {
    return <View style={{ height: 1, backgroundColor: theme.colors.border, marginLeft: 16 }} />;
}

function InputRow({ 
    label, 
    value, 
    onChangeText, 
    theme, 
    autoCapitalize = 'none', 
    keyboardType = 'default',
    maxLength
}: { 
    label: string; 
    value: string; 
    onChangeText: (v: string) => void; 
    theme: AppTheme; 
    autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
    keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad' | 'number-pad' | 'decimal-pad' | 'numbers-and-punctuation';
    maxLength?: number;
}) {
    return (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16 }}>
            <Text style={{ ...theme.typography.body, color: theme.colors.textPrimary, marginRight: 16 }}>
                {label}
            </Text>
            <TextInput
                value={value}
                onChangeText={onChangeText}
                placeholder=""
                placeholderTextColor={theme.colors.textMuted}
                style={{ ...theme.typography.subhead, color: theme.colors.textSecondary, flex: 1, textAlign: 'right' }}
                autoCapitalize={autoCapitalize}
                keyboardType={keyboardType}
                maxLength={maxLength}
            />
        </View>
    );
}

function Row({ label, valueText, isLink, hasSwitch, value, onToggle, onPress, labelStyle, theme }: any) {
    const content = (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16 }}>
            <Text style={{ ...theme.typography.body, color: theme.colors.textPrimary, ...labelStyle }}>
                {label}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {valueText && (
                    <Text style={{ ...theme.typography.subhead, color: theme.colors.textSecondary, marginRight: isLink ? 8 : 0 }}>
                        {valueText}
                    </Text>
                )}
                {hasSwitch && <Switch value={value} onValueChange={onToggle} />}
                {isLink && <Feather name="chevron-right" size={20} color={theme.colors.textSecondary} />}
            </View>
        </View>
    );

    if (onPress || isLink) {
        return <TouchableOpacity onPress={onPress} activeOpacity={0.7}>{content}</TouchableOpacity>;
    }
    return content;
}

const getStyles = (theme: AppTheme) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'transparent',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 24,
        backgroundColor: 'transparent',
    },
    headerTitle: {
        ...theme.typography.title1,
        fontFamily: 'Helvetica',
        fontWeight: '800',
        fontSize: 28,
        letterSpacing: -0.5,
        color: '#FFFFFF',
    },
    scrollContent: {
        flex: 1,
    },
    scrollInner: {
        paddingBottom: 40,
        paddingHorizontal: 16,
    },
    card: {
        backgroundColor: theme.colors.surface,
        borderRadius: 16,
        overflow: 'hidden',
    },
    segmentedPicker: {
        flexDirection: 'row',
        backgroundColor: theme.colors.background,
        borderRadius: 8,
        padding: 2,
        borderWidth: 1,
        borderColor: theme.colors.border,
    },
    segment: {
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 6,
    },
    segmentActive: {
        backgroundColor: '#2979FF',
    },
    segmentText: {
        ...theme.typography.footnote,
        color: theme.colors.textSecondary,
        fontWeight: '500',
    },
    segmentTextActive: {
        color: '#FFFFFF',
        fontWeight: '600',
    },
});

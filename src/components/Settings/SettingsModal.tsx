import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Switch, TextInput, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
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
    const { userProfile, logout } = useUser();
    const theme = useAppTheme(darkMode === 'on' ? 'dark' : undefined);
    const styles = getStyles(theme);
    const [isParsing, setIsParsing] = useState(false);
    const [email, setEmail] = useState('');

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
            <View style={styles.container}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                        <Feather name="x" size={24} color={theme.colors.textPrimary} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Settings</Text>
                    <View style={{ width: 24 }} />
                </View>

                <ScrollView style={styles.scrollContent} contentContainerStyle={styles.scrollInner}>

                    {/* Account — unified profile + settings */}
                    <SectionLabel title="Account" theme={theme} />
                    <View style={styles.card}>

                        {/* Avatar + name header */}
                        {userProfile && (
                            <>
                                <View style={{ alignItems: 'center', paddingVertical: 20 }}>
                                    <View style={{
                                        width: 64, height: 64, borderRadius: 32,
                                        backgroundColor: '#2979FF', alignItems: 'center', justifyContent: 'center', marginBottom: 10,
                                    }}>
                                        <Text style={{ fontSize: 24, fontWeight: '700', color: '#fff' }}>
                                            {userProfile.firstName[0]}{userProfile.lastName[0]}
                                        </Text>
                                    </View>
                                    <Text style={{ ...theme.typography.title2, color: theme.colors.textPrimary, fontWeight: '700' }}>
                                        {userProfile.firstName} {userProfile.lastName}
                                    </Text>
                                    {userProfile.emailVerified && (
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
                                            <Feather name="check-circle" size={13} color="#4CAF50" />
                                            <Text style={{ ...theme.typography.caption1, color: '#4CAF50' }}>Email verified</Text>
                                        </View>
                                    )}
                                </View>
                                <Divider theme={theme} />
                            </>
                        )}

                        {/* Profile fields — read-only, pre-filled from registration */}
                        <Row label="Email" valueText={userProfile?.email ?? email} theme={theme} />
                        <Divider theme={theme} />
                        <Row label="Phone" valueText={userProfile?.phone ?? '—'} theme={theme} />
                        <Divider theme={theme} />
                        <Row label="Date of Birth" valueText={userProfile?.dateOfBirth ?? '—'} theme={theme} />
                        <Divider theme={theme} />

                        {/* Security & data */}
                        <Row
                            label="Require Face ID"
                            hasSwitch
                            value={requireFaceId}
                            onToggle={(v: boolean) => setRequireFaceId(v)}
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
        </Modal>
    );
}

function SectionLabel({ title, theme }: { title: string; theme: AppTheme }) {
    return (
        <Text style={{
            ...theme.typography.subhead,
            color: '#64B5F6',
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

function InputRow({ label, value, onChangeText, theme }: { label: string; value: string; onChangeText: (v: string) => void; theme: AppTheme }) {
    return (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16 }}>
            <Text style={{ ...theme.typography.body, color: theme.colors.textPrimary, marginRight: 16 }}>
                {label}
            </Text>
            <TextInput
                value={value}
                onChangeText={onChangeText}
                placeholder="your@email.com"
                placeholderTextColor={theme.colors.textMuted}
                style={{ ...theme.typography.subhead, color: theme.colors.textSecondary, flex: 1, textAlign: 'right' }}
                autoCapitalize="none"
                keyboardType="email-address"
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
        backgroundColor: theme.colors.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingTop: 60,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.border,
        backgroundColor: theme.colors.background,
    },
    headerTitle: {
        ...theme.typography.headline,
        color: theme.colors.textPrimary,
        fontWeight: '600',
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

import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useFinance } from '../../context/FinanceContext';
import { useAppTheme, AppTheme } from '../../styles/theme';

export function MonthSelector() {
    const { months, selectedMonthKey, setSelectedMonthKey, darkMode } = useFinance();
    const theme = useAppTheme(darkMode === 'on' ? 'dark' : undefined);
    const styles = getStyles(theme);
    const scrollRef = useRef<ScrollView>(null);

    // Filter out YTD from horizontal list if necessary? No, include it just like Web
    if (months.length === 0) return null;

    useEffect(() => {
        // Simple auto-scroll trick to end if the list is mounted, since latest months are usually append
        setTimeout(() => {
            scrollRef.current?.scrollToEnd({ animated: false });
        }, 100);
    }, [months.length]);

    return (
        <View style={styles.container}>
            <ScrollView
                ref={scrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <View style={styles.pillsContainer}>
                    {months.map((m) => {
                        const isActive = m.monthKey === selectedMonthKey;
                        return (
                            <TouchableOpacity
                                key={m.monthKey}
                                style={[styles.pill, isActive && styles.pillActive]}
                                onPress={() => setSelectedMonthKey(m.monthKey)}
                            >
                                <Text style={[styles.pillText, isActive && styles.pillTextActive]}>
                                    {m.displayLabel}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </ScrollView>
        </View>
    );
}

const getStyles = (theme: AppTheme) => StyleSheet.create({
    container: {
        width: '100%',
    },
    scrollContent: {
        paddingHorizontal: theme.spacing.lg,
    },
    pillsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.colors.surface,
        borderRadius: 999,
        padding: 4,
        ...theme.shadows.sm,
        borderWidth: 1,
        borderColor: theme.colors.border,
    },
    pill: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 999,
    },
    pillActive: {
        backgroundColor: theme.colors.surfaceHover,
    },
    pillText: {
        ...theme.typography.subhead,
        color: theme.colors.textSecondary,
        fontWeight: '600',
    },
    pillTextActive: {
        color: theme.colors.textPrimary,
    }
});

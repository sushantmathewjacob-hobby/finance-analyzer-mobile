import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useFinance, Timeframe } from '../../context/FinanceContext';
import { useAppTheme, AppTheme } from '../../styles/theme';

const TIMEFRAMES: Timeframe[] = ['4W', '3M', '1Y', 'MTD', 'YTD'];

export function MonthSelector() {
    const { months, darkMode, selectedTimeframe, setSelectedTimeframe } = useFinance();
    const theme = useAppTheme(darkMode === 'on' ? 'dark' : undefined);
    const styles = getStyles(theme);

    if (months.length === 0) return null;

    return (
        <View style={styles.container}>
            <View style={styles.pillsContainer}>
                {TIMEFRAMES.map((tf) => {
                    const isActive = tf === selectedTimeframe;
                    return (
                        <TouchableOpacity
                            key={tf}
                            style={[styles.pill, isActive && styles.pillActive]}
                            onPress={() => setSelectedTimeframe(tf)}
                        >
                            <Text style={[styles.pillText, isActive && styles.pillTextActive]}>
                                {tf}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
    );
}

const getStyles = (theme: AppTheme) => StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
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

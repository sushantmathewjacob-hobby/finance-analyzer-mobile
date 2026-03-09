import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import type { CategorySummary } from '../../types';
import { useAppTheme, AppTheme } from '../../styles/theme';
import { useFinance } from '../../context/FinanceContext';

interface Props {
    categories: CategorySummary[];
    selectedCategory: string | null;
    onSelectCategory: (category: string) => void;
}

const formatCurrency = (value: number) =>
    `$${Math.round(value).toLocaleString()}`;

export function CategoryBarChart({ categories, selectedCategory, onSelectCategory }: Props) {
    const { darkMode } = useFinance();
    const theme = useAppTheme(darkMode === 'on' ? 'dark' : undefined);
    const styles = getStyles(theme);
    if (categories.length === 0) {
        return (
            <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No spending data for this month.</Text>
            </View>
        );
    }

    const maxSpend = Math.max(...categories.map(c => c.totalSpend));

    return (
        <View style={styles.container}>
            <View style={styles.chartArea}>
                {categories.map((item, index) => {
                    const isSelected = selectedCategory === item.category;
                    const isFaded = selectedCategory && !isSelected;
                    const percentage = Math.max((item.totalSpend / maxSpend) * 100, 5);

                    return (
                        <TouchableOpacity
                            key={index}
                            style={[
                                styles.categoryPill,
                                isFaded && styles.fadedPill
                            ]}
                            onPress={() => onSelectCategory(item.category)}
                            activeOpacity={0.7}
                        >
                            {/* Proportional Color Tint Background Overlay */}
                            <View
                                style={{
                                    position: 'absolute',
                                    left: 0,
                                    top: 0,
                                    bottom: 0,
                                    width: `${percentage}%`,
                                    backgroundColor: item.color,
                                    opacity: 0.15
                                }}
                            />

                            {/* Content */}
                            <View style={styles.pillLeft}>
                                <View style={[styles.dot, { backgroundColor: item.color }]} />
                                <Text style={[styles.categoryName, { color: item.color }]}>
                                    {item.category}
                                </Text>
                            </View>
                            <Text style={styles.amountText}>
                                {formatCurrency(item.totalSpend)}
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
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radii.xl,
        padding: theme.spacing.lg,
        ...theme.shadows.sm,
        marginBottom: theme.spacing.lg,
    },
    emptyContainer: {
        padding: theme.spacing.xl,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyText: {
        ...theme.typography.subhead,
        color: theme.colors.textSecondary,
    },
    title: {
        ...theme.typography.title2,
        marginBottom: theme.spacing.lg,
    },
    chartArea: {
        gap: theme.spacing.sm,
    },
    categoryPill: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: 14,
        overflow: 'hidden',
        position: 'relative',
    },
    pillLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    dot: {
        width: 10,
        height: 10,
        borderRadius: 5,
    },
    categoryName: {
        ...theme.typography.subhead,
        fontWeight: '600',
        fontSize: 15,
    },
    amountText: {
        ...theme.typography.subhead,
        color: theme.colors.textPrimary,
        fontWeight: '600',
        fontSize: 15,
    },
    fadedPill: {
        opacity: 0.4,
    }
});

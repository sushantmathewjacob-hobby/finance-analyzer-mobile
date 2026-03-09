import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import { PolarChart, Pie } from 'victory-native';
import type { CategorySummary } from '../../types';
import { useAppTheme, AppTheme } from '../../styles/theme';

interface Props {
    categories: CategorySummary[];
    selectedCategory: string | null;
    onSelectCategory: (category: string) => void;
}

const currencyFmt = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
});

export function CategoryPieChart({ categories, selectedCategory, onSelectCategory }: Props) {
    const theme = useAppTheme();
    const styles = getStyles(theme);
    const data = useMemo(() => {
        const sorted = [...categories].sort((a, b) => b.totalSpend - a.totalSpend).filter(c => c.totalSpend > 0);

        if (sorted.length <= 5) {
            return sorted;
        }

        const top5 = sorted.slice(0, 5);
        const others = sorted.slice(5);

        const otherSpend = others.reduce((sum, c) => sum + c.totalSpend, 0);
        const otherCount = others.reduce((sum, c) => sum + c.transactionCount, 0);

        if (otherSpend > 0) {
            top5.push({
                category: 'Other',
                totalSpend: otherSpend,
                color: '#9E9E9E',
                transactionCount: otherCount
            } as CategorySummary);
        }

        return top5;
    }, [categories]);

    if (data.length === 0) return null;

    const chartData = data.map(item => ({
        category: item.category,
        totalSpend: item.totalSpend,
        color: item.color
    })) as any[];

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Spending by Category</Text>

            <View style={styles.chartWrapper}>
                <View style={styles.chartContainer}>
                    <PolarChart
                        data={chartData}
                        colorKey={"color"}
                        valueKey={"totalSpend"}
                        labelKey={"category"}
                    >
                        <Pie.Chart innerRadius={40}>
                            {() => <Pie.Slice />}
                        </Pie.Chart>
                    </PolarChart>
                </View>

                <View style={styles.legendContainer}>
                    {data.map((item, index) => (
                        <TouchableOpacity
                            key={index}
                            style={[
                                styles.legendItem,
                                selectedCategory && selectedCategory !== item.category && { opacity: 0.3 }
                            ]}
                            onPress={() => onSelectCategory(item.category)}
                        >
                            <View style={[styles.legendColor, { backgroundColor: item.color }]} />
                            <View style={styles.legendTextContainer}>
                                <Text style={styles.legendLabel} numberOfLines={1}>{item.category}</Text>
                                <Text style={styles.legendValue}>{currencyFmt.format(item.totalSpend)}</Text>
                            </View>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>
        </View>
    );
}

const getStyles = (theme: AppTheme) => StyleSheet.create({
    container: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radii.xl,
        padding: theme.spacing.lg,
        marginBottom: theme.spacing.lg,
        ...theme.shadows.sm,
    },
    title: {
        ...theme.typography.title2,
        alignSelf: 'flex-start',
        marginBottom: theme.spacing.lg,
    },
    chartWrapper: {
        flexDirection: 'column',
        alignItems: 'center',
    },
    chartContainer: {
        width: 240,
        height: 240,
        marginBottom: 24,
    },
    legendContainer: {
        width: '100%',
        gap: 12,
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 4,
    },
    legendColor: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginRight: 12,
    },
    legendTextContainer: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    legendLabel: {
        fontSize: 15,
        color: theme.colors.textPrimary,
        fontWeight: '500',
        flex: 1,
    },
    legendValue: {
        fontSize: 15,
        color: theme.colors.textPrimary,
        fontWeight: '600',
        marginLeft: 8,
    }
});

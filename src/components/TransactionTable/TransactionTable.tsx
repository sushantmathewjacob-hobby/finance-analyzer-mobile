import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActionSheetIOS, Alert } from 'react-native';
import type { CategorizedTransaction } from '../../types';
import { UNCATEGORIZED_COLOR, CATEGORY_RULES } from '../../constants/categories';
import { CategoryIcon } from '../CategoryIcon/CategoryIcon';
import { useAppTheme, AppTheme } from '../../styles/theme';
import { useFinance } from '../../context/FinanceContext';

interface Props {
    transactions: CategorizedTransaction[];
}

export function TransactionTable({ transactions }: Props) {
    const { updateCategory, darkMode } = useFinance();
    const theme = useAppTheme(darkMode === 'on' ? 'dark' : undefined);
    const styles = getStyles(theme);

    if (!transactions || transactions.length === 0) return null;

    const handleRowPress = (item: CategorizedTransaction) => {
        const categories = CATEGORY_RULES.map(r => r.category);
        const options = ['Cancel', ...categories];

        ActionSheetIOS.showActionSheetWithOptions(
            {
                options,
                cancelButtonIndex: 0,
                title: 'Recategorize Transaction',
                message: `Update category for: ${item.description}`
            },
            (buttonIndex) => {
                if (buttonIndex === 0) return; // Cancel
                const newCategory = options[buttonIndex];
                if (newCategory === item.category) return;

                Alert.alert(
                    'Update Category',
                    `Apply "${newCategory}" to all future transactions matching this description?`,
                    [
                        { text: 'Just This One', onPress: () => updateCategory(item.id, newCategory, false) },
                        { text: 'Update All matching', onPress: () => updateCategory(item.id, newCategory, true) }
                    ]
                );
            }
        );
    };

    const renderItem = ({ item }: { item: CategorizedTransaction }) => {
        const isNegative = item.amount < 0;
        const absAmount = Math.abs(item.amount);
        const amountStr = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(absAmount);

        const rule = CATEGORY_RULES.find(r => r.category === item.category);
        const catColor = rule ? rule.color : UNCATEGORIZED_COLOR;

        const dateStr = new Date(item.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: '2-digit' });

        return (
            <TouchableOpacity style={styles.row} onPress={() => handleRowPress(item)}>
                <View style={styles.iconContainer}>
                    <CategoryIcon category={item.category} size={36} />
                </View>
                <View style={styles.leftCol}>
                    <Text style={styles.descText} numberOfLines={1}>{item.description}</Text>
                    <Text style={styles.dateText}>{dateStr} • <Text style={{ color: catColor }}>{item.category}</Text></Text>
                </View>
                <View style={styles.rightCol}>
                    <Text style={[styles.amountText, { color: isNegative ? theme.colors.textPrimary : theme.colors.success }]}>
                        {isNegative ? '' : '+'}{amountStr}
                    </Text>
                </View>
            </TouchableOpacity>
        );
    };

    const sorted = [...transactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return (
        <View style={styles.container}>
            <View style={styles.headerRow}>
                <Text style={styles.title}>Transactions</Text>
                <Text style={styles.count}>{transactions.length} items</Text>
            </View>

            <View style={styles.rowsContainer}>
                {sorted.map((item, index) => (
                    <View key={item.id}>
                        {renderItem({ item })}
                        {index < sorted.length - 1 && <View style={styles.separator} />}
                    </View>
                ))}
            </View>
        </View>
    );
}

const getStyles = (theme: AppTheme) => StyleSheet.create({
    container: {
        backgroundColor: 'transparent',
        paddingHorizontal: 0,
        marginBottom: theme.spacing.xl,
    },
    rowsContainer: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radii.xl,
        paddingHorizontal: theme.spacing.lg,
        ...theme.shadows.sm,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        marginBottom: theme.spacing.md,
        paddingHorizontal: theme.spacing.lg,
    },
    title: {
        ...theme.typography.title2,
    },
    count: {
        ...theme.typography.subhead,
        color: theme.colors.textSecondary,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
    },
    separator: {
        height: 1,
        backgroundColor: theme.colors.border,
    },
    iconContainer: {
        marginRight: 12,
    },
    leftCol: {
        flex: 1,
        paddingRight: 10,
    },
    descText: {
        ...theme.typography.body,
        color: theme.colors.textPrimary,
        fontWeight: '500',
        marginBottom: 4,
    },
    dateText: {
        ...theme.typography.caption1,
        color: theme.colors.textSecondary,
    },
    rightCol: {
        justifyContent: 'center',
    },
    amountText: {
        ...theme.typography.headline,
    }
});

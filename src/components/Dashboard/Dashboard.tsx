import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, useWindowDimensions } from 'react-native';
import { useFinance } from '../../context/FinanceContext';
import { MonthSelector } from '../MonthSelector/MonthSelector';
import { CategoryBarChart } from '../CategoryBarChart/CategoryBarChart';
import { SpendingTrendChart } from '../Charts/SpendingTrendChart';
import { TransactionTable } from '../TransactionTable/TransactionTable';
import { FloatingAIButton } from '../AIAssistant/FloatingAIButton';
import { AIChatModal } from '../AIAssistant/AIChatModal';
import { useAppTheme, AppTheme } from '../../styles/theme';
import { getColorForCategory } from '../../utils/aggregator';

export function Dashboard() {
    const { months, darkMode, selectedTimeframe, activeTab, setActiveTab } = useFinance();
    const theme = useAppTheme(darkMode === 'on' ? 'dark' : undefined);
    const styles = getStyles(theme);

    const [selectedCategory, setSelectedCategory] = React.useState<string | null>(null);
    const [isAIOpen, setIsAIOpen] = React.useState(false);

    const scrollRef = React.useRef<ScrollView>(null);
    const { width } = useWindowDimensions();

    // Sync external activeTab changes to physical scroll position
    React.useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTo({
                x: activeTab === 'spending' ? 0 : width,
                animated: true,
            });
        }
    }, [activeTab, width]);

    const handleMomentumScrollEnd = (e: any) => {
        const x = e.nativeEvent.contentOffset.x;
        const newTab = x >= width / 2 ? 'transactions' : 'spending';
        if (newTab !== activeTab) {
            setActiveTab(newTab);
        }
    };

    const handleCategorySelect = React.useCallback((category: string) => {
        if (selectedCategory === category) {
            setSelectedCategory(null);
        } else {
            setSelectedCategory(category);
            setActiveTab('transactions');
        }
    }, [selectedCategory, setActiveTab]);

    // Use the latest transaction date in the data as the reference point for MTD/YTD/4W/3M/1Y
    // This ensures filters work correctly even when viewing older uploaded statements
    const latestDate = React.useMemo(() => {
        const all = months.flatMap(m => m.transactions);
        if (all.length === 0) return new Date();
        const timestamps = all.map(t => new Date(t.date).getTime()).filter(n => !isNaN(n));
        return timestamps.length > 0 ? new Date(Math.max(...timestamps)) : new Date();
    }, [months]);

    // Compute the date cutoff for the selected timeframe, anchored to latestDate
    const timeframeCutoff = React.useMemo(() => {
        const now = latestDate;
        switch (selectedTimeframe) {
            case '4W': {
                const d = new Date(now); d.setDate(d.getDate() - 28); return d;
            }
            case '3M': {
                const d = new Date(now); d.setMonth(d.getMonth() - 3); return d;
            }
            case '1Y': {
                const d = new Date(now); d.setFullYear(d.getFullYear() - 1); return d;
            }
            case 'MTD': {
                return new Date(now.getFullYear(), now.getMonth(), 1);
            }
            case 'YTD': {
                return new Date(now.getFullYear(), 0, 1);
            }
        }
    }, [selectedTimeframe, latestDate]);


    // Aggregate all transactions within the timeframe
    const timeframeTransactions = React.useMemo(() => {
        const all = months.flatMap(m => m.transactions);
        return all.filter(t => {
            try {
                const txDate = new Date(t.date);
                return !isNaN(txDate.getTime()) && txDate >= timeframeCutoff;
            } catch { return false; }
        });
    }, [months, timeframeCutoff]);

    // Re-compute category totals from the filtered transactions
    const groupedCategories = React.useMemo(() => {
        const map = new Map<string, { spend: number; count: number }>();
        for (const t of timeframeTransactions) {
            const cur = map.get(t.category) ?? { spend: 0, count: 0 };
            map.set(t.category, { spend: cur.spend + Math.abs(t.amount), count: cur.count + 1 });
        }
        return Array.from(map.entries())
            .map(([category, { spend, count }]) => ({
                category,
                totalSpend: spend,
                transactionCount: count,
                color: getColorForCategory(category),
            }))
            .sort((a, b) => b.totalSpend - a.totalSpend);
    }, [timeframeTransactions]);

    const totalSpend = React.useMemo(
        () => timeframeTransactions.reduce((sum, t) => sum + Math.abs(t.amount), 0),
        [timeframeTransactions]
    );

    const filteredTransactions = React.useMemo(() => {
        if (!selectedCategory) return timeframeTransactions;
        return timeframeTransactions.filter(t => t.category === selectedCategory);
    }, [timeframeTransactions, selectedCategory]);

    const timeframeLabel: Record<string, string> = {
        '4W': 'Last 4 Weeks', '3M': 'Last 3 Months', '1Y': 'Last 12 Months',
        'MTD': 'Month to Date', 'YTD': 'Year to Date',
    };

    const formatCurrency = (val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);


    return (
        <View style={{ flex: 1 }}>
            {months.length === 0 ? (
                <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyText}>Tap 'Upload Statement' above to get started.</Text>
                    </View>
                </ScrollView>
            ) : (
                <ScrollView 
                    ref={scrollRef}
                    horizontal 
                    pagingEnabled 
                    showsHorizontalScrollIndicator={false}
                    onMomentumScrollEnd={handleMomentumScrollEnd}
                    style={styles.container}
                >
                    {/* Page 1: Spending */}
                    <ScrollView style={{ width }} contentContainerStyle={styles.contentContainer}>
                        <View style={styles.mainGrid}>
                            <View style={[styles.card, { paddingBottom: 16 }]}>
                                <View style={styles.heroSection}>
                                    <View style={styles.totalHero}>
                                        <Text style={styles.totalLabel}>
                                            {selectedCategory ? selectedCategory : 'Spend'}
                                        </Text>
                                        <Text style={styles.dateLabel}>
                                            {timeframeLabel[selectedTimeframe]}
                                        </Text>
                                        <Text style={[styles.totalValue, { fontSize: 36, marginBottom: 8 }]}>
                                            {formatCurrency(
                                                selectedCategory
                                                    ? (groupedCategories.find(c => c.category === selectedCategory)?.totalSpend || 0)
                                                    : totalSpend
                                            )}
                                        </Text>
                                        <View style={[styles.pillBox, { backgroundColor: 'rgba(52, 199, 89, 0.15)' }]}>
                                            <Text style={[styles.pillText, { color: '#34C759' }]}>↘ 0.56%</Text>
                                        </View>
                                    </View>
                                </View>

                                <SpendingTrendChart transactions={filteredTransactions} timeframe={selectedTimeframe} />
                            </View>

                            <CategoryBarChart
                                categories={groupedCategories}
                                selectedCategory={selectedCategory}
                                onSelectCategory={handleCategorySelect}
                            />
                        </View>
                    </ScrollView>

                    {/* Page 2: Transactions */}
                    <ScrollView style={{ width }} contentContainerStyle={styles.contentContainerTransactions}>
                        <View style={styles.mainGrid}>
                            {selectedCategory && (
                                <View style={{ marginBottom: 8, marginTop: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: theme.spacing.lg }}>
                                    <Text style={{ ...theme.typography.subhead, color: 'rgba(255, 255, 255, 0.8)' }}>
                                        Filtered by <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>{selectedCategory}</Text>
                                    </Text>
                                    <TouchableOpacity onPress={() => handleCategorySelect(selectedCategory)} style={{ padding: 4 }}>
                                        <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>Clear</Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                            <TransactionTable transactions={filteredTransactions} />
                        </View>
                    </ScrollView>
                </ScrollView>
            )}

            <View style={styles.floatingSelectorContainer}>
                <MonthSelector />
            </View>

            {/* Floating AI Button — bottom right */}
            <View style={styles.floatingAIContainer}>
                <FloatingAIButton onPress={() => setIsAIOpen(true)} />
            </View>

            <AIChatModal visible={isAIOpen} onClose={() => setIsAIOpen(false)} />
        </View>
    );
}

const getStyles = (theme: AppTheme) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'transparent',
    },
    contentContainer: {
        padding: theme.spacing.lg,
        paddingBottom: theme.spacing.xxl,
    },
    contentContainerTransactions: {
        paddingTop: theme.spacing.lg,
        paddingBottom: theme.spacing.xxl,
    },
    emptyState: {
        flex: 1,
        alignItems: 'center',
        marginTop: 100,
    },
    emptyText: {
        ...theme.typography.body,
        color: theme.colors.textSecondary,
    },
    mainGrid: {
        gap: theme.spacing.lg,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'flex-start',
        marginBottom: theme.spacing.sm,
    },
    floatingSelectorContainer: {
        position: 'absolute',
        bottom: theme.spacing.xl,
        left: 0,
        right: 0,
        alignItems: 'center',
        // leave room for the FAB on the right
        paddingRight: 80,
    },
    floatingAIContainer: {
        position: 'absolute',
        bottom: theme.spacing.xl,
        right: theme.spacing.lg,
    },
    heroSection: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: theme.spacing.md,
    },
    totalHero: {
        alignItems: 'center',
    },
    totalLabel: {
        ...theme.typography.subhead,
        color: theme.colors.textSecondary,
        marginBottom: 4,
    },
    dateLabel: {
        ...theme.typography.caption1,
        color: theme.colors.textMuted,
        marginBottom: 8,
    },
    totalValue: {
        ...theme.typography.title1,
        fontWeight: '700',
        color: theme.colors.textPrimary,
    },
    pillBox: {
        backgroundColor: theme.colors.surfaceHover,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: theme.radii.round,
    },
    pillText: {
        ...theme.typography.caption1,
        color: theme.colors.textSecondary,
        fontWeight: '600',
    },
    card: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radii.xl,
        padding: theme.spacing.lg,
        ...theme.shadows.sm,
    }
});

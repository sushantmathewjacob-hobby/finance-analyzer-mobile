import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, Dimensions, LayoutChangeEvent } from 'react-native';
import { Canvas, Path, Line, RoundedRect, DashPathEffect } from '@shopify/react-native-skia';
import { Skia, vec } from '@shopify/react-native-skia';
import type { CategorizedTransaction } from '../../types';
import { useAppTheme, AppTheme } from '../../styles/theme';
import { useFinance, Timeframe } from '../../context/FinanceContext';

interface Props {
    transactions: CategorizedTransaction[];
    timeframe: Timeframe;
}

// ── Helpers ────────────────────────────────────────────────────────────────

function getBucketKey(date: Date, timeframe: Timeframe): string {
    if (timeframe === 'MTD' || timeframe === '4W') {
        // Daily bucket: YYYY-MM-DD
        return date.toISOString().slice(0, 10);
    }
    if (timeframe === '3M') {
        // Weekly bucket: ISO week start (Monday)
        const d = new Date(date);
        d.setHours(0, 0, 0, 0);
        const day = d.getDay(); // 0=Sun
        const diff = day === 0 ? -6 : 1 - day; // shift to Monday
        d.setDate(d.getDate() + diff);
        return d.toISOString().slice(0, 10);
    }
    // 1Y / YTD: Monthly bucket
    return date.toISOString().slice(0, 7); // YYYY-MM
}

function formatBucketLabel(key: string, timeframe: Timeframe): string {
    if (timeframe === 'MTD' || timeframe === '4W') {
        // MM/DD
        const [, m, d] = key.split('-');
        return `${parseInt(m)}/${parseInt(d)}`;
    }
    if (timeframe === '3M') {
        // Week of M/D
        const [, m, d] = key.split('-');
        return `${parseInt(m)}/${parseInt(d)}`;
    }
    // Monthly: Jan, Feb …
    const [, m] = key.split('-');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[parseInt(m) - 1] ?? m;
}

// ── Component ──────────────────────────────────────────────────────────────

export function SpendingTrendChart({ transactions, timeframe }: Props) {
    const { darkMode } = useFinance();
    const theme = useAppTheme(darkMode === 'on' ? 'dark' : undefined);
    const styles = getStyles(theme);
    const [chartBoxWidth, setChartBoxWidth] = useState(Dimensions.get('window').width - 40 - 35);

    const { chartPath, rects, buckets, maxY } = useMemo(() => {
        if (transactions.length === 0) return { chartPath: null, rects: [], buckets: [], maxY: 0 };

        // Aggregate spending into buckets
        const bucketMap = new Map<string, number>();
        for (const tx of transactions) {
            if (tx.amount >= 0) continue;
            const key = getBucketKey(new Date(tx.date), timeframe);
            bucketMap.set(key, (bucketMap.get(key) ?? 0) + Math.abs(tx.amount));
        }

        const sortedBuckets = Array.from(bucketMap.entries()).sort(([a], [b]) => a.localeCompare(b));
        if (sortedBuckets.length === 0) return { chartPath: null, rects: [], buckets: [], maxY: 0 };

        // Build cumulative totals
        let running = 0;
        const points: { key: string; cumulative: number; daily: number }[] = sortedBuckets.map(([key, amt]) => {
            running += amt;
            return { key, cumulative: running, daily: amt };
        });

        const maxY = points[points.length - 1].cumulative;
        const maxDaily = Math.max(...points.map(p => p.daily)) || 1;

        const canvasHeight = 180;
        const xPadding = 10;
        const drawableWidth = chartBoxWidth - xPadding * 2;
        const count = points.length;

        const path = Skia.Path.Make();
        const rects: any[] = [];

        points.forEach((p, i) => {
            const x = xPadding + (count === 1 ? drawableWidth / 2 : (i / (count - 1)) * drawableWidth);
            const y = maxY === 0 ? canvasHeight : canvasHeight - (p.cumulative / maxY) * canvasHeight + 10;

            const barH = Math.max((p.daily / maxDaily) * 100, 4);
            const barY = canvasHeight - barH;
            rects.push({ x: x - 4, y: barY, w: 8, h: barH });

            if (i === 0) path.moveTo(x, y);
            else path.lineTo(x, y);
        });

        return { chartPath: path, rects, buckets: points, maxY };
    }, [transactions, timeframe, chartBoxWidth]);

    // Pick 3 evenly-spaced x-axis labels — must come before any early return
    const xLabels = useMemo(() => {
        if (buckets.length === 0) return [];
        const first = buckets[0];
        const mid = buckets[Math.floor((buckets.length - 1) / 2)];
        const last = buckets[buckets.length - 1];
        const unique = [first, mid === first ? null : mid, last].filter(Boolean) as typeof buckets;
        return unique.map(b => formatBucketLabel(b.key, timeframe));
    }, [buckets, timeframe]);

    if (!chartPath || buckets.length === 0) return null;

    const formatCurrencyK = (val: number) =>
        Math.abs(val) >= 1000 ? `$${(val / 1000).toFixed(0)}K` : `$${Math.round(val)}`;

    return (
        <View style={styles.container}>
            <View style={[styles.chartWrapper, { height: 180 + 20 }]}>
                {/* Y-Axis */}
                <View style={styles.yAxisOverlay}>
                    <Text style={styles.axisLabel}>{formatCurrencyK(maxY)}</Text>
                    <Text style={styles.axisLabel}>{formatCurrencyK(maxY / 2)}</Text>
                    <Text style={styles.axisLabel}>$0</Text>
                </View>

                <View
                    style={styles.canvasContainer}
                    onLayout={(e: LayoutChangeEvent) => {
                        if (e.nativeEvent.layout.width > 0) setChartBoxWidth(e.nativeEvent.layout.width);
                    }}
                >
                    <Canvas style={{ width: chartBoxWidth, height: 180 }}>
                        {/* Grid lines */}
                        <Line p1={vec(0, 0)} p2={vec(chartBoxWidth, 0)} color={theme.colors.border} strokeWidth={1}>
                            <DashPathEffect intervals={[4, 4]} />
                        </Line>
                        <Line p1={vec(0, 90)} p2={vec(chartBoxWidth, 90)} color={theme.colors.border} strokeWidth={1}>
                            <DashPathEffect intervals={[4, 4]} />
                        </Line>
                        <Line p1={vec(0, 180)} p2={vec(chartBoxWidth, 180)} color={theme.colors.border} strokeWidth={1}>
                            <DashPathEffect intervals={[4, 4]} />
                        </Line>

                        {/* Daily / weekly / monthly bars */}
                        {rects.map((r, i) => (
                            <RoundedRect key={i} x={r.x} y={r.y} width={r.w} height={r.h} r={4} color={theme.colors.accent} />
                        ))}

                        {/* Cumulative line */}
                        <Path
                            path={chartPath}
                            color={theme.colors.textSecondary}
                            style="stroke"
                            strokeWidth={2}
                            strokeJoin="round"
                            strokeCap="round"
                        >
                            <DashPathEffect intervals={[5, 10]} />
                        </Path>
                    </Canvas>

                    {/* X-Axis labels */}
                    <View style={styles.xAxisOverlay}>
                        {xLabels.map((label, i) => (
                            <Text key={i} style={styles.axisLabel}>{label}</Text>
                        ))}
                    </View>
                </View>
            </View>
        </View>
    );
}

const getStyles = (theme: AppTheme) => StyleSheet.create({
    container: {
        width: '100%',
        marginTop: theme.spacing.lg,
    },
    chartWrapper: {
        position: 'relative',
        width: '100%',
        flexDirection: 'row',
    },
    yAxisOverlay: {
        justifyContent: 'space-between',
        height: 180,
        width: 50,
    },
    canvasContainer: {
        flex: 1,
        position: 'relative',
    },
    xAxisOverlay: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        position: 'absolute',
        top: 190,
        left: 0,
        right: 0,
    },
    axisLabel: {
        ...theme.typography.caption1,
        color: theme.colors.textSecondary,
    },
});

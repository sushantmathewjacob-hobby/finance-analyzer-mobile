import type { CategorizedTransaction, CategorySummary, MonthData } from '../types';
import { CATEGORY_RULES, UNCATEGORIZED_COLOR } from '../constants/categories';

export function getColorForCategory(categoryName: string): string {
  const rule = CATEGORY_RULES.find(r => r.category === categoryName);
  return rule ? rule.color : UNCATEGORIZED_COLOR;
}

function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split('-');
  const date = new Date(parseInt(year), parseInt(month) - 1);
  return date.toLocaleString('default', { month: 'long', year: 'numeric' });
}

export function aggregateByMonth(transactions: CategorizedTransaction[]): MonthData[] {
  const monthGroups = new Map<string, CategorizedTransaction[]>();

  for (const tx of transactions) {
    // Skip positive amounts (income/refunds) AND Transfers
    if (tx.amount >= 0) continue;
    if (tx.category === 'Exclude / Transfer') continue;

    const existing = monthGroups.get(tx.monthKey) || [];
    existing.push(tx);
    monthGroups.set(tx.monthKey, existing);
  }

  const months: MonthData[] = [];

  for (const [monthKey, txns] of monthGroups) {
    const categoryMap = new Map<string, { total: number; count: number }>();

    for (const tx of txns) {
      const entry = categoryMap.get(tx.category) || { total: 0, count: 0 };
      entry.total += Math.abs(tx.amount);
      entry.count += 1;
      categoryMap.set(tx.category, entry);
    }

    const allCategories: CategorySummary[] = Array.from(categoryMap.entries())
      .map(([category, data]) => ({
        category,
        totalSpend: Math.round(data.total * 100) / 100,
        transactionCount: data.count,
        color: getColorForCategory(category),
      }))
      .sort((a, b) => b.totalSpend - a.totalSpend);

    const top10 = allCategories.slice(0, 10);
    const totalSpend = allCategories.reduce((sum, c) => sum + c.totalSpend, 0);

    months.push({
      monthKey,
      displayLabel: formatMonthLabel(monthKey),
      categories: top10,
      transactions: txns,
      totalSpend: Math.round(totalSpend * 100) / 100,
    });
  }

  months.sort((a, b) => a.monthKey.localeCompare(b.monthKey));

  if (transactions.length > 0) {
    const validTxns = transactions.filter(t => t.amount < 0 && t.category !== 'Exclude / Transfer');
    if (validTxns.length > 0) {
      const latestTx = validTxns.reduce((latest, tx) => (new Date(tx.date) > new Date(latest.date) ? tx : latest), validTxns[0]);
      const refDate = new Date(latestTx.date);
      const refYear = refDate.getFullYear();
      const refMonth = refDate.getMonth();

      const mtdTxns = validTxns.filter(t => {
        const d = new Date(t.date);
        return d.getFullYear() === refYear && d.getMonth() === refMonth;
      });

      const ytdTxns = validTxns.filter(t => {
        const d = new Date(t.date);
        return d.getFullYear() === refYear;
      });

      const buildSyntheticMonth = (key: string, label: string, txns: CategorizedTransaction[]): MonthData => {
        const categoryMap = new Map<string, { total: number; count: number }>();
        for (const tx of txns) {
          const entry = categoryMap.get(tx.category) || { total: 0, count: 0 };
          entry.total += Math.abs(tx.amount);
          entry.count += 1;
          categoryMap.set(tx.category, entry);
        }
        const allCategories: CategorySummary[] = Array.from(categoryMap.entries())
          .map(([category, data]) => ({
            category,
            totalSpend: Math.round(data.total * 100) / 100,
            transactionCount: data.count,
            color: getColorForCategory(category),
          }))
          .sort((a, b) => b.totalSpend - a.totalSpend);
        const totalSpend = allCategories.reduce((sum, c) => sum + c.totalSpend, 0);
        return {
          monthKey: key,
          displayLabel: label,
          categories: allCategories.slice(0, 10),
          transactions: txns,
          totalSpend: Math.round(totalSpend * 100) / 100,
        };
      };

      months.push(buildSyntheticMonth('MTD', 'MTD', mtdTxns));
      months.push(buildSyntheticMonth('YTD', `YTD (${refYear})`, ytdTxns));
    }
  }

  return months;
}

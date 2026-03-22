import type { MonthData, CategorizedTransaction } from '../types';

export interface ChatMessage {
    id: string;
    sender: 'user' | 'bot';
    text: string;
    timestamp: Date;
}

// ── Helpers ────────────────────────────────────────────────────────────────

const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);

export function generateId(): string {
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

// ── Intent Types ───────────────────────────────────────────────────────────

type Intent =
    | 'SPEND_CATEGORY'
    | 'SPEND_TOTAL'
    | 'TOP_MERCHANTS'
    | 'TOP_CATEGORIES'
    | 'BIGGEST_TRANSACTION'
    | 'INCOME'
    | 'AVERAGE_SPEND'
    | 'UNKNOWN';

interface ParsedIntent {
    type: Intent;
    timeRange: 'current' | 'last_month' | 'last_3_months' | 'last_week' | 'all' | 'specific_month';
    specificMonthKey?: string;
}

// ── Time range parser ──────────────────────────────────────────────────────

function parseTimeRange(q: string): { timeRange: ParsedIntent['timeRange'], specificMonthKey?: string } {
    const lq = q.toLowerCase();

    const monthRegex = /(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|aug|sept?|oct|nov|dec)\s+(\d{4})/i;
    const monthMatch = q.match(monthRegex);
    if (monthMatch) {
        const monthMap: Record<string, string> = {
            january: '01', jan: '01', february: '02', feb: '02', march: '03', mar: '03',
            april: '04', apr: '04', may: '05', june: '06', jun: '06', july: '07', jul: '07',
            august: '08', aug: '08', september: '09', sep: '09', sept: '09', october: '10', oct: '10',
            november: '11', nov: '11', december: '12', dec: '12',
        };
        const key = `${monthMatch[2]}-${monthMap[monthMatch[1].toLowerCase()]}`;
        return { timeRange: 'specific_month', specificMonthKey: key };
    }

    if (lq.includes('last week') || lq.includes('this week') || lq.includes('past week')) return { timeRange: 'last_week' };
    if (lq.includes('last month') || lq.includes('previous month')) return { timeRange: 'last_month' };
    if (lq.includes('3 month') || lq.includes('three month') || lq.includes('90 day') || lq.includes('quarter')) return { timeRange: 'last_3_months' };
    if (lq.includes('all time') || lq.includes('ever') || lq.includes('overall')) return { timeRange: 'all' };
    return { timeRange: 'current' };
}

// ── Intent detection ───────────────────────────────────────────────────────

function detectIntent(q: string): Intent {
    const lq = q.toLowerCase();
    if (lq.match(/top\s+(merchant|store|shop|vendor|place|brand)/)) return 'TOP_MERCHANTS';
    if (lq.match(/(most expensive|biggest|largest|highest)\s*(purchase|transaction|charge|buy)/)) return 'BIGGEST_TRANSACTION';
    if (lq.match(/top\s+categor/)) return 'TOP_CATEGORIES';
    if (lq.match(/(income|earned|made|salary|paycheck|deposit)/)) return 'INCOME';
    if (lq.match(/(average|typical|mean)\s*(spend|cost|transaction|purchase)/)) return 'AVERAGE_SPEND';
    if (lq.match(/(total|sum|grand total)/)) return 'SPEND_TOTAL';
    if (lq.match(/(how much|spent?|spend|cost|paid|charged|expense)/)) return 'SPEND_CATEGORY';
    return 'UNKNOWN';
}

// ── Category matcher ───────────────────────────────────────────────────────

function matchCategory(q: string, categories: string[]): string | undefined {
    const lq = q.toLowerCase();
    const sorted = [...categories].sort((a, b) => b.length - a.length);
    for (const cat of sorted) {
        if (lq.includes(cat.toLowerCase())) return cat;
    }
    const aliases: [RegExp, string][] = [
        [/groceri|supermarket|whole food|trader joe|safeway|costco/i, 'Groceries'],
        [/restaurant|dining|eat|food|coffee|starbucks|chipotle|mcdonald|doordash/i, 'Restaurants & Dining'],
        [/uber|lyft|gas|shell|chevron|fuel|transit|parking/i, 'Transportation'],
        [/netflix|spotify|hulu|streaming|entertainment|movie|music|amc/i, 'Entertainment & Streaming'],
        [/amazon|shopping|target|walmart|best buy|retail|clothes/i, 'Shopping'],
        [/hotel|flight|airbnb|airlines|travel|southwest|delta|marriott/i, 'Travel'],
        [/insurance|geico|health|doctor|pharmacy|cvs|walgreen|medical/i, 'Healthcare & Wellness'],
        [/phone|internet|cable|comcast|verizon|at&t|utilities|bill/i, 'Utilities & Bills'],
    ];
    for (const [re, cat] of aliases) {
        if (re.test(lq) && categories.includes(cat)) return cat;
    }
    return undefined;
}

// ── Data slicing ───────────────────────────────────────────────────────────

function getTargetTransactions(
    timeRange: ParsedIntent['timeRange'],
    specificMonthKey: string | undefined,
    months: MonthData[]
): { transactions: CategorizedTransaction[], label: string } {
    const sorted = [...months].sort((a, b) => a.monthKey.localeCompare(b.monthKey));
    const allTx = sorted.flatMap(m => m.transactions);
    const latestTs = allTx.map(t => new Date(t.date).getTime()).filter(n => !isNaN(n));
    const latestDate = latestTs.length > 0 ? new Date(Math.max(...latestTs)) : new Date();

    switch (timeRange) {
        case 'specific_month': {
            const m = sorted.find(m => m.monthKey === specificMonthKey);
            if (!m) return { transactions: [], label: 'that month' };
            const [y, mo] = specificMonthKey!.split('-');
            const date = new Date(parseInt(y), parseInt(mo) - 1);
            return { transactions: m.transactions, label: `in ${date.toLocaleString('en-US', { month: 'long', year: 'numeric' })}` };
        }
        case 'last_week': {
            const cutoff = new Date(latestDate); cutoff.setDate(cutoff.getDate() - 7);
            return { transactions: allTx.filter(t => new Date(t.date) >= cutoff), label: 'in the last 7 days' };
        }
        case 'last_month': {
            if (sorted.length < 2) return { transactions: sorted[0]?.transactions ?? [], label: 'last month' };
            return { transactions: sorted[sorted.length - 2].transactions, label: 'last month' };
        }
        case 'last_3_months': {
            return { transactions: sorted.slice(-3).flatMap(m => m.transactions), label: 'over the last 3 months' };
        }
        case 'all': {
            return { transactions: allTx, label: 'across all time' };
        }
        default: {
            const cur = sorted[sorted.length - 1];
            return { transactions: cur?.transactions ?? [], label: 'this month' };
        }
    }
}

// ── Main entry point ───────────────────────────────────────────────────────

export function processChatQuery(query: string, months: MonthData[]): string {
    if (months.length === 0) return "I don't have any data yet — please upload a statement first.";

    const { timeRange, specificMonthKey } = parseTimeRange(query);
    const intent = detectIntent(query);
    const { transactions, label } = getTargetTransactions(timeRange, specificMonthKey, months);

    if (transactions.length === 0) return `I couldn't find any transactions ${label}.`;

    const allCategories = Array.from(new Set(transactions.map(t => t.category)));

    switch (intent) {
        case 'SPEND_TOTAL': {
            const total = transactions.reduce((s, t) => s + Math.abs(t.amount), 0);
            return `Your total spend ${label} was **${formatCurrency(total)}** across ${transactions.length} transactions.`;
        }
        case 'SPEND_CATEGORY': {
            const cat = matchCategory(query, allCategories);
            if (!cat) {
                // If they just asked "how much did I spend" with no recognizable category, they likely mean total.
                if (query.length < 35 || query.toLowerCase().includes('total')) {
                    const total = transactions.reduce((s, t) => s + Math.abs(t.amount), 0);
                    return `Your total spend ${label} was **${formatCurrency(total)}** across ${transactions.length} transactions.`;
                }

                const top3 = allCategories
                    .map(c => ({ c, total: transactions.filter(t => t.category === c).reduce((s, t) => s + Math.abs(t.amount), 0) }))
                    .sort((a, b) => b.total - a.total).slice(0, 3)
                    .map(x => `${x.c} (${formatCurrency(x.total)})`);
                return `I wasn't sure which category you meant. But your top categories ${label} were: ${top3.join(', ')}.`;
            }
            const spend = transactions.filter(t => t.category === cat).reduce((s, t) => s + Math.abs(t.amount), 0);
            const count = transactions.filter(t => t.category === cat).length;
            return `You spent **${formatCurrency(spend)}** on **${cat}** ${label} (${count} transactions).`;
        }
        case 'TOP_CATEGORIES': {
            const catMap = new Map<string, number>();
            transactions.forEach(t => catMap.set(t.category, (catMap.get(t.category) ?? 0) + Math.abs(t.amount)));
            const top5 = [...catMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
            return `Top categories ${label}:\n` + top5.map(([c, a], i) => `${i + 1}. **${c}** — ${formatCurrency(a)}`).join('\n');
        }
        case 'TOP_MERCHANTS': {
            const merMap = new Map<string, number>();
            transactions.forEach(t => merMap.set(t.description, (merMap.get(t.description) ?? 0) + Math.abs(t.amount)));
            const top5 = [...merMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
            return `Top merchants ${label}:\n` + top5.map(([d, a], i) => `${i + 1}. **${d}** — ${formatCurrency(a)}`).join('\n');
        }
        case 'BIGGEST_TRANSACTION': {
            const biggest = [...transactions].sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount))[0];
            const date = new Date(biggest.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            return `Your biggest transaction ${label}: **${biggest.description}** for **${formatCurrency(Math.abs(biggest.amount))}** on ${date} (${biggest.category}).`;
        }
        case 'AVERAGE_SPEND': {
            const total = transactions.reduce((s, t) => s + Math.abs(t.amount), 0);
            const avg = transactions.length > 0 ? total / transactions.length : 0;
            return `Your average transaction size ${label} was **${formatCurrency(avg)}** (from ${transactions.length} purchases).`;
        }
        case 'INCOME':
            return "I'm tracking expenses only — income and refunds are excluded from the current view.";
        default:
            return "You can ask me things like:\n• \"What are my top categories this month?\"\n• \"How much did I spend on groceries last 3 months?\"\n• \"What was my biggest purchase last month?\"\n• \"Top merchants this year?\"";
    }
}

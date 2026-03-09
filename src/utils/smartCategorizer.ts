import AsyncStorage from '@react-native-async-storage/async-storage';
import type { RawTransaction, CategorizedTransaction } from '../types';
import { CATEGORY_RULES, UNCATEGORIZED_LABEL } from '../constants/categories';
import { generateId } from './helpers';

const USER_RULES_KEY = 'finance_analyzer_user_rules';

export interface UserRule {
    pattern: string;
    category: string;
    isRegex?: boolean;
}

export async function loadUserRules(): Promise<UserRule[]> {
    try {
        const saved = await AsyncStorage.getItem(USER_RULES_KEY);
        return saved ? JSON.parse(saved) : [];
    } catch (e) {
        console.error('Failed to load user rules', e);
        return [];
    }
}

export async function learnRule(description: string, category: string) {
    const rules = await loadUserRules();
    const existingIndex = rules.findIndex(r => r.pattern === description);

    if (existingIndex >= 0) {
        rules[existingIndex].category = category;
    } else {
        rules.push({ pattern: description, category });
    }

    await AsyncStorage.setItem(USER_RULES_KEY, JSON.stringify(rules));
}

function deriveMonthKey(isoDate: string): string {
    const d = new Date(isoDate);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
}

function normalizeDescription(desc: string): string {
    return desc.toLowerCase().trim();
}

function assignCategory(description: string, userRules: UserRule[], existingCategory?: string): string {
    const descLower = normalizeDescription(description);

    for (const rule of userRules) {
        if (descLower.includes(rule.pattern.toLowerCase())) {
            return rule.category;
        }
    }

    for (const rule of CATEGORY_RULES) {
        if (rule.regexPatterns) {
            for (const pattern of rule.regexPatterns) {
                if (pattern.test(description)) {
                    return rule.category;
                }
            }
        }
        for (const keyword of rule.keywords) {
            if (descLower.includes(keyword.toLowerCase())) {
                return rule.category;
            }
        }
    }

    return UNCATEGORIZED_LABEL;
}

export function categorizeTransactions(raw: RawTransaction[], userRules: UserRule[]): CategorizedTransaction[] {
    return raw.map(tx => ({
        ...tx,
        id: tx.id || generateId(),
        category: assignCategory(tx.description, userRules, tx.category),
        monthKey: deriveMonthKey(tx.date),
    }));
}

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { FinanceContextValue, MonthData, RawTransaction } from '../types';
import { parseCSVFile } from '../utils/csvParser';
import { parsePDFFile } from '../utils/pdfParser';
import { categorizeTransactions, learnRule, loadUserRules } from '../utils/smartCategorizer';
import { aggregateByMonth } from '../utils/aggregator';

export interface InputFile {
  name: string;
  rawText?: string;
  parsedTransactions?: RawTransaction[];
}

export type Timeframe = '4W' | '3M' | '1Y' | 'MTD' | 'YTD';

export interface NativeFinanceContextValue extends Omit<FinanceContextValue, 'loadFiles'> {
  loadFiles: (files: InputFile[], accountType: 'card' | 'bank') => Promise<void>;
  isAppReady: boolean;
  requireFaceId: boolean;
  setRequireFaceId: (val: boolean) => void;
  darkMode: 'automatic' | 'on';
  setDarkMode: (val: 'automatic' | 'on') => void;
  selectedTimeframe: Timeframe;
  setSelectedTimeframe: (tf: Timeframe) => void;
  isDemoMode: boolean;
  setIsDemoMode: (v: boolean) => void;
}

const FinanceContext = createContext<NativeFinanceContextValue | null>(null);

export function FinanceProvider({ children }: { children: ReactNode }) {
  const [months, setMonths] = useState<MonthData[]>([]);
  const [selectedMonthKey, setSelectedMonthKey] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAppReady, setIsAppReady] = useState(false);
  const [requireFaceId, setRequireFaceIdState] = useState(false);
  const [darkMode, setDarkModeState] = useState<'automatic' | 'on'>('automatic');
  const [selectedTimeframe, setSelectedTimeframe] = useState<Timeframe>('MTD');
  const [isDemoMode, setIsDemoMode] = useState(false);

  const setRequireFaceId = useCallback(async (val: boolean) => {
    setRequireFaceIdState(val);
    await AsyncStorage.setItem('finance_require_faceid', val ? 'true' : 'false');
  }, []);

  const setDarkMode = useCallback(async (val: 'automatic' | 'on') => {
    setDarkModeState(val);
    await AsyncStorage.setItem('finance_dark_mode', val);
  }, []);

  useEffect(() => {
    async function loadData() {
      try {
        const savedMonths = await AsyncStorage.getItem('finance_months');
        if (savedMonths) setMonths(JSON.parse(savedMonths));

        const savedKey = await AsyncStorage.getItem('finance_selected_month');
        if (savedKey) setSelectedMonthKey(savedKey);

        const savedFaceId = await AsyncStorage.getItem('finance_require_faceid');
        if (savedFaceId === 'true') setRequireFaceIdState(true);

        const savedDarkMode = await AsyncStorage.getItem('finance_dark_mode');
        if (savedDarkMode === 'on') setDarkModeState('on');
      } catch (e) {
        console.error('Failed to load local data', e);
      } finally {
        setIsAppReady(true);
      }
    }
    loadData();
  }, []);

  useEffect(() => {
    if (!isAppReady) return;
    AsyncStorage.setItem('finance_months', JSON.stringify(months)).catch(console.error);
  }, [months, isAppReady]);

  useEffect(() => {
    if (!isAppReady) return;
    if (selectedMonthKey) {
      AsyncStorage.setItem('finance_selected_month', selectedMonthKey).catch(console.error);
    } else {
      AsyncStorage.removeItem('finance_selected_month').catch(console.error);
    }
  }, [selectedMonthKey, isAppReady]);

  const loadFiles = useCallback(async (files: InputFile[], accountType: 'card' | 'bank') => {
    if (files.length === 0) return;

    setIsLoading(true);
    setError(null);
    try {
      let allRawTransactions: RawTransaction[] = [];
      const fileParsers = [];

      for (const file of files) {
        if (file.parsedTransactions) {
          // Already parsed by the backend API
          fileParsers.push(Promise.resolve(file.parsedTransactions));
        } else if (file.rawText) {
          // Local CSV parsing
          fileParsers.push(parseCSVFile(file.rawText, accountType));
        }
      }

      const results = await Promise.all(fileParsers);
      allRawTransactions = results.flat();

      const userRules = await loadUserRules();

      setMonths(prevMonths => {
        const existingTransactions = prevMonths.flatMap(m => m.transactions);
        const existingSignatures = new Set(
          existingTransactions.map(t => `${t.date}|${t.amount}|${t.description.trim()}`)
        );

        const newUniqueTransactions = allRawTransactions.filter(t => {
          const sig = `${t.date}|${t.amount}|${t.description.trim()}`;
          return !existingSignatures.has(sig);
        });

        if (newUniqueTransactions.length === 0) {
          return prevMonths;
        }

        const newCategorized = categorizeTransactions(newUniqueTransactions, userRules);
        const finalTransactions = [...existingTransactions, ...newCategorized];
        const monthData = aggregateByMonth(finalTransactions);

        if (monthData.length > 0 && !selectedMonthKey) {
          setTimeout(() => setSelectedMonthKey(monthData[monthData.length - 1].monthKey), 0);
        }

        return monthData;
      });

    } catch (err) {
      console.error('File import error:', err);
      const msg = err instanceof Error ? err.message : 'Unknown error parsing file';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [selectedMonthKey]);

  const clearData = useCallback(async () => {
    setMonths([]);
    setSelectedMonthKey(null);
    setError(null);
    await AsyncStorage.removeItem('finance_months');
    await AsyncStorage.removeItem('finance_selected_month');
  }, []);

  const updateCategory = useCallback(async (transactionId: string, newCategory: string, learn: boolean) => {
    if (learn) {
      const tx = months.flatMap(m => m.transactions).find(t => t.id === transactionId);
      if (tx) {
        await learnRule(tx.description, newCategory);
      }
    }

    setMonths(prevMonths => {
      let allTransactions = prevMonths.flatMap(m => m.transactions);
      const targetTx = allTransactions.find(tx => tx.id === transactionId);
      if (!targetTx) return prevMonths;

      if (learn) {
        allTransactions = allTransactions.map(tx => {
          if (tx.id === transactionId || tx.description === targetTx.description) {
            return { ...tx, category: newCategory };
          }
          return tx;
        });
      } else {
        allTransactions = allTransactions.map(tx =>
          tx.id === transactionId ? { ...tx, category: newCategory } : tx
        );
      }

      return aggregateByMonth(allTransactions);
    });
  }, [months]);

  // Disable TS checking for strict provider typing mismatch due to loading files generic override
  // @ts-ignore
  return (
    <FinanceContext.Provider
      value={{ months, selectedMonthKey, setSelectedMonthKey, loadFiles, clearData, updateCategory, isLoading, error, isAppReady, requireFaceId, setRequireFaceId, darkMode, setDarkMode, selectedTimeframe, setSelectedTimeframe, isDemoMode, setIsDemoMode }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance(): NativeFinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used within a FinanceProvider');
  return ctx;
}

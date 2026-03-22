import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { FinanceContextValue, MonthData, RawTransaction } from '../types';
import { parseCSVFile } from '../utils/csvParser';
import { parsePDFFile } from '../utils/pdfParser';
import { categorizeTransactions, learnRule, loadUserRules } from '../utils/smartCategorizer';
import { aggregateByMonth } from '../utils/aggregator';

export interface InputFile {
  name: string;
  size?: number;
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
  activeTab: 'spending' | 'transactions';
  setActiveTab: (tab: 'spending' | 'transactions') => void;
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
  const [processedFileSignatures, setProcessedFileSignatures] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'spending' | 'transactions'>('spending');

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

        const savedDemoMode = await AsyncStorage.getItem('finance_is_demo_mode');
        if (savedDemoMode === 'true') setIsDemoMode(true);

        const savedSigs = await AsyncStorage.getItem('finance_processed_sigs');
        if (savedSigs) setProcessedFileSignatures(JSON.parse(savedSigs));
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
    AsyncStorage.setItem('finance_is_demo_mode', isDemoMode ? 'true' : 'false').catch(console.error);
  }, [isDemoMode, isAppReady]);

  useEffect(() => {
    if (!isAppReady) return;
    AsyncStorage.setItem('finance_processed_sigs', JSON.stringify(processedFileSignatures)).catch(console.error);
  }, [processedFileSignatures, isAppReady]);

  const loadFiles = useCallback(async (files: InputFile[], accountType: 'card' | 'bank') => {
    if (files.length === 0) return;

    // Strict Demo Isolation: If we're in demo mode, clear everything before adding real data
    if (isDemoMode) {
      setMonths([]);
      setProcessedFileSignatures([]);
      setIsDemoMode(false);
    }

    setIsLoading(true);
    setError(null);
    try {
      const newSigs: string[] = [];
      const filesToProcess = files.filter(f => {
        const sig = `${f.name}_${f.size || 0}`;
        if (processedFileSignatures.includes(sig)) {
          console.log(`Skipping duplicate file: ${f.name}`);
          return false;
        }
        newSigs.push(sig);
        return true;
      });

      if (filesToProcess.length === 0) {
        setIsLoading(false);
        return; // All files were duplicates
      }

      const fileParsers = [];
      for (const file of filesToProcess) {
        if (file.parsedTransactions) {
          fileParsers.push(Promise.resolve(
            file.parsedTransactions.map(tx => ({ ...tx, sourceFile: file.name }))
          ));
        } else if (file.rawText) {
          fileParsers.push(
            parseCSVFile(file.rawText, accountType).then(txs =>
              txs.map(tx => ({ ...tx, sourceFile: file.name }))
            )
          );
        }
      }

      const results = await Promise.all(fileParsers);
      const allRawTransactions = results.flat();

      const userRules = await loadUserRules();

      setMonths(prevMonths => {
        const existingTransactions = prevMonths.flatMap(m => m.transactions);

        // Secondary row-level deduplication (just in case)
        const existingRowSignatures = new Set(
          existingTransactions.map(t => `${t.date}|${t.amount}|${t.description.trim()}`)
        );

        const newUniqueTransactions = allRawTransactions.filter(t => {
          const sig = `${t.date}|${t.amount}|${t.description.trim()}`;
          return !existingRowSignatures.has(sig);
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

      setProcessedFileSignatures(prev => [...prev, ...newSigs]);

    } catch (err) {
      console.error('File import error:', err);
      const msg = err instanceof Error ? err.message : 'Unknown error parsing file';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [selectedMonthKey, isDemoMode, processedFileSignatures]);

  const clearData = useCallback(async () => {
    setMonths([]);
    setSelectedMonthKey(null);
    setError(null);
    setProcessedFileSignatures([]);
    setIsDemoMode(false);
    await AsyncStorage.removeItem('finance_months');
    await AsyncStorage.removeItem('finance_selected_month');
    await AsyncStorage.removeItem('finance_processed_sigs');
    await AsyncStorage.removeItem('finance_is_demo_mode');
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
      value={{ months, selectedMonthKey, setSelectedMonthKey, loadFiles, clearData, updateCategory, isLoading, error, isAppReady, requireFaceId, setRequireFaceId, darkMode, setDarkMode, selectedTimeframe, setSelectedTimeframe, isDemoMode, setIsDemoMode, activeTab, setActiveTab }}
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

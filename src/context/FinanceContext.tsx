import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { FinanceContextValue, MonthData, RawTransaction, CategorizedTransaction } from '../types';
import { parseCSVFile } from '../utils/csvParser';
import { parsePDFFile } from '../utils/pdfParser';
import { categorizeTransactions, learnRule, loadUserRules } from '../utils/smartCategorizer';
import { aggregateByMonth } from '../utils/aggregator';
import { supabase } from '../config/supabase';
import { useUser } from './UserContext';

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
  const { session } = useUser();
  
  const [months, setMonths] = useState<MonthData[]>([]);
  const [selectedMonthKey, setSelectedMonthKey] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // App UI State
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

  // Load purely local preferences on Mount
  useEffect(() => {
    async function loadLocalPrefs() {
      try {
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
        console.error('Failed to load local prefs', e);
      } finally {
        setIsAppReady(true);
      }
    }
    loadLocalPrefs();
  }, []);

  // Sync Prefs
  useEffect(() => {
    if (!isAppReady) return;
    if (selectedMonthKey) AsyncStorage.setItem('finance_selected_month', selectedMonthKey);
  }, [selectedMonthKey, isAppReady]);

  useEffect(() => {
    if (!isAppReady) return;
    AsyncStorage.setItem('finance_is_demo_mode', isDemoMode ? 'true' : 'false');
  }, [isDemoMode, isAppReady]);

  useEffect(() => {
    if (!isAppReady) return;
    AsyncStorage.setItem('finance_processed_sigs', JSON.stringify(processedFileSignatures));
  }, [processedFileSignatures, isAppReady]);

  // Read from Supabase dynamically
  const fetchTransactions = useCallback(async () => {
    if (!session?.user?.id) {
        setMonths([]);
        return;
    }
    
    setIsLoading(true);
    const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', session.user.id)
        .order('date', { ascending: true });

    if (error) {
        console.error(error);
        setError(error.message);
        setIsLoading(false);
        return;
    }

    const txns: CategorizedTransaction[] = data.map(dbTx => ({
        id: dbTx.id,
        date: dbTx.date,
        amount: Number(dbTx.amount),
        description: dbTx.description,
        category: dbTx.category,
        monthKey: dbTx.monthkey
    }));

    const aggregated = aggregateByMonth(txns);
    setMonths(aggregated);
    setIsLoading(false);

    if (!selectedMonthKey && aggregated.length > 0) {
        const actualMonths = aggregated.filter(m => m.monthKey !== 'MTD' && !m.monthKey.startsWith('YTD'));
        if (actualMonths.length > 0) {
            setSelectedMonthKey(actualMonths[actualMonths.length - 1].monthKey);
        } else {
            setSelectedMonthKey(aggregated[aggregated.length - 1].monthKey);
        }
    }
  }, [session?.user?.id, selectedMonthKey]);

  useEffect(() => {
    if (isAppReady) {
        fetchTransactions();
    }
  }, [isAppReady, fetchTransactions]);

  const loadFiles = useCallback(async (files: InputFile[], accountType: 'card' | 'bank') => {
    if (!session?.user?.id) return;
    if (files.length === 0) return;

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
        if (processedFileSignatures.includes(sig)) return false;
        newSigs.push(sig);
        return true;
      });

      if (filesToProcess.length === 0) {
        setIsLoading(false);
        return;
      }

      const fileParsers = [];
      for (const file of filesToProcess) {
        if (file.parsedTransactions) {
          fileParsers.push(Promise.resolve(file.parsedTransactions.map(tx => ({ ...tx, sourceFile: file.name }))));
        } else if (file.rawText) {
          fileParsers.push(parseCSVFile(file.rawText, accountType).then(txs => txs.map(tx => ({ ...tx, sourceFile: file.name }))));
        }
      }

      const results = await Promise.all(fileParsers);
      const allRawTransactions = results.flat();
      if (allRawTransactions.length === 0) return;

      const userRules = await loadUserRules();
      const categorized = categorizeTransactions(allRawTransactions, userRules);

      const payloads = categorized.map(t => ({
        user_id: session.user.id,
        date: t.date,
        amount: t.amount,
        description: t.description,
        category: t.category,
        monthkey: t.monthKey
      }));

      const { error: insertError } = await supabase
        .from('transactions')
        .upsert(payloads, { onConflict: 'user_id, date, amount, description', ignoreDuplicates: true });

      if (insertError) throw insertError;

      setProcessedFileSignatures(prev => [...prev, ...newSigs]);
      await fetchTransactions();

    } catch (err: any) {
      console.error('File import error:', err);
      setError(err.message || 'Unknown error parsing file');
    } finally {
      setIsLoading(false);
    }
  }, [session?.user?.id, fetchTransactions, isDemoMode, processedFileSignatures]);

  const clearData = useCallback(async () => {
    if (!session?.user?.id) return;
    setIsLoading(true);
    await supabase.from('transactions').delete().eq('user_id', session.user.id);
    
    setMonths([]);
    setSelectedMonthKey(null);
    setError(null);
    setProcessedFileSignatures([]);
    setIsDemoMode(false);
    await AsyncStorage.removeItem('finance_selected_month');
    await AsyncStorage.removeItem('finance_processed_sigs');
    await AsyncStorage.removeItem('finance_is_demo_mode');
    setIsLoading(false);
  }, [session?.user?.id]);

  const updateCategory = useCallback(async (transactionId: string, newCategory: string, learn: boolean) => {
    if (!session?.user?.id) return;
    try {
      if (learn) {
        const { data: tx } = await supabase.from('transactions').select('description').eq('id', transactionId).single();
        if (tx) {
          await supabase.from('transactions').update({ category: newCategory }).eq('user_id', session.user.id).eq('description', tx.description);
          await supabase.from('category_rules').upsert({ user_id: session.user.id, description_pattern: tx.description, category: newCategory }, { onConflict: 'user_id, description_pattern', ignoreDuplicates: false });
        }
      } else {
        await supabase.from('transactions').update({ category: newCategory }).eq('id', transactionId);
      }
      await fetchTransactions();
    } catch (err) {
      console.error('Update category error:', err);
    }
  }, [session?.user?.id, fetchTransactions]);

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

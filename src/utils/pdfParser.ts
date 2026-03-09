import type { RawTransaction } from '../types';

export async function parsePDFFile(rawText: string, accountType: 'card' | 'bank'): Promise<RawTransaction[]> {
    throw new Error('Native PDF Text Extraction is not supported in this Expo prototype layer. Please upload CSV files.');
}

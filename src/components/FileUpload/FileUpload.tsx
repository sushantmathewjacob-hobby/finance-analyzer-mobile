import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { useFinance } from '../../context/FinanceContext';
import { useAppTheme, AppTheme } from '../../styles/theme';
import { PDF_PARSE_ENDPOINT } from '../../config/api';

export function FileUpload() {
    const { loadFiles, darkMode, isDemoMode, setIsDemoMode, clearData, setSelectedTimeframe, activeTab, setActiveTab } = useFinance();
    const theme = useAppTheme(darkMode === 'on' ? 'dark' : undefined);
    const styles = getStyles(theme);
    const [isParsing, setIsParsing] = React.useState(false);

    const handleReset = () => {
        Alert.alert(
            'Reset Data',
            'This will permanently delete all uploaded transactions and categories. Are you sure?',
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Reset', style: 'destructive', onPress: clearData }
            ]
        );
    };

    const handleAddFiles = async () => {
        try {
            console.log("Opening document picker...");
            const result = await DocumentPicker.getDocumentAsync({
                type: ['*/*'], // Allow all files to prevent simulator graying out issue
                multiple: false,
                copyToCacheDirectory: true,
            });

            if (result.canceled || !result.assets || result.assets.length === 0) {
                console.log("Document picker cancelled or empty.");
                return;
            }

            setIsParsing(true);
            const asset = result.assets[0]; // Since multiple is false
            console.log(`Selected file: ${asset.name}`);

            const inputFiles = [];
            const isPDF = asset.name.toLowerCase().endsWith('.pdf');

            if (isPDF) {
                // PDF: Send to local Node API server
                const formData = new FormData();
                formData.append('file', {
                    uri: asset.uri,
                    name: asset.name,
                    type: 'application/pdf',
                } as any);

                console.log(`Sending ${asset.name} to: ${PDF_PARSE_ENDPOINT}`);

                const response = await fetch(PDF_PARSE_ENDPOINT, {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'Content-Type': 'multipart/form-data',
                    },
                });

                if (!response.ok) {
                    const text = await response.text();
                    console.error("API error response:", text);
                    throw new Error(`API responded with status ${response.status}: ${text}`);
                }

                const json = await response.json();
                console.log("API json response received", json.success, "Transactions:", json.transactions?.length);
                if (json.success && json.transactions) {
                    inputFiles.push({
                        name: asset.name,
                        size: asset.size,
                        parsedTransactions: json.transactions,
                    });
                } else {
                    throw new Error(json.error || 'Unknown API parse error');
                }
            } else {
                // CSV: Read raw text locally
                console.log("Reading CSV text locally...");
                const rawText = await FileSystem.readAsStringAsync(asset.uri, { encoding: 'utf8' });
                inputFiles.push({
                    name: asset.name,
                    size: asset.size,
                    rawText
                });
            }

            if (inputFiles.length > 0) {
                console.log('Loading files into context...');
                await loadFiles(inputFiles, 'card');
                // Auto-switch to 1Y so all uploaded transactions are visible
                setSelectedTimeframe('1Y');
                console.log('Files loaded successfully.');
            }
        } catch (err) {
            console.error("Document picking error:", err);
            alert("An error occurred while parsing the document.\n\n" + String(err));
        } finally {
            setIsParsing(false);
        }
    };

    return (
        <View style={styles.container}>
            <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.ribbon}
            >
                <TouchableOpacity
                    style={activeTab === 'spending' ? styles.pillActive : styles.pill}
                    onPress={() => setActiveTab('spending')}
                >
                    <Text style={activeTab === 'spending' ? styles.pillActiveText : styles.pillText}>Spending</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={activeTab === 'transactions' ? styles.pillActive : styles.pill}
                    onPress={() => setActiveTab('transactions')}
                >
                    <Text style={activeTab === 'transactions' ? styles.pillActiveText : styles.pillText}>Transactions</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.pill, isParsing && styles.pillDisabled]}
                    onPress={handleAddFiles}
                    disabled={isParsing}
                >
                    <Text style={styles.pillText}>
                        {isParsing ? 'Parsing...' : 'Upload Statements'}
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.pill, isParsing && styles.pillDisabled]}
                    onPress={handleReset}
                    disabled={isParsing}
                >
                    <Text style={styles.pillText}>Reset</Text>
                </TouchableOpacity>
            </ScrollView>
        </View>
    );
}

const getStyles = (theme: AppTheme) => StyleSheet.create({
    container: {
        alignItems: 'center',
        paddingVertical: 12,
        backgroundColor: 'transparent',
    },
    ribbon: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: theme.spacing.lg,
        gap: 8,
    },
    pillActive: {
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
        paddingVertical: 8,
        paddingHorizontal: 20,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.3)',
    },
    pillActiveText: {
        color: '#FFFFFF',
        fontWeight: '700',
        fontSize: 16,
    },
    pill: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 999,
    },
    pillText: {
        color: 'rgba(255, 255, 255, 0.7)',
        fontWeight: '600',
        fontSize: 16,
    },
    pillDisabled: {
        opacity: 0.5,
    }
});

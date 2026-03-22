import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, FlatList, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFinance } from '../../context/FinanceContext';
import { processChatQuery, type ChatMessage } from '../../utils/chatLogic';
import { generateId } from '../../utils/helpers';

export function ChatInterface() {
    const { months } = useFinance();
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([{
        id: 'welcome',
        sender: 'bot',
        text: 'Hi! I can help you analyze your finances. Ask me things like "How much did I spend on Groceries?"',
        timestamp: new Date()
    }]);
    const [inputValue, setInputValue] = useState('');
    const flatListRef = useRef<FlatList>(null);

    const handleSend = () => {
        if (!inputValue.trim()) return;

        const userMsg: ChatMessage = {
            id: generateId(),
            sender: 'user',
            text: inputValue.trim(),
            timestamp: new Date()
        };

        setMessages(prev => [...prev, userMsg]);
        setInputValue('');

        setTimeout(() => {
            const responseText = processChatQuery(userMsg.text, months);
            const botMsg: ChatMessage = {
                id: generateId(),
                sender: 'bot',
                text: responseText,
                timestamp: new Date()
            };
            setMessages(prev => [...prev, botMsg]);
        }, 500);
    };

    const renderItem = ({ item }: { item: ChatMessage }) => {
        const isBot = item.sender === 'bot';
        return (
            <View style={[styles.messageRow, isBot ? styles.botRow : styles.userRow]}>
                <View style={[styles.bubble, isBot ? styles.botBubble : styles.userBubble]}>
                    <Text style={isBot ? styles.botText : styles.userText}>{item.text.replace(/\*\*/g, '')}</Text>
                </View>
            </View>
        );
    };

    return (
        <>
            <TouchableOpacity style={styles.fab} onPress={() => setIsOpen(true)}>
                <Text style={styles.fabText}>💬 Ask AI</Text>
            </TouchableOpacity>

            <Modal visible={isOpen} animationType="slide" presentationStyle="pageSheet">
                <SafeAreaView style={styles.modalContainer}>
                    <View style={styles.header}>
                        <Text style={styles.headerTitle}>FinBot AI</Text>
                        <TouchableOpacity onPress={() => setIsOpen(false)}>
                            <Text style={styles.closeBtn}>Close</Text>
                        </TouchableOpacity>
                    </View>

                    <KeyboardAvoidingView
                        style={{ flex: 1 }}
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    >
                        <FlatList
                            ref={flatListRef}
                            data={messages}
                            keyExtractor={item => item.id}
                            renderItem={renderItem}
                            contentContainerStyle={styles.messageList}
                            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                        />

                        <View style={styles.inputArea}>
                            <TextInput
                                style={styles.input}
                                value={inputValue}
                                onChangeText={setInputValue}
                                placeholder="Ask about your spending..."
                                placeholderTextColor="#86868b"
                                onSubmitEditing={handleSend}
                                returnKeyType="send"
                            />
                            <TouchableOpacity style={[styles.sendBtn, !inputValue.trim() && styles.sendBtnDisabled]} onPress={handleSend} disabled={!inputValue.trim()}>
                                <Text style={styles.sendBtnText}>➤</Text>
                            </TouchableOpacity>
                        </View>
                    </KeyboardAvoidingView>
                </SafeAreaView>
            </Modal>
        </>
    );
}

const styles = StyleSheet.create({
    fab: {
        position: 'absolute',
        bottom: 30,
        right: 20,
        backgroundColor: '#007AFF',
        paddingVertical: 14,
        paddingHorizontal: 22,
        borderRadius: 999,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 5,
    },
    fabText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 16,
    },
    modalContainer: {
        flex: 1,
        backgroundColor: '#fcfcfd',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(0,0,0,0.05)',
        backgroundColor: '#fff',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
    },
    closeBtn: {
        fontSize: 16,
        color: '#007AFF',
        fontWeight: '500',
    },
    messageList: {
        padding: 16,
        gap: 12,
    },
    messageRow: {
        flexDirection: 'row',
        marginBottom: 12,
    },
    botRow: {
        justifyContent: 'flex-start',
    },
    userRow: {
        justifyContent: 'flex-end',
    },
    bubble: {
        maxWidth: '85%',
        padding: 14,
        borderRadius: 20,
    },
    botBubble: {
        backgroundColor: '#ffffff',
        borderBottomLeftRadius: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
    },
    userBubble: {
        backgroundColor: '#007AFF',
        borderBottomRightRadius: 4,
    },
    botText: {
        color: '#1d1d1f',
        fontSize: 15,
        lineHeight: 22,
    },
    userText: {
        color: '#ffffff',
        fontSize: 15,
        lineHeight: 22,
    },
    inputArea: {
        flexDirection: 'row',
        padding: 12,
        paddingBottom: Platform.OS === 'ios' ? 24 : 12,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: 'rgba(0,0,0,0.05)',
        alignItems: 'center',
    },
    input: {
        flex: 1,
        backgroundColor: '#f5f5f7',
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 15,
        marginRight: 10,
    },
    sendBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#007AFF',
        justifyContent: 'center',
        alignItems: 'center',
    },
    sendBtnDisabled: {
        backgroundColor: '#a1caff',
    },
    sendBtnText: {
        color: '#fff',
        fontSize: 18,
    }
});

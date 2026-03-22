import React, { useState, useRef, useEffect } from 'react';
import {
    Modal, View, Text, TextInput, TouchableOpacity,
    FlatList, KeyboardAvoidingView, Platform, StyleSheet, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFinance } from '../../context/FinanceContext';
import { useAppTheme, AppTheme } from '../../styles/theme';
import { processChatQuery, generateId, ChatMessage } from '../../utils/chatLogic';

interface Props {
    visible: boolean;
    onClose: () => void;
}

const WELCOME: ChatMessage = {
    id: 'welcome',
    sender: 'bot',
    text: "Hi! I can help you analyze your spending.\n\nTry asking:\n• \"What are my top categories this month?\"\n• \"How much did I spend on groceries last 3 months?\"\n• \"What was my biggest purchase last month?\"\n• \"Top merchants this year?\"",
    timestamp: new Date(),
};

// Render **bold** markdown inline
function BoldText({ text, style }: { text: string; style: any }) {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return (
        <Text style={style}>
            {parts.map((part, i) =>
                part.startsWith('**') && part.endsWith('**')
                    ? <Text key={i} style={{ fontWeight: '700' }}>{part.slice(2, -2)}</Text>
                    : part
            )}
        </Text>
    );
}

export function AIChatModal({ visible, onClose }: Props) {
    const { months, darkMode } = useFinance();
    const theme = useAppTheme(darkMode === 'on' ? 'dark' : undefined);
    const styles = getStyles(theme);

    const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
    const [input, setInput] = useState('');
    const [isThinking, setIsThinking] = useState(false);
    const listRef = useRef<FlatList>(null);

    // Scroll to bottom when new messages arrive
    useEffect(() => {
        if (messages.length > 0) {
            setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
        }
    }, [messages]);

    const handleSend = () => {
        const q = input.trim();
        if (!q) return;

        const userMsg: ChatMessage = { id: generateId(), sender: 'user', text: q, timestamp: new Date() };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsThinking(true);

        setTimeout(() => {
            const response = processChatQuery(q, months);
            const botMsg: ChatMessage = { id: generateId(), sender: 'bot', text: response, timestamp: new Date() };
            setMessages(prev => [...prev, botMsg]);
            setIsThinking(false);
        }, 600);
    };

    const renderItem = ({ item }: { item: ChatMessage }) => {
        const isBot = item.sender === 'bot';
        const time = item.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        return (
            <View style={[styles.messageRow, isBot ? styles.botRow : styles.userRow]}>
                {isBot && (
                    <View style={styles.avatar}>
                        <Feather name="cpu" size={14} color="#fff" />
                    </View>
                )}
                <View style={[styles.bubble, isBot ? styles.botBubble : styles.userBubble]}>
                    <BoldText
                        text={item.text}
                        style={[styles.bubbleText, isBot ? styles.botText : styles.userText]}
                    />
                    <Text style={styles.timeText}>{time}</Text>
                </View>
            </View>
        );
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            presentationStyle="fullScreen"
            onRequestClose={onClose}
        >
            <SafeAreaView style={{ flex: 1 }}>
                <LinearGradient
                    colors={['#02341D', '#07824B', theme.colors.background, theme.colors.background]}
                    locations={[0, 0.15, 0.4, 1]}
                    style={StyleSheet.absoluteFillObject}
                />
                <KeyboardAvoidingView
                    style={{ flex: 1 }}
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                >
                    <View style={styles.container}>
                        {/* Header */}
                        <View style={styles.header}>
                            <View style={styles.headerLeft}>
                                <View style={styles.headerIcon}>
                                    <Feather name="cpu" size={18} color="#fff" />
                                </View>
                                <View>
                                    <Text style={styles.headerTitle}>Leger AI</Text>
                                    <Text style={styles.headerSub}>Spending analyst</Text>
                                </View>
                            </View>
                            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                                <Feather name="x" size={24} color="#FFFFFF" />
                            </TouchableOpacity>
                        </View>

                        {/* Messages */}
                        <FlatList
                            ref={listRef}
                            data={messages}
                            keyExtractor={m => m.id}
                            renderItem={renderItem}
                            contentContainerStyle={styles.messageList}
                            keyboardShouldPersistTaps="handled"
                            automaticallyAdjustKeyboardInsets={false}
                            ListFooterComponent={
                                isThinking ? (
                                    <View style={[styles.messageRow, styles.botRow]}>
                                        <View style={styles.avatar}>
                                            <Feather name="cpu" size={14} color="#fff" />
                                        </View>
                                        <View style={[styles.bubble, styles.botBubble, styles.thinkingBubble]}>
                                            <ActivityIndicator size="small" color="#2979FF" />
                                        </View>
                                    </View>
                                ) : null
                            }
                        />

                        {/* Input bar */}
                        <View style={styles.inputBar}>
                            <TextInput
                                style={styles.input}
                                value={input}
                                onChangeText={setInput}
                                placeholder="Ask about your spending…"
                                placeholderTextColor={theme.colors.textSecondary}
                                returnKeyType="send"
                                onSubmitEditing={handleSend}
                                multiline={false}
                            />
                            <TouchableOpacity
                                style={[styles.sendBtn, !input.trim() && styles.sendBtnDisabled]}
                                onPress={handleSend}
                                disabled={!input.trim() || isThinking}
                            >
                                <Feather name="send" size={18} color="#fff" />
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </SafeAreaView>
        </Modal>
    );
}

const getStyles = (theme: AppTheme) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'transparent',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 16,
        backgroundColor: 'transparent',
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    headerIcon: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: '#2979FF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        ...theme.typography.headline,
        color: '#FFFFFF',
        fontWeight: '700',
        letterSpacing: 1,
    },
    headerSub: {
        ...theme.typography.caption1,
        color: 'rgba(255, 255, 255, 0.8)',
    },
    closeBtn: {
        padding: 8,
    },
    messageList: {
        paddingHorizontal: 16,
        paddingVertical: 16,
        gap: 12,
    },
    messageRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        marginBottom: 12,
    },
    botRow: {
        alignSelf: 'flex-start',
        maxWidth: '85%',
    },
    userRow: {
        alignSelf: 'flex-end',
        maxWidth: '80%',
        flexDirection: 'row-reverse',
    },
    avatar: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: '#2979FF',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 8,
        marginBottom: 2,
        flexShrink: 0,
    },
    bubble: {
        borderRadius: 18,
        paddingHorizontal: 14,
        paddingVertical: 10,
        flexShrink: 1,
    },
    botBubble: {
        backgroundColor: theme.colors.surface,
        borderBottomLeftRadius: 4,
    },
    userBubble: {
        backgroundColor: '#2979FF',
        borderBottomRightRadius: 4,
    },
    thinkingBubble: {
        paddingVertical: 14,
        paddingHorizontal: 20,
    },
    bubbleText: {
        ...theme.typography.body,
        lineHeight: 22,
    },
    botText: {
        color: theme.colors.textPrimary,
    },
    userText: {
        color: '#fff',
    },
    timeText: {
        ...theme.typography.caption1,
        color: theme.colors.textSecondary,
        marginTop: 4,
        opacity: 0.7,
    },
    inputBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        paddingBottom: 12,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255, 255, 255, 0.2)',
        backgroundColor: 'transparent',
        gap: 10,
    },
    input: {
        flex: 1,
        ...theme.typography.body,
        color: '#FFFFFF',
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
        borderRadius: 24,
        paddingHorizontal: 18,
        paddingVertical: 12,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.3)',
    },
    sendBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#2979FF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    sendBtnDisabled: {
        opacity: 0.4,
    },
});

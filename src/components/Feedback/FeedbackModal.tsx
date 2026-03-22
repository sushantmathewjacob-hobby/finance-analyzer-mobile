import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme, AppTheme } from '../../styles/theme';
import { API_BASE_URL } from '../../config/api';

export function FeedbackModal({ visible, onClose }: { visible: boolean, onClose: () => void }) {
    const theme = useAppTheme();
    const styles = getStyles(theme);
    const [message, setMessage] = useState('');

    const handleSend = async () => {
        if (!message.trim()) {
            Alert.alert("Empty Message", "Please write a message before sending.");
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/api/feedback`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: message.trim() })
            });
            
            if (response.ok) {
                setMessage('');
                onClose();
                Alert.alert("Thank you!", "Your feedback has been submitted successfully.");
            } else {
                Alert.alert("Error", "Failed to send feedback. Please try again later.");
            }
        } catch (err) {
            console.error("Feedback error", err);
            Alert.alert("Network Error", "Could not connect to the server.");
        }
    };

    return (
        <Modal animationType="slide" transparent={false} visible={visible} onRequestClose={onClose}>
            <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                        <Text style={styles.cancelText}>Cancel</Text>
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Feedback</Text>
                    <TouchableOpacity onPress={handleSend}>
                        <Text style={styles.sendText}>Send</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.content}>
                    <TextInput
                        style={styles.textInput}
                        placeholder="What's on your mind?"
                        placeholderTextColor={theme.colors.textMuted}
                        multiline
                        autoFocus
                        value={message}
                        onChangeText={setMessage}
                    />
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const getStyles = (theme: AppTheme) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingTop: 60,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.border,
        backgroundColor: theme.colors.background,
    },
    headerTitle: {
        ...theme.typography.headline,
        color: theme.colors.textPrimary,
        fontWeight: '600',
    },
    cancelText: {
        ...theme.typography.body,
        color: theme.colors.textSecondary,
    },
    sendText: {
        ...theme.typography.body,
        color: '#64B5F6',
        fontWeight: '600',
    },
    content: {
        flex: 1,
        padding: 20,
    },
    textInput: {
        ...theme.typography.title2,
        color: theme.colors.textPrimary,
        flex: 1,
        textAlignVertical: 'top',
    }
});

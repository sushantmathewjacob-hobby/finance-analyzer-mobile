import React from 'react';
import { View, TouchableOpacity, StyleSheet, Text } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../../styles/theme';
import { useFinance } from '../../context/FinanceContext';

interface FloatingAIButtonProps {
    onPress: () => void;
}

export function FloatingAIButton({ onPress }: FloatingAIButtonProps) {
    const { darkMode } = useFinance();
    const theme = useAppTheme(darkMode === 'on' ? 'dark' : undefined);

    return (
        <TouchableOpacity
            style={styles.button}
            onPress={onPress}
            activeOpacity={0.85}
        >
            {/* Gradient-like layered glow */}
            <View style={styles.glow} />
            <Feather name="cpu" size={22} color="#ffffff" />
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    button: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#2979FF',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#2979FF',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.5,
        shadowRadius: 12,
        elevation: 8,
    },
    glow: {
        position: 'absolute',
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: 'rgba(41, 121, 255, 0.3)',
        transform: [{ scale: 1.3 }],
    },
});

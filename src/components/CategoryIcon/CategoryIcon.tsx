import React from 'react';
import { View, Text } from 'react-native';
import { CATEGORY_RULES, UNCATEGORIZED_COLOR } from '../../constants/categories';

interface Props {
    category: string;
    size?: number;
}

function getCategoryColor(category: string): string {
    const rule = CATEGORY_RULES.find(r => r.category === category);
    return rule ? rule.color : UNCATEGORIZED_COLOR;
}

function getInitials(category: string): string {
    return category
        .split(' ')
        .map(word => word[0])
        .join('')
        .substring(0, 2)
        .toUpperCase();
}

export function CategoryIcon({ category, size = 40 }: Props) {
    const color = getCategoryColor(category);
    const initials = getInitials(category);

    return (
        <View
            style={{
                width: size,
                height: size,
                borderRadius: size / 2,
                backgroundColor: color,
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: color,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.4,
                shadowRadius: 4,
                elevation: 4,
            }}
        >
            <Text
                style={{
                    color: '#ffffff',
                    fontSize: size * 0.4,
                    fontWeight: '600',
                }}
            >
                {initials}
            </Text>
        </View>
    );
}

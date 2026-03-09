import { useColorScheme } from 'react-native';

const typography = {
    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    title1: { fontSize: 28, fontWeight: '700' as const, letterSpacing: 0.36 },
    title2: { fontSize: 22, fontWeight: '600' as const, letterSpacing: 0.35 },
    headline: { fontSize: 17, fontWeight: '600' as const, letterSpacing: -0.41 },
    body: { fontSize: 17, fontWeight: '400' as const, letterSpacing: -0.41 },
    subhead: { fontSize: 15, fontWeight: '500' as const, letterSpacing: -0.24 },
    footnote: { fontSize: 13, fontWeight: '400' as const, letterSpacing: -0.08 },
    caption1: { fontSize: 12, fontWeight: '400' as const, letterSpacing: 0 }
};

const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 40 };
const radii = { sm: 8, md: 12, lg: 16, xl: 20, round: 9999 };
const shadows = {
    sm: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 4 },
    md: { shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 16, elevation: 8 }
};

export const lightTheme = {
    colors: {
        background: '#f5f5f7',
        surface: '#ffffff',
        surfaceHover: '#fcfcfd',
        border: '#e5e5ea',
        textPrimary: '#1d1d1f',
        textSecondary: '#86868b',
        textMuted: '#d2d2d7',
        accent: '#007aff',
        accentBg: '#e5f0ff',
        codeBg: '#f5f5f7',
        success: '#34c759',
        warning: '#ff9500',
        danger: '#ff3b30'
    },
    typography: {
        ...typography,
        title1: { ...typography.title1, color: '#1d1d1f' },
        title2: { ...typography.title2, color: '#1d1d1f' },
        headline: { ...typography.headline, color: '#1d1d1f' },
        body: { ...typography.body, color: '#1d1d1f' },
        subhead: { ...typography.subhead, color: '#86868b' },
        footnote: { ...typography.footnote, color: '#86868b' },
        caption1: { ...typography.caption1, color: '#86868b' }
    },
    spacing, radii, shadows
};

export const darkTheme = {
    colors: {
        background: '#0D1321', // Deep navy background
        surface: '#131B2C',    // Dark navy card
        surfaceHover: '#1A243A',
        border: '#1F293F',     // Subtle delineator
        textPrimary: '#FFFFFF',// Pure white
        textSecondary: '#8C9BB4',// Blue-gray muted
        textMuted: '#4F5D7A',
        accent: '#2979FF',     // Vivid blue accent
        accentBg: 'rgba(41, 121, 255, 0.15)',
        codeBg: '#131B2C',
        success: '#39FF14',    // Neon Green
        warning: '#FFD700',    // Neon Yellow
        danger: '#FF073A'      // Neon Red/Pink
    },
    typography: {
        ...typography,
        title1: { ...typography.title1, color: '#FFFFFF' },
        title2: { ...typography.title2, color: '#FFFFFF' },
        headline: { ...typography.headline, color: '#FFFFFF' },
        body: { ...typography.body, color: '#FFFFFF' },
        subhead: { ...typography.subhead, color: '#8C9BB4' },
        footnote: { ...typography.footnote, color: '#8C9BB4' },
        caption1: { ...typography.caption1, color: '#8C9BB4' }
    },
    spacing, radii, shadows
};

export type AppTheme = typeof lightTheme;

export function useAppTheme(forceScheme?: 'light' | 'dark'): AppTheme {
    const systemScheme = useColorScheme();
    const scheme = forceScheme ?? systemScheme;
    return scheme === 'dark' ? darkTheme : lightTheme;
}

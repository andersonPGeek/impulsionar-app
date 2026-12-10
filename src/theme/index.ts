/**
 * Design system ImpulsionAR — extraído de impulsionartalentos.com.br
 * Deep Ocean (hsl 210 78% 23%) e Growth (hsl 145 63% 49%) são as cores da marca,
 * Montserrat nos títulos e Inter no corpo do texto.
 */
export const colors = {
  deepOcean: '#0D3B68',
  deepOceanDark: '#082A4B',
  deepOceanLight: '#1B5A94',
  growth: '#2ECC70',
  growthDark: '#16A34A',
  growthLight: '#4ADE80',
  soft: '#F6F6F9',
  white: '#FFFFFF',
  muted: '#65758B',
  border: '#E1E7EF',
  gold: '#FBBF24',
  goldDark: '#D97706',
  purple: '#9333EA',
  danger: '#EF4444',
  text: '#0D3B68',
  textSoft: '#374151',
} as const;

/** Gradiente da marca, igual ao do site (deep ocean → growth). */
export const brandGradient = [colors.deepOcean, colors.growth] as const;
export const nightGradient = [colors.deepOceanDark, colors.deepOcean, '#11507F'] as const;
export const goldGradient = ['#FDE68A', colors.gold, colors.goldDark] as const;

export const fonts = {
  heading: 'Montserrat_800ExtraBold',
  headingBold: 'Montserrat_700Bold',
  headingSemi: 'Montserrat_600SemiBold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemi: 'Inter_600SemiBold',
} as const;

export const radius = { sm: 8, md: 10, lg: 16, xl: 24, pill: 999 } as const;
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const shadow = {
  card: {
    shadowColor: colors.deepOcean,
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  glow: {
    shadowColor: colors.growth,
    shadowOpacity: 0.5,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
    elevation: 10,
  },
} as const;

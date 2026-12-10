import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { archetypeById, SKIN_TONES, type ArchetypeId } from '@/game/avatars';

type Props = { archetype?: ArchetypeId | null; tone?: number; size?: number; animated?: boolean; ring?: string };

/** Avatar estilo personagem de jogo: retrato em medalhão com acessório do arquétipo. */
export function Avatar({ archetype, tone = 0, size = 56, animated = false, ring = '#FFFFFF' }: Props) {
  const a = archetypeById(archetype);
  const skin = SKIN_TONES[tone] ?? SKIN_TONES[0];
  const reduce = useReducedMotion();
  const bob = useSharedValue(0);

  useEffect(() => {
    if (!animated || reduce) return;
    bob.value = withRepeat(
      withSequence(withTiming(-1.5, { duration: 1600, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 1600, easing: Easing.inOut(Easing.sin) })),
      -1,
    );
  }, [animated, reduce, bob]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: bob.value }] }));
  const gid = `bg-${a.id}`;

  return (
    <View style={{ width: size, height: size }} accessibilityLabel={`Avatar ${a.name}`}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <LinearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={a.bg[0]} />
            <Stop offset="1" stopColor={a.bg[1]} />
          </LinearGradient>
        </Defs>
        <Circle cx="50" cy="50" r="48" fill={`url(#${gid})`} stroke={ring} strokeWidth="4" />
        {/* brilho do medalhão */}
        <Path d="M18 30 A36 36 0 0 1 50 12" stroke="rgba(255,255,255,0.45)" strokeWidth="4" strokeLinecap="round" fill="none" />
      </Svg>
      <Animated.View style={[{ position: 'absolute', inset: 0 }, style]}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Character id={a.id} skin={skin} outfit={a.outfit} accent={a.accent} />
        </Svg>
      </Animated.View>
    </View>
  );
}

function Face({ skin }: { skin: string }) {
  return (
    <G>
      {/* pescoço e cabeça */}
      <Rect x="43" y="58" width="14" height="12" rx="4" fill={skin} />
      <Circle cx="50" cy="46" r="19" fill={skin} />
      {/* orelhas */}
      <Circle cx="31" cy="48" r="4" fill={skin} />
      <Circle cx="69" cy="48" r="4" fill={skin} />
      {/* olhos */}
      <Ellipse cx="43" cy="47" rx="3.2" ry="3.8" fill="#1F2937" />
      <Ellipse cx="57" cy="47" rx="3.2" ry="3.8" fill="#1F2937" />
      <Circle cx="44" cy="45.8" r="1.1" fill="#fff" />
      <Circle cx="58" cy="45.8" r="1.1" fill="#fff" />
      {/* bochechas e sorriso */}
      <Circle cx="38" cy="53" r="2.6" fill="#F87171" opacity={0.35} />
      <Circle cx="62" cy="53" r="2.6" fill="#F87171" opacity={0.35} />
      <Path d="M44 54 Q50 59 56 54" stroke="#7C2D12" strokeWidth="2" strokeLinecap="round" fill="none" />
    </G>
  );
}

function Body({ outfit }: { outfit: string }) {
  return <Path d="M22 98 Q24 70 50 68 Q76 70 78 98 Z" fill={outfit} />;
}

function Character({ id, skin, outfit, accent }: { id: ArchetypeId; skin: string; outfit: string; accent: string }) {
  switch (id) {
    case 'explorador':
      return (
        <G>
          <Body outfit={outfit} />
          <Path d="M40 70 L50 82 L60 70" stroke={accent} strokeWidth="3" fill="none" />
          <Face skin={skin} />
          {/* chapéu de explorador */}
          <Ellipse cx="50" cy="33" rx="27" ry="6" fill="#A16207" />
          <Path d="M34 33 Q36 16 50 16 Q64 16 66 33 Z" fill={accent} />
          <Rect x="35" y="27" width="30" height="4" fill="#78350F" />
          {/* bússola no peito */}
          <Circle cx="62" cy="84" r="5" fill="#FDE68A" stroke="#78350F" strokeWidth="1.5" />
          <Path d="M62 80 L63.5 84 L62 88 L60.5 84 Z" fill="#DC2626" />
        </G>
      );
    case 'estrategista':
      return (
        <G>
          <Body outfit={outfit} />
          <Path d="M44 69 L50 78 L56 69 Z" fill="#fff" />
          <Path d="M48.5 72 L51.5 72 L52 86 L50 89 L48 86 Z" fill={accent} />
          <Face skin={skin} />
          {/* cabelo penteado */}
          <Path d="M31 44 Q30 24 50 24 Q70 24 69 44 Q64 32 52 31 Q42 30 31 44 Z" fill="#3F2A1D" />
          {/* óculos retangulares */}
          <Rect x="37" y="42" width="11" height="9" rx="2" fill="none" stroke="#111827" strokeWidth="2" />
          <Rect x="52" y="42" width="11" height="9" rx="2" fill="none" stroke="#111827" strokeWidth="2" />
          <Path d="M48 46 L52 46" stroke="#111827" strokeWidth="2" />
        </G>
      );
    case 'criativo':
      return (
        <G>
          <Body outfit={outfit} />
          <Path d="M30 90 Q40 80 48 88 Q56 96 66 84" stroke={accent} strokeWidth="4" strokeLinecap="round" fill="none" />
          <Face skin={skin} />
          {/* cabelo ondulado */}
          <Path d="M31 50 Q26 30 42 26 Q50 20 60 26 Q74 30 69 50 Q66 38 58 36 Q48 40 40 36 Q33 40 31 50 Z" fill="#7C2D12" />
          {/* boina */}
          <Path d="M30 33 Q32 18 52 18 Q72 19 70 30 Q60 26 50 28 Q38 29 30 33 Z" fill={accent} />
          <Circle cx="52" cy="17" r="2.5" fill={accent} />
          {/* pincel */}
          <Path d="M72 62 L84 50" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
          <Path d="M84 50 L88 46" stroke="#FDE047" strokeWidth="4" strokeLinecap="round" />
        </G>
      );
    case 'construtor':
      return (
        <G>
          <Body outfit={outfit} />
          {/* colete refletivo */}
          <Path d="M36 74 L36 98 M64 74 L64 98" stroke="#FDE047" strokeWidth="4" />
          <Face skin={skin} />
          {/* capacete */}
          <Path d="M29 38 Q29 18 50 18 Q71 18 71 38 Z" fill={accent} />
          <Rect x="25" y="36" width="50" height="5" rx="2.5" fill="#EAB308" />
          <Rect x="47" y="18" width="6" height="18" rx="2" fill="#EAB308" />
        </G>
      );
    case 'analista':
      return (
        <G>
          <Body outfit={outfit} />
          {/* capuz do moletom */}
          <Path d="M34 70 Q50 80 66 70" stroke="#0F766E" strokeWidth="4" fill="none" />
          {/* mini gráfico */}
          <Rect x="56" y="80" width="3" height="8" fill={accent} />
          <Rect x="61" y="76" width="3" height="12" fill={accent} />
          <Rect x="66" y="82" width="3" height="6" fill={accent} />
          <Face skin={skin} />
          {/* cabelo curto */}
          <Path d="M31 42 Q32 24 50 24 Q68 24 69 42 Q66 30 56 30 Q50 34 44 30 Q34 30 31 42 Z" fill="#111827" />
          {/* óculos redondos */}
          <Circle cx="43" cy="47" r="6" fill="rgba(255,255,255,0.25)" stroke="#111827" strokeWidth="2" />
          <Circle cx="57" cy="47" r="6" fill="rgba(255,255,255,0.25)" stroke="#111827" strokeWidth="2" />
          <Path d="M49 47 L51 47" stroke="#111827" strokeWidth="2" />
        </G>
      );
    case 'comunicador':
      return (
        <G>
          <Body outfit={outfit} />
          <Face skin={skin} />
          {/* cabelo volumoso */}
          <Path d="M28 50 Q22 26 46 22 Q70 20 72 46 Q70 34 60 31 Q50 28 40 32 Q31 36 28 50 Z" fill="#1F2937" />
          {/* headset */}
          <Path d="M30 46 Q30 22 50 22 Q70 22 70 46" stroke={accent} strokeWidth="3.5" fill="none" />
          <Rect x="25" y="42" width="8" height="12" rx="3" fill={accent} />
          <Rect x="67" y="42" width="8" height="12" rx="3" fill={accent} />
          <Path d="M29 54 Q32 62 42 60" stroke={accent} strokeWidth="2.5" fill="none" />
          <Circle cx="43" cy="60" r="2.5" fill="#F43F5E" />
        </G>
      );
    case 'guardiao':
      return (
        <G>
          {/* capa */}
          <Path d="M18 98 Q20 66 50 64 Q80 66 82 98 Z" fill={accent} />
          <Body outfit={outfit} />
          {/* escudo */}
          <Path d="M50 74 L60 78 Q60 90 50 95 Q40 90 40 78 Z" fill="#E5E7EB" stroke={accent} strokeWidth="2" />
          <Path d="M50 79 L52 84 L50 89 L48 84 Z" fill={accent} />
          <Face skin={skin} />
          {/* capuz */}
          <Path d="M27 52 Q24 22 50 20 Q76 22 73 52 Q70 32 50 30 Q30 32 27 52 Z" fill={accent} />
        </G>
      );
    case 'visionario':
      return (
        <G>
          <Body outfit={outfit} />
          <Circle cx="50" cy="84" r="5" fill={accent} />
          <Path d="M50 77 L52 82 L57 82 L53 85 L55 90 L50 87 L45 90 L47 85 L43 82 L48 82 Z" fill="#fff" opacity={0.9} />
          <Face skin={skin} />
          {/* capacete espacial */}
          <Circle cx="50" cy="46" r="25" fill="rgba(191,219,254,0.25)" stroke="#E0E7FF" strokeWidth="3" />
          <Path d="M33 34 Q40 26 50 25" stroke="rgba(255,255,255,0.8)" strokeWidth="3" strokeLinecap="round" fill="none" />
          <Circle cx="50" cy="20" r="3" fill={accent} />
        </G>
      );
  }
}

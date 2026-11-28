import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import type { ArtKey } from '@/sim/types';
import { useTheme } from '@/theme';

type Props = { art: ArtKey; width?: number | string; height?: number | string; backdrop?: boolean };

function Backdrop({ id, from, to }: { id: string; from: string; to: string }) {
  return (
    <>
      <Defs>
        <RadialGradient id={`bg-${id}`} cx="50%" cy="42%" r="70%">
          <Stop offset="0" stopColor={from} />
          <Stop offset="1" stopColor={to} />
        </RadialGradient>
      </Defs>
      <Rect width="400" height="300" fill={`url(#bg-${id})`} />
      <Ellipse cx="200" cy="262" rx="130" ry="12" fill="#000" opacity={0.28} />
    </>
  );
}

function Watch({
  dial,
  lume,
  metal,
  strap,
}: {
  dial: string;
  lume: string;
  metal: string;
  strap: 'bracelet' | 'leather';
}) {
  const strapFill = strap === 'leather' ? '#5A3A22' : metal;
  return (
    <G>
      <Defs>
        <LinearGradient id={`metal-${dial}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.9} />
          <Stop offset="0.5" stopColor={metal} />
          <Stop offset="1" stopColor="#555" />
        </LinearGradient>
      </Defs>
      <Path d="M170 20 h60 l8 80 h-76 z" fill={strapFill} />
      <Path d="M162 200 h76 l-8 80 h-60 z" fill={strapFill} />
      {strap === 'bracelet' &&
        [30, 50, 70, 90, 210, 230, 250, 270].map((y) => (
          <Line key={y} x1="166" y1={y} x2="234" y2={y} stroke="#00000055" strokeWidth={2} />
        ))}
      {strap === 'leather' && (
        <Path d="M175 230 h50 M178 255 h44" stroke="#00000044" strokeWidth={2} />
      )}
      <Rect x="262" y="140" width="16" height="22" rx="4" fill={metal} />
      <Circle cx="200" cy="150" r="78" fill={`url(#metal-${dial})`} />
      <Circle cx="200" cy="150" r="68" fill="#111" />
      <Circle cx="200" cy="150" r="60" fill={dial} />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i * Math.PI) / 6;
        const r1 = i % 3 === 0 ? 44 : 49;
        return (
          <Line
            key={i}
            x1={200 + Math.sin(a) * r1}
            y1={150 - Math.cos(a) * r1}
            x2={200 + Math.sin(a) * 55}
            y2={150 - Math.cos(a) * 55}
            stroke={lume}
            strokeWidth={i % 3 === 0 ? 5 : 3}
            strokeLinecap="round"
          />
        );
      })}
      <Line
        x1="200"
        y1="150"
        x2="226"
        y2="128"
        stroke={lume}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <Line
        x1="200"
        y1="150"
        x2="190"
        y2="102"
        stroke={lume}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <Line
        x1="200"
        y1="150"
        x2="168"
        y2="180"
        stroke="#C8FF00"
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Circle cx="200" cy="150" r="5" fill={lume} />
      <Path
        d="M150 112 a70 70 0 0 1 60 -30"
        stroke="#fff"
        strokeOpacity={0.18}
        strokeWidth={6}
        fill="none"
      />
    </G>
  );
}

function Chrono() {
  return (
    <G>
      <Path d="M168 18 h64 l8 84 h-80 z" fill="#B9BCC0" />
      <Path d="M160 198 h80 l-8 84 h-64 z" fill="#B9BCC0" />
      {[34, 56, 78, 222, 244, 266].map((y) => (
        <Line key={y} x1="166" y1={y} x2="234" y2={y} stroke="#00000040" strokeWidth={2} />
      ))}
      <Rect x="262" y="104" width="14" height="18" rx="3" fill="#A9ACB0" />
      <Rect x="264" y="142" width="16" height="18" rx="4" fill="#A9ACB0" />
      <Rect x="262" y="180" width="14" height="18" rx="3" fill="#A9ACB0" />
      <Circle cx="200" cy="150" r="80" fill="#D6D8DB" />
      <Circle cx="200" cy="150" r="70" fill="#1A1A1A" />
      <Circle cx="200" cy="150" r="62" fill="#F3F1EA" />
      {[
        [175, 150],
        [225, 150],
        [200, 178],
      ].map(([x, y]) => (
        <G key={`${x}-${y}`}>
          <Circle cx={x} cy={y} r="14" fill="#141414" />
          <Line
            x1={x}
            y1={y}
            x2={x! + 6}
            y2={y! - 9}
            stroke="#fff"
            strokeWidth={2}
            strokeLinecap="round"
          />
        </G>
      ))}
      <Line
        x1="200"
        y1="150"
        x2="200"
        y2="96"
        stroke="#141414"
        strokeWidth={4}
        strokeLinecap="round"
      />
      <Line
        x1="200"
        y1="150"
        x2="238"
        y2="122"
        stroke="#141414"
        strokeWidth={5}
        strokeLinecap="round"
      />
      <Line x1="200" y1="150" x2="200" y2="208" stroke="#FF2D8A" strokeWidth={2} />
      <Circle cx="200" cy="150" r="4" fill="#141414" />
    </G>
  );
}

function Sneaker({
  upper,
  accent,
  sole,
  high,
}: {
  upper: string;
  accent: string;
  sole: string;
  high: boolean;
}) {
  const top = high ? 70 : 118;
  return (
    <G>
      <Path
        d="M58 226 q-6 -24 18 -30 l262 -2 q34 2 30 30 q-2 14 -24 16 h-268 q-16 0 -18 -14z"
        fill={sole}
      />
      <Path d="M62 222 h300" stroke="#00000033" strokeWidth={3} />
      <Path
        d={`M76 198 q-4 -48 26 -70 l${high ? 30 : 40} -${high ? 50 : 6} q26 -${high ? 8 : 4} 52 6 l40 46 q60 16 104 34 q20 10 20 32 z`}
        fill={upper}
      />
      <Path
        d={`M118 ${top + 6} q20 -8 44 4 l34 46 q-40 4 -70 -10 z`}
        fill={accent}
        opacity={0.95}
      />
      <Path
        d="M86 198 q10 -30 46 -34 q40 26 116 22 q40 -2 98 12"
        stroke={accent}
        strokeWidth={14}
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d="M300 180 q22 6 42 18"
        stroke={accent}
        strokeWidth={10}
        fill="none"
        strokeLinecap="round"
      />
      {[0, 1, 2, 3, 4].map((i) => (
        <Line
          key={i}
          x1={168 + i * 14}
          y1={top + 40 + i * 9}
          x2={186 + i * 14}
          y2={top + 30 + i * 9}
          stroke="#F5F5F5"
          strokeWidth={4}
          strokeLinecap="round"
        />
      ))}
      {high && (
        <Path
          d="M110 82 q24 -14 50 -4"
          stroke="#00000044"
          strokeWidth={6}
          fill="none"
          strokeLinecap="round"
        />
      )}
    </G>
  );
}

function Slab() {
  return (
    <G>
      <Rect x="128" y="22" width="144" height="236" rx="10" fill="#E9EEF2" opacity={0.95} />
      <Rect
        x="128"
        y="22"
        width="144"
        height="236"
        rx="10"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={3}
      />
      <Rect x="140" y="34" width="120" height="40" rx="4" fill="#FFFFFF" />
      <Rect
        x="140"
        y="34"
        width="120"
        height="40"
        rx="4"
        fill="none"
        stroke="#FF2D8A"
        strokeWidth={2}
      />
      <Rect x="148" y="42" width="62" height="5" rx="2" fill="#141414" />
      <Rect x="148" y="52" width="48" height="5" rx="2" fill="#141414" opacity={0.6} />
      <Rect x="148" y="62" width="34" height="4" rx="2" fill="#141414" opacity={0.4} />
      <Rect x="226" y="40" width="26" height="28" rx="3" fill="#141414" />
      <Path d="M234 48 h10 l-6 14" stroke="#fff" strokeWidth={3} fill="none" />
      <Rect x="146" y="84" width="108" height="160" rx="4" fill="#141414" />
      <Rect x="152" y="90" width="96" height="120" rx="3" fill="#1F2A44" />
      <Circle cx="200" cy="128" r="22" fill="#C8FF00" opacity={0.9} />
      <Path d="M168 210 q14 -50 32 -52 q18 2 32 52 z" fill="#F3F1EA" />
      <Circle cx="200" cy="148" r="12" fill="#F3F1EA" />
      <Rect x="152" y="216" width="96" height="10" rx="2" fill="#F3F1EA" />
      <Rect x="152" y="230" width="60" height="6" rx="2" fill="#8A8A8A" />
      <Path d="M136 30 l40 0 l-40 70 z" fill="#FFFFFF" opacity={0.22} />
    </G>
  );
}

function Booster() {
  return (
    <G>
      <Path d="M90 110 l110 -50 l110 50 l-110 50 z" fill="#2A2A2A" />
      <Path d="M90 110 v110 l110 50 v-110 z" fill="#1E1E1E" />
      <Path d="M310 110 v110 l-110 50 v-110 z" fill="#141414" />
      <Path d="M108 120 v80 l80 36 v-80 z" fill="#FF2D8A" opacity={0.85} />
      <Path d="M212 156 l80 -36 v80 l-80 36 z" fill="#C8FF00" opacity={0.85} />
      <Circle cx="148" cy="172" r="18" fill="#FFFFFF" opacity={0.85} />
      <Path d="M236 186 l12 -26 l12 18 l12 -22" stroke="#141414" strokeWidth={5} fill="none" />
      <Path
        d="M90 110 l110 -50 l110 50"
        stroke="#FFFFFF"
        strokeOpacity={0.35}
        strokeWidth={2}
        fill="none"
      />
      <Path d="M150 88 l60 -26 l14 6 l-60 26 z" fill="#FFFFFF" opacity={0.18} />
    </G>
  );
}

function Hoodie() {
  return (
    <G>
      <Path
        d="M140 60 q60 -40 120 0 l60 34 l26 110 l-36 8 l-14 -62 v112 h-192 v-112 l-14 62 l-36 -8 l26 -110 z"
        fill="#1C1C1C"
      />
      <Path d="M150 62 q50 60 100 0 q-12 46 -50 50 q-38 -4 -50 -50z" fill="#0F0F0F" />
      <Line
        x1="186"
        y1="110"
        x2="182"
        y2="160"
        stroke="#E5E5E5"
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Line
        x1="214"
        y1="110"
        x2="218"
        y2="160"
        stroke="#E5E5E5"
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Path d="M150 200 h100 l14 46 h-128 z" fill="#161616" stroke="#2C2C2C" strokeWidth={2} />
      <Path d="M104 262 h192" stroke="#2C2C2C" strokeWidth={8} />
      <Rect x="186" y="170" width="28" height="10" rx="2" fill="#C8FF00" />
    </G>
  );
}

function Bag() {
  return (
    <G>
      <Path d="M120 150 q80 -170 160 0" stroke="#C9A77C" strokeWidth={8} fill="none" />
      <Rect x="104" y="140" width="192" height="120" rx="22" fill="#EDE3D1" />
      <Path d="M104 162 q0 -22 22 -22 h148 q22 0 22 22 v34 q-96 30 -192 0 z" fill="#E1D4BD" />
      <Rect x="186" y="186" width="28" height="22" rx="5" fill="#D4AF37" />
      <Rect x="194" y="192" width="12" height="10" rx="2" fill="#B8912A" />
      <Path d="M112 250 h176" stroke="#00000018" strokeWidth={3} />
      <Path
        d="M120 150 q20 -6 40 -4"
        stroke="#FFFFFF"
        strokeOpacity={0.5}
        strokeWidth={4}
        fill="none"
        strokeLinecap="round"
      />
    </G>
  );
}

function Jacket() {
  return (
    <G>
      <Path
        d="M140 56 l60 20 l60 -20 l66 40 l30 136 l-40 6 l-24 -96 v124 h-184 v-124 l-24 96 l-40 -6 l30 -136 z"
        fill="#E9E4D8"
      />
      <Path d="M140 56 l60 20 l60 -20 l14 10 v196 h-148 v-196 z" fill="#123B2A" />
      <Path d="M170 58 l30 40 l30 -40" stroke="#E9E4D8" strokeWidth={8} fill="none" />
      {[112, 140, 168, 196, 224].map((y) => (
        <Circle key={y} cx="200" cy={y} r="4" fill="#E9E4D8" />
      ))}
      <Path d="M126 262 h148" stroke="#E9E4D8" strokeWidth={10} />
      <Path d="M150 120 h30 v14 h-16 v8 h12 v14 h-12 v24 h-14z" fill="#E9E4D8" />
    </G>
  );
}

function Headphones() {
  return (
    <G>
      <Path
        d="M110 170 q0 -120 90 -120 q90 0 90 120"
        stroke="#2A2A2A"
        strokeWidth={18}
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d="M118 160 q0 -100 82 -100 q82 0 82 100"
        stroke="#3A3A3A"
        strokeWidth={4}
        fill="none"
      />
      <Rect x="86" y="150" width="64" height="100" rx="30" fill="#1B1B1B" />
      <Rect x="250" y="150" width="64" height="100" rx="30" fill="#1B1B1B" />
      <Rect x="132" y="162" width="20" height="76" rx="10" fill="#2E2E2E" />
      <Rect x="248" y="162" width="20" height="76" rx="10" fill="#2E2E2E" />
      <Circle cx="118" cy="226" r="3" fill="#C8FF00" />
      <Path
        d="M96 168 q8 -10 20 -10"
        stroke="#FFFFFF"
        strokeOpacity={0.3}
        strokeWidth={4}
        fill="none"
        strokeLinecap="round"
      />
    </G>
  );
}

function Camera() {
  return (
    <G>
      <Rect x="96" y="80" width="208" height="170" rx="26" fill="#F2F2F2" />
      <Rect x="96" y="200" width="208" height="50" rx="0" fill="#E2E2E2" />
      <Path d="M96 224 v0 q0 26 26 26 h156 q26 0 26 -26" fill="#E2E2E2" />
      <Rect x="120" y="96" width="44" height="28" rx="6" fill="#1A1A1A" />
      <Rect x="248" y="96" width="36" height="24" rx="6" fill="#2A2A2A" />
      <Circle cx="200" cy="156" r="52" fill="#1A1A1A" />
      <Circle cx="200" cy="156" r="38" fill="#2B2B2B" />
      <Circle cx="200" cy="156" r="22" fill="#0D0D0D" />
      <Circle cx="190" cy="146" r="7" fill="#FFFFFF" opacity={0.35} />
      <Rect x="150" y="226" width="100" height="6" rx="3" fill="#1A1A1A" />
      {['#FF2D8A', '#C8FF00', '#FFFFFF'].map((c, i) => (
        <Rect
          key={c}
          x={110 + i * 14}
          y="210"
          width="10"
          height="26"
          rx="2"
          fill={c}
          opacity={0.9}
        />
      ))}
    </G>
  );
}

function Console() {
  return (
    <G>
      <Rect x="70" y="100" width="56" height="130" rx="24" fill="#F2F2F2" />
      <Rect x="274" y="100" width="56" height="130" rx="24" fill="#F2F2F2" />
      <Rect x="120" y="96" width="160" height="138" rx="12" fill="#1A1A1A" />
      <Rect x="132" y="108" width="136" height="114" rx="6" fill="#232F3E" />
      <Path d="M132 190 l40 -36 l30 24 l26 -18 l40 30 v32 h-136z" fill="#C8FF00" opacity={0.8} />
      <Circle cx="166" cy="138" r="10" fill="#FF2D8A" opacity={0.9} />
      <Circle cx="98" cy="140" r="12" fill="#2A2A2A" />
      <Circle cx="302" cy="190" r="12" fill="#2A2A2A" />
      {[
        [302, 132],
        [314, 144],
        [290, 144],
        [302, 156],
      ].map(([x, y]) => (
        <Circle key={`${x}-${y}`} cx={x} cy={y} r="5" fill="#2A2A2A" />
      ))}
      <Path d="M92 186 h12 M98 180 v12" stroke="#2A2A2A" strokeWidth={6} strokeLinecap="round" />
    </G>
  );
}

function Lamp() {
  return (
    <G>
      <Path d="M140 70 l90 -30 l30 70 l-110 20 z" fill="#C9A24A" />
      <Path d="M150 72 l78 -26" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={4} />
      <Ellipse cx="205" cy="122" rx="30" ry="8" fill="#FFF6C8" opacity={0.9} />
      <Line
        x1="200"
        y1="125"
        x2="170"
        y2="230"
        stroke="#B8912A"
        strokeWidth={8}
        strokeLinecap="round"
      />
      <Circle cx="170" cy="230" r="8" fill="#B8912A" />
      <Ellipse cx="185" cy="252" rx="56" ry="10" fill="#8C6D1F" />
      <Rect x="129" y="242" width="112" height="10" rx="5" fill="#B8912A" />
    </G>
  );
}

function Perfume() {
  return (
    <G>
      <Rect x="175" y="52" width="50" height="36" rx="6" fill="#1A1A1A" />
      <Rect x="188" y="88" width="24" height="16" fill="#C9A24A" />
      <Rect x="130" y="104" width="140" height="150" rx="22" fill="#F2D7B6" opacity={0.92} />
      <Rect x="142" y="116" width="116" height="126" rx="16" fill="#E8B985" opacity={0.85} />
      <Rect x="158" y="160" width="84" height="40" rx="4" fill="#FFFFFF" />
      <Rect x="170" y="172" width="60" height="5" rx="2" fill="#141414" />
      <Rect x="178" y="184" width="44" height="4" rx="2" fill="#141414" opacity={0.5} />
      <Path
        d="M144 120 q6 60 0 118"
        stroke="#FFFFFF"
        strokeOpacity={0.6}
        strokeWidth={6}
        fill="none"
        strokeLinecap="round"
      />
    </G>
  );
}

function Skateboard() {
  return (
    <G>
      <Rect
        x="70"
        y="120"
        width="260"
        height="56"
        rx="28"
        fill="#141414"
        transform="rotate(-12 200 148)"
      />
      <Rect
        x="86"
        y="128"
        width="228"
        height="40"
        rx="20"
        fill="#C8FF00"
        transform="rotate(-12 200 148)"
      />
      <Path
        d="M150 150 l30 -20 l20 26 l30 -24"
        stroke="#141414"
        strokeWidth={8}
        fill="none"
        transform="rotate(-12 200 148)"
      />
      <Circle cx="120" cy="206" r="16" fill="#F3F1EA" />
      <Circle cx="290" cy="170" r="16" fill="#F3F1EA" />
      <Circle cx="120" cy="206" r="6" fill="#8A8A8A" />
      <Circle cx="290" cy="170" r="6" fill="#8A8A8A" />
    </G>
  );
}

function Figure() {
  return (
    <G>
      <Rect x="120" y="40" width="160" height="220" rx="12" fill="#F4F4F4" />
      <Rect x="132" y="52" width="136" height="168" rx="8" fill="#1F2A44" />
      <Circle cx="200" cy="100" r="26" fill="#F2C9A0" />
      <Path d="M174 92 q26 -30 52 0 v-10 q-26 -24 -52 0z" fill="#141414" />
      <Rect x="172" y="128" width="56" height="64" rx="12" fill="#FF2D8A" />
      <Rect x="176" y="190" width="18" height="26" rx="4" fill="#141414" />
      <Rect x="206" y="190" width="18" height="26" rx="4" fill="#141414" />
      <Rect x="150" y="230" width="100" height="10" rx="3" fill="#141414" />
      <Rect x="170" y="244" width="60" height="6" rx="3" fill="#8A8A8A" />
    </G>
  );
}

function Vinyl() {
  return (
    <G>
      <Rect x="70" y="60" width="180" height="180" rx="6" fill="#E9D8B8" />
      <Rect x="86" y="76" width="148" height="148" fill="#2B3A55" />
      <Circle cx="160" cy="150" r="46" fill="#F3A64A" />
      <Circle cx="250" cy="150" r="92" fill="#111111" />
      {[80, 68, 56].map((r) => (
        <Circle key={r} cx="250" cy="150" r={r} fill="none" stroke="#2A2A2A" strokeWidth={2} />
      ))}
      <Circle cx="250" cy="150" r="30" fill="#C8FF00" />
      <Circle cx="250" cy="150" r="4" fill="#111111" />
      <Path
        d="M190 90 a80 80 0 0 1 60 -26"
        stroke="#FFFFFF"
        strokeOpacity={0.15}
        strokeWidth={8}
        fill="none"
      />
    </G>
  );
}

function Print() {
  return (
    <G>
      <Rect x="110" y="40" width="180" height="230" fill="#141414" />
      <Rect x="122" y="52" width="156" height="206" fill="#F3F1EA" />
      <Circle cx="200" cy="130" r="48" fill="#FF2D8A" />
      <Rect x="140" y="160" width="120" height="60" fill="#1F2A44" opacity={0.9} />
      <Path d="M140 220 l40 -40 l30 26 l20 -16 l30 30z" fill="#C8FF00" />
      <Rect x="236" y="240" width="32" height="4" rx="2" fill="#141414" opacity={0.6} />
    </G>
  );
}

function RingArt() {
  return (
    <G>
      <Ellipse cx="200" cy="190" rx="78" ry="64" fill="none" stroke="#D4AF37" strokeWidth={22} />
      <Ellipse
        cx="200"
        cy="190"
        rx="78"
        ry="64"
        fill="none"
        stroke="#FFF1B8"
        strokeOpacity={0.5}
        strokeWidth={4}
      />
      <Path d="M170 110 l30 -40 l30 40 l-30 22z" fill="#DDEBFF" />
      <Path d="M170 110 l30 22 l30 -22" fill="#B9D3F5" />
      <Path d="M186 92 l14 -18" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" />
    </G>
  );
}

function Sunglasses() {
  return (
    <G>
      <Path d="M70 120 h260" stroke="#5A3A22" strokeWidth={10} strokeLinecap="round" />
      <Rect x="80" y="112" width="104" height="80" rx="34" fill="#6B4423" />
      <Rect x="216" y="112" width="104" height="80" rx="34" fill="#6B4423" />
      <Rect x="90" y="122" width="84" height="60" rx="26" fill="#1A1A1A" />
      <Rect x="226" y="122" width="84" height="60" rx="26" fill="#1A1A1A" />
      <Path d="M184 132 q16 -10 32 0" stroke="#6B4423" strokeWidth={10} fill="none" />
      <Path
        d="M100 134 l30 -6"
        stroke="#FFFFFF"
        strokeOpacity={0.4}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <Path
        d="M236 134 l30 -6"
        stroke="#FFFFFF"
        strokeOpacity={0.4}
        strokeWidth={5}
        strokeLinecap="round"
      />
    </G>
  );
}

function Guitar() {
  return (
    <G transform="rotate(-28 200 150)">
      <Rect x="192" y="20" width="16" height="140" fill="#3A2614" />
      <Rect x="186" y="10" width="28" height="26" rx="4" fill="#141414" />
      <Path
        d="M200 150 c-60 0 -70 40 -50 64 c-30 30 -10 76 50 76 c60 0 80 -46 50 -76 c20 -24 10 -64 -50 -64z"
        fill="#C2410C"
      />
      <Path
        d="M200 165 c-40 0 -50 30 -36 48 c-22 24 -6 60 36 60 c42 0 58 -36 36 -60 c14 -18 4 -48 -36 -48z"
        fill="#F59E0B"
        opacity={0.75}
      />
      <Rect x="180" y="226" width="40" height="8" rx="2" fill="#141414" />
      <Circle cx="200" cy="200" r="10" fill="#141414" />
    </G>
  );
}

function Comic() {
  return (
    <G>
      <Rect x="128" y="22" width="144" height="236" rx="10" fill="#E9EEF2" opacity={0.95} />
      <Rect
        x="140"
        y="34"
        width="120"
        height="30"
        rx="4"
        fill="#FFFFFF"
        stroke="#1F6FEB"
        strokeWidth={2}
      />
      <Rect x="226" y="38" width="26" height="22" rx="3" fill="#1F6FEB" />
      <Rect x="146" y="74" width="108" height="170" fill="#FFD43B" />
      <Rect x="152" y="80" width="96" height="28" fill="#E03131" />
      <Path d="M160 90 h80" stroke="#FFFFFF" strokeWidth={6} />
      <Circle cx="200" cy="160" r="30" fill="#1F2A44" />
      <Path d="M170 230 l30 -50 l30 50z" fill="#E03131" />
    </G>
  );
}

function Chair() {
  return (
    <G>
      <Path d="M130 80 q70 -40 140 0 v90 h-140z" fill="#8B5A2B" />
      <Path d="M140 92 q60 -30 120 0 v70 h-120z" fill="#2B2B2B" />
      <Rect x="120" y="160" width="160" height="34" rx="12" fill="#2B2B2B" />
      <Path
        d="M136 194 l-14 66 M264 194 l14 66 M170 194 l-6 60 M230 194 l6 60"
        stroke="#8B5A2B"
        strokeWidth={10}
        strokeLinecap="round"
      />
    </G>
  );
}

function Jersey() {
  return (
    <G>
      <Path
        d="M150 50 q50 26 100 0 l70 34 l-24 60 l-30 -12 v126 h-132 v-126 l-30 12 l-24 -60z"
        fill="#F5F5F5"
      />
      <Path d="M150 50 q50 26 100 0 l-10 -4 q-40 20 -80 0z" fill="#141414" />
      <Path d="M134 120 v140 M266 120 v140" stroke="#C8FF00" strokeWidth={10} />
      <Path d="M182 120 h36 l-6 18 h-10 l-6 60" stroke="#141414" strokeWidth={12} fill="none" />
      <Rect x="176" y="214" width="48" height="8" rx="3" fill="#141414" opacity={0.6} />
    </G>
  );
}

const renderers: Record<ArtKey, () => React.ReactElement> = {
  'watch-diver': () => <Watch dial="#1E4D3A" lume="#F3F1EA" metal="#C9CCD0" strap="bracelet" />,
  'watch-dress': () => <Watch dial="#F3EAD7" lume="#3A2E1E" metal="#D4AF37" strap="leather" />,
  'watch-chrono': () => <Chrono />,
  'sneaker-high': () => <Sneaker upper="#F5F5F5" accent="#C8102E" sole="#F0EDE6" high />,
  'sneaker-low': () => <Sneaker upper="#1A1A1A" accent="#C8FF00" sole="#F5F5F5" high={false} />,
  'sneaker-runner': () => <Sneaker upper="#D9D6CF" accent="#9A9A9A" sole="#B5865A" high={false} />,
  slab: () => <Slab />,
  booster: () => <Booster />,
  hoodie: () => <Hoodie />,
  bag: () => <Bag />,
  jacket: () => <Jacket />,
  headphones: () => <Headphones />,
  camera: () => <Camera />,
  console: () => <Console />,
  lamp: () => <Lamp />,
  perfume: () => <Perfume />,
  skateboard: () => <Skateboard />,
  figure: () => <Figure />,
  vinyl: () => <Vinyl />,
  print: () => <Print />,
  ring: () => <RingArt />,
  sunglasses: () => <Sunglasses />,
  guitar: () => <Guitar />,
  comic: () => <Comic />,
  chair: () => <Chair />,
  jersey: () => <Jersey />,
};

export const ItemArt = memo(function ItemArt({
  art,
  width = '100%',
  height = '100%',
  backdrop = true,
}: Props) {
  const { c } = useTheme();
  const render = renderers[art] ?? renderers.camera;
  return (
    <View style={{ width: width as number, height: height as number }}>
      {backdrop ? (
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 400 300"
          preserveAspectRatio="none"
          style={StyleSheet.absoluteFill}
        >
          <Backdrop id={`${art}-${c.backdropTo}`} from={c.backdropFrom} to={c.backdropTo} />
        </Svg>
      ) : null}
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 400 300"
        preserveAspectRatio="xMidYMid meet"
        style={StyleSheet.absoluteFill}
      >
        {render()}
      </Svg>
    </View>
  );
});

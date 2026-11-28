import { useState } from 'react';
import { TextInput, View, type KeyboardTypeOptions, type TextInputProps } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { fonts, makeStyles, radius, space, useTheme } from '@/theme';

import { Txt } from './Txt';

type Props = {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  validate?: (v: string) => string | null;
  showErrors?: boolean;
  placeholder?: string;
  hint?: string;
  keyboardType?: KeyboardTypeOptions;
  autoComplete?: TextInputProps['autoComplete'];
  maxLength?: number;
  secureTextEntry?: boolean;
  multiline?: boolean;
  prefix?: string;
  testID?: string;
  autoFocus?: boolean;
  autoCapitalize?: TextInputProps['autoCapitalize'];
};

export function TextField({
  label,
  value,
  onChangeText,
  validate,
  showErrors,
  placeholder,
  hint,
  keyboardType,
  autoComplete,
  maxLength,
  secureTextEntry,
  multiline,
  prefix,
  testID,
  autoFocus,
  autoCapitalize,
}: Props) {
  const s = useStyles();
  const { c } = useTheme();
  const [touched, setTouched] = useState(false);
  const [focused, setFocused] = useState(false);
  const error = validate && (touched || showErrors) && !focused ? validate(value) : null;
  return (
    <View style={{ gap: 6 }}>
      <Txt variant="label" tone="muted">
        {label.toUpperCase()}
      </Txt>
      <View
        style={[
          s.box,
          multiline && { height: 96, alignItems: 'flex-start', paddingTop: space(1.5) },
          focused && s.focused,
          error && s.error,
        ]}
      >
        {prefix ? <Txt tone="muted">{prefix}</Txt> : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            setTouched(true);
          }}
          placeholder={placeholder}
          placeholderTextColor={c.muted}
          keyboardType={keyboardType}
          autoComplete={autoComplete}
          maxLength={maxLength}
          secureTextEntry={secureTextEntry}
          multiline={multiline}
          autoFocus={autoFocus}
          style={[s.input, multiline && { height: 80, textAlignVertical: 'top' }]}
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          testID={testID}
          autoCapitalize={autoCapitalize}
        />
      </View>
      {error ? (
        <Animated.View entering={FadeIn.duration(150)}>
          <Txt variant="caption" tone="pink" accessibilityRole="alert">
            {error}
          </Txt>
        </Animated.View>
      ) : hint ? (
        <Txt variant="caption" tone="muted">
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1),
    height: 52,
    borderRadius: radius.md,
    backgroundColor: c.surface,
    paddingHorizontal: space(2),
    borderWidth: 1.5,
    borderColor: c.border,
  },
  focused: { borderColor: c.text },
  error: { borderColor: c.pinkText },
  input: {
    flex: 1,
    minWidth: 0,
    height: 50,
    color: c.text,
    fontFamily: fonts.medium,
    fontSize: 16,
  },
}));

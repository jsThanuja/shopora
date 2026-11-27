import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { colors } from '../theme/colors';

type AuthFieldProps = TextInputProps & {
  label: string;
  error?: string;
  isPassword?: boolean;
};

export function AuthField({
  label,
  error,
  isPassword = false,
  ...textInputProps
}: AuthFieldProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <View style={styles.fieldContainer}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputContainer, error ? styles.inputError : null]}>
        <TextInput
          {...textInputProps}
          secureTextEntry={isPassword && !isVisible}
          style={styles.input}
          placeholderTextColor="#AAA6B2"
          accessibilityLabel={label}
        />
        {isPassword ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isVisible ? 'Hide password' : 'Show password'}
            onPress={() => setIsVisible((visible) => !visible)}
            style={styles.visibilityButton}
          >
            <Text style={styles.visibilityText}>{isVisible ? 'Hide' : 'Show'}</Text>
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fieldContainer: { marginBottom: 16 },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  inputContainer: {
    minHeight: 56,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputError: { borderColor: colors.error },
  input: {
    flex: 1,
    minHeight: 54,
    paddingHorizontal: 16,
    color: colors.text,
    fontSize: 16,
  },
  visibilityButton: {
    minHeight: 54,
    minWidth: 58,
    alignItems: 'center',
    justifyContent: 'center',
  },
  visibilityText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  errorText: {
    color: colors.error,
    fontSize: 13,
    marginTop: 6,
  },
});

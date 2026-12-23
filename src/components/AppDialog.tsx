import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { colors, radius, spacing } from '../theme/theme';
import { AppIcon, IconName } from './AppIcon';

export type DialogVariant = 'info' | 'success' | 'warning' | 'error';

export interface DialogButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void | Promise<void>;
}

export interface DialogOptions {
  title: string;
  message?: string;
  variant?: DialogVariant;
  icon?: IconName;
  buttons?: DialogButton[];
  dismissible?: boolean;
}

type DialogListener = (options: DialogOptions) => void;
let activeListener: DialogListener | null = null;

/**
 * Displays the unified custom app pop-up from any screen or utility.
 */
export function showAppDialog(options: DialogOptions): void {
  if (activeListener) {
    activeListener(options);
  }
}

const VARIANT_META: Record<
  DialogVariant,
  { bg: string; color: string; defaultIcon: IconName }
> = {
  info: { bg: colors.primarySoft, color: colors.primary, defaultIcon: 'shield' },
  success: {
    bg: colors.successLight,
    color: colors.success,
    defaultIcon: 'check',
  },
  warning: {
    bg: colors.warningLight,
    color: colors.warning,
    defaultIcon: 'alert-circle',
  },
  error: { bg: colors.dangerLight, color: colors.danger, defaultIcon: 'x' },
};

export function AppDialogHost() {
  const [dialog, setDialog] = useState<DialogOptions | null>(null);
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    activeListener = (options: DialogOptions) => {
      setDialog(options);
    };
    return () => {
      activeListener = null;
    };
  }, []);

  useEffect(() => {
    if (dialog) {
      scaleAnim.setValue(0.9);
      opacityAnim.setValue(0);
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          useNativeDriver: true,
          stiffness: 260,
          damping: 22,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 160,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [dialog, opacityAnim, scaleAnim]);

  const close = () => setDialog(null);

  if (!dialog) {
    return null;
  }

  const variant: DialogVariant = dialog.variant ?? 'info';
  const meta = VARIANT_META[variant];
  const iconName = dialog.icon ?? meta.defaultIcon;
  const buttons: DialogButton[] =
    dialog.buttons && dialog.buttons.length > 0
      ? dialog.buttons
      : [{ text: 'OK', style: 'default' }];

  const handleButtonPress = (btn: DialogButton) => {
    close();
    if (btn.onPress) {
      setTimeout(() => {
        btn.onPress?.();
      }, 60);
    }
  };

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => {
        if (dialog.dismissible !== false) {
          close();
        }
      }}
    >
      <Animated.View style={[styles.backdrop, { opacity: opacityAnim }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => {
            if (dialog.dismissible !== false) {
              close();
            }
          }}
        />
        <Animated.View
          style={[
            styles.card,
            {
              opacity: opacityAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <View style={[styles.iconCircle, { backgroundColor: meta.bg }]}>
            <AppIcon name={iconName} size={26} color={meta.color} />
          </View>

          <Text style={styles.title}>{dialog.title}</Text>
          {Boolean(dialog.message) && (
            <Text style={styles.message}>{dialog.message}</Text>
          )}

          <View
            style={[
              styles.buttonRow,
              buttons.length > 2 && styles.buttonColumn,
            ]}
          >
            {buttons.map((btn, idx) => {
              const isCancel = btn.style === 'cancel';
              const isDestructive = btn.style === 'destructive';
              const isPrimary = !isCancel && !isDestructive;

              return (
                <TouchableOpacity
                  key={`${btn.text}-${idx}`}
                  activeOpacity={0.8}
                  style={[
                    styles.btn,
                    buttons.length <= 2 && styles.btnFlex,
                    isCancel && styles.btnCancel,
                    isDestructive && styles.btnDestructive,
                    isPrimary && [
                      styles.btnPrimary,
                      variant === 'success' && {
                        backgroundColor: colors.success,
                      },
                      variant === 'error' && { backgroundColor: colors.danger },
                    ],
                  ]}
                  onPress={() => handleButtonPress(btn)}
                >
                  <Text
                    style={[
                      styles.btnText,
                      isCancel && styles.btnCancelText,
                      (isPrimary || isDestructive) && styles.btnLightText,
                    ]}
                  >
                    {btn.text}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.52)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    borderRadius: 24,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    shadowColor: '#0F172A',
    shadowOpacity: 0.22,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 16,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: spacing.xl,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
  },
  buttonColumn: {
    flexDirection: 'column',
  },
  btn: {
    paddingVertical: 13,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnFlex: {
    flex: 1,
  },
  btnPrimary: {
    backgroundColor: colors.primary,
  },
  btnDestructive: {
    backgroundColor: colors.danger,
  },
  btnCancel: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  btnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  btnCancelText: {
    color: colors.textSecondary,
  },
  btnLightText: {
    color: '#FFFFFF',
  },
});

import React, { useEffect } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MessageCircleHeart } from 'lucide-react-native';
import { usePreferences } from '../../../shared/theme';
import { useKeyboardHeight } from '../../../shared/ui/useKeyboardHeight';
import { useSession } from '../../../app/session/SessionContext';
import { navigationRef } from '../../../app/navigation/navigationRef';
import { useGetAssistantStatusQuery } from '../api/assistantApi';

const SIZE = 58;
const EDGE = 10;
/** Bottom tab bar plus the "+" button beside it: the bubble never sits on them. */
const BOTTOM_RESERVED = 130;

/** Screens where the bubble would only be in the way. */
const HIDDEN_ON = new Set(['Assistant', 'Splash', 'Login', 'Register', 'ForgotPassword']);

/**
 * "Trợ lý Famora" as a chat bubble floating above every screen: tap to open the assistant, drag to move it
 * anywhere; let go and it settles on the nearest side. Shown only when signed in to a family, with the
 * assistant switched on, and not while typing.
 */
export function AssistantBubble({ routeName }: { routeName?: string }) {
  const { palette } = usePreferences();
  const { user, activeFamily } = useSession();
  const enabled = useGetAssistantStatusQuery(undefined, { skip: !user }).data?.enabled ?? false;
  const keyboard = useKeyboardHeight();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const minY = insets.top + 70;
  const maxY = height - insets.bottom - BOTTOM_RESERVED - SIZE;
  const rightX = width - SIZE - EDGE;

  const x = useSharedValue(rightX);
  const y = useSharedValue(Math.round(height * 0.62));
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const scale = useSharedValue(1);

  // a gentle hello when it first appears, so people notice it
  useEffect(() => {
    scale.value = withSequence(withTiming(1.15, { duration: 260 }), withSpring(1));
  }, [scale]);

  // keep it on screen after rotation or a size change
  useEffect(() => {
    x.value = x.value > width / 2 ? rightX : EDGE;
    y.value = Math.min(Math.max(y.value, minY), maxY);
  }, [width, rightX, minY, maxY, x, y]);

  const open = () => {
    if (navigationRef.isReady()) {
      navigationRef.navigate('Assistant');
    }
  };

  const pan = Gesture.Pan()
    .minDistance(6)
    .onStart(() => {
      startX.value = x.value;
      startY.value = y.value;
      scale.value = withSpring(1.08);
    })
    .onUpdate(e => {
      x.value = startX.value + e.translationX;
      y.value = Math.min(Math.max(startY.value + e.translationY, minY), maxY);
    })
    .onEnd(e => {
      const goRight = x.value + SIZE / 2 + e.velocityX * 0.1 > width / 2;
      x.value = withSpring(goRight ? rightX : EDGE, { damping: 18, stiffness: 180 });
      scale.value = withSpring(1);
    });

  const tap = Gesture.Tap().onEnd(() => {
    scale.value = withSequence(withTiming(0.9, { duration: 80 }), withSpring(1));
    runOnJS(open)();
  });

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }],
  }));

  const visible = enabled && Boolean(user && activeFamily) && keyboard === 0 && !HIDDEN_ON.has(routeName ?? 'Splash');
  if (!visible) {
    return null;
  }

  return (
    <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
      <Animated.View
        style={[styles.bubble, { backgroundColor: palette.primary, shadowColor: palette.primary }, style]}
        accessible
        accessibilityRole="button"
        accessibilityLabel="Mở Trợ lý Famora"
        accessibilityHint="Kéo để đổi chỗ bong bóng"
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={open}
      >
        <MessageCircleHeart size={28} color={palette.textOnPrimary} strokeWidth={2} />
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  bubble: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
  },
});

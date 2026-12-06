import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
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
import Svg, { Path } from 'react-native-svg';
import { AppText } from '../../../shared/ui';
import { fonts, spacing, usePreferences } from '../../../shared/theme';
import { useKeyboardHeight } from '../../../shared/ui/useKeyboardHeight';
import { useSession } from '../../../app/session/SessionContext';
import { navigationRef } from '../../../app/navigation/navigationRef';
import { useGetAssistantStatusQuery } from '../api/assistantApi';

const ASSISTANT_AVATAR = require('../../../assets/brand/assistant-avatar.jpg');

const SIZE = 52;
const EDGE = 12;
/** Bottom tab bar plus the floating "+" just above it: by default the bubble stays clear of them. */
const BOTTOM_RESERVED = 180;

const GREETING_VISIBLE_MS = 3500;
const GREETING_REPEAT_MS = 25000;
const GREETING_INITIAL_DELAY_MS = 1800;

const GREETINGS = [
  'Cần mình giúp gì nào?',
  'Hỏi ngày giỗ, ngày lành?',
  'Nói để thêm lịch nhanh!',
  'Tra cứu xưng hô gia phả?',
];

/** Screens where the bubble would only be in the way. */
const HIDDEN_ON = new Set(['Assistant', 'Splash', 'Login', 'Register', 'ForgotPassword']);

/**
 * "Trợ lý Famora" as a chat bubble floating above every screen: displays the mascot avatar,
 * periodically shows a friendly greeting callout for a few seconds, and can be dragged to either side.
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
  const y = useSharedValue(Math.max(minY, maxY - 8));
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const scale = useSharedValue(1);
  const calloutProgress = useSharedValue(0);

  const [snappedRight, setSnappedRight] = useState(true);
  const [greetingIndex, setGreetingIndex] = useState(0);
  const [showGreeting, setShowGreeting] = useState(false);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const visible =
    enabled && Boolean(user && activeFamily) && keyboard === 0 && !HIDDEN_ON.has(routeName ?? 'Splash');

  // a gentle hello when it first appears, so people notice it
  useEffect(() => {
    if (visible) {
      scale.value = withSequence(withTiming(1.14, { duration: 260 }), withSpring(1));
    }
  }, [scale, visible]);

  // periodic greeting callout: appears for ~4.5s, hides, and repeats every 18s
  useEffect(() => {
    if (!visible) {
      setShowGreeting(false);
      calloutProgress.value = 0;
      return;
    }

    const triggerGreeting = (advance: boolean) => {
      if (advance) {
        setGreetingIndex(prev => (prev + 1) % GREETINGS.length);
      }
      setShowGreeting(true);
      calloutProgress.value = withSpring(1, { damping: 16, stiffness: 180 });
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
      }
      hideTimerRef.current = setTimeout(() => {
        calloutProgress.value = withTiming(0, { duration: 220 });
        setShowGreeting(false);
      }, GREETING_VISIBLE_MS);
    };

    const initialTimer = setTimeout(() => triggerGreeting(false), GREETING_INITIAL_DELAY_MS);
    const repeatTimer = setInterval(() => triggerGreeting(true), GREETING_REPEAT_MS);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(repeatTimer);
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    };
  }, [visible, calloutProgress]);

  // keep it on screen after rotation or a size change
  useEffect(() => {
    const goRight = x.value > width / 2;
    x.value = goRight ? rightX : EDGE;
    y.value = Math.min(Math.max(y.value, minY), maxY);
    setSnappedRight(goRight);
  }, [width, rightX, minY, maxY, x, y]);

  const open = () => {
    setShowGreeting(false);
    calloutProgress.value = 0;
    if (navigationRef.isReady()) {
      navigationRef.navigate('Assistant');
    }
  };

  const dismissGreetingOnDrag = () => {
    setShowGreeting(false);
    calloutProgress.value = withTiming(0, { duration: 120 });
  };

  const pan = Gesture.Pan()
    .minDistance(6)
    .onStart(() => {
      startX.value = x.value;
      startY.value = y.value;
      scale.value = withSpring(1.08);
      runOnJS(dismissGreetingOnDrag)();
    })
    .onUpdate(e => {
      x.value = startX.value + e.translationX;
      y.value = Math.min(Math.max(startY.value + e.translationY, minY), maxY);
    })
    .onEnd(e => {
      const goRight = x.value + SIZE / 2 + e.velocityX * 0.1 > width / 2;
      x.value = withSpring(goRight ? rightX : EDGE, { damping: 18, stiffness: 180 });
      scale.value = withSpring(1);
      runOnJS(setSnappedRight)(goRight);
    });

  const tap = Gesture.Tap().onEnd(() => {
    scale.value = withSequence(withTiming(0.9, { duration: 80 }), withSpring(1));
    runOnJS(open)();
  });

  const anchorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }],
  }));

  const bubbleScaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const calloutStyle = useAnimatedStyle(() => ({
    opacity: calloutProgress.value,
    transform: [{ scale: 0.9 + calloutProgress.value * 0.1 }],
  }));

  if (!visible) {
    return null;
  }

  return (
    <Animated.View pointerEvents="box-none" style={[styles.anchor, anchorStyle]}>
      {showGreeting && (
        <Animated.View
          style={[
            styles.calloutWrap,
            snappedRight ? styles.calloutAboveRight : styles.calloutAboveLeft,
            calloutStyle,
          ]}
        >
          <Pressable
            onPress={open}
            accessibilityRole="button"
            accessibilityLabel={GREETINGS[greetingIndex]}
            style={styles.speechWrap}
          >
            <View
              style={[
                styles.calloutCard,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.primary,
                  shadowColor: palette.primary,
                },
              ]}
            >
              <AppText variant="caption" style={[styles.calloutText, { color: palette.text }]}>
                {GREETINGS[greetingIndex]}
              </AppText>
            </View>
            <Svg
              width={20}
              height={11}
              viewBox="0 0 20 11"
              style={[styles.tailSvg, snappedRight ? styles.tailRight : styles.tailLeft]}
            >
              <Path
                d={
                  snappedRight
                    ? 'M2,0 L16,0 C14,5 12,8 7,10 C9,6 7,3 2,0 Z'
                    : 'M4,0 L18,0 C13,3 11,6 13,10 C8,8 6,5 4,0 Z'
                }
                fill={palette.surface}
                stroke={palette.primary}
                strokeWidth={1.6}
                strokeLinejoin="round"
              />
              {/* Mask the top seam so the speech bubble and tail merge seamlessly */}
              <Path d="M2,0.5 L18,0.5" stroke={palette.surface} strokeWidth={2.4} />
            </Svg>
          </Pressable>
        </Animated.View>
      )}

      <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
        <Animated.View
          style={[
            styles.bubble,
            {
              backgroundColor: palette.surface,
              borderColor: palette.primary,
              shadowColor: palette.primary,
            },
            bubbleScaleStyle,
          ]}
          accessible
          accessibilityRole="button"
          accessibilityLabel="Mở Trợ lý Famora"
          accessibilityHint="Kéo để đổi chỗ bong bóng"
          accessibilityActions={[{ name: 'activate' }]}
          onAccessibilityAction={open}
        >
          <View style={styles.avatarClip}>
            <Image source={ASSISTANT_AVATAR} style={styles.avatar} resizeMode="cover" />
          </View>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: SIZE,
    height: SIZE,
  },
  bubble: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 2,
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
  },
  avatarClip: {
    width: '100%',
    height: '100%',
    borderRadius: (SIZE - 4) / 2,
    overflow: 'hidden',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  calloutWrap: {
    position: 'absolute',
    bottom: SIZE + 2,
    width: 175,
  },
  calloutAboveRight: {
    right: 0,
    alignItems: 'flex-end',
  },
  calloutAboveLeft: {
    left: 0,
    alignItems: 'flex-start',
  },
  speechWrap: {
    alignItems: 'flex-end',
  },
  calloutCard: {
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs + 3,
    borderRadius: 18,
    borderWidth: 1.6,
    elevation: 6,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
  },
  tailSvg: {
    marginTop: -2,
    zIndex: 2,
  },
  tailRight: {
    alignSelf: 'flex-end',
    marginRight: 16,
  },
  tailLeft: {
    alignSelf: 'flex-start',
    marginLeft: 16,
  },
  calloutText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 12,
    lineHeight: 16,
  },
});

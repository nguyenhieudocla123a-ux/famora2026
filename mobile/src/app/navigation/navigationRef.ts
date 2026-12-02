import { createNavigationContainerRef } from '@react-navigation/native';
import type { RootStackParamList } from './types';

/** Lets things drawn above every screen (the assistant bubble) navigate and know where the person is. */
export const navigationRef = createNavigationContainerRef<RootStackParamList>();

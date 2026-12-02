import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, LayoutChangeEvent, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import {
  Flame,
  GitBranch,
  Heart,
  LocateFixed,
  Minus,
  MessagesSquare,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react-native';
import { AppText, Avatar, Button, Card, ErrorState, LoadingState } from '../../../shared/ui';
import { fonts, radius, spacing, usePreferences } from '../../../shared/theme';
import { playSound } from '../../../shared/sound/soundEngine';
import type { FamilyPerson } from '../../../shared/types/domain';
import { formatDate, formatDayMonth, parseIso } from '../../../shared/utils/date';
import { runAction } from '../../../shared/api/runAction';
import { useSession } from '../../../app/session/SessionContext';
import type { RootScreenProps } from '../../../app/navigation/types';
import { can } from '../permissions';
import {
  useDeletePersonMutation,
  useGetMembersQuery,
  useGetPersonsQuery,
  useSeedSampleFamilyMutation,
  useSyncMembersToTreeMutation,
} from '../api/familyApi';
import { computeFamilyTreeLayout, PositionedPerson } from '../tree/treeLayout';

const MIN_SCALE = 0.45;
const MAX_SCALE = 1.75;
const HEART_PINK = '#EC4899';
const HEART_PINK_DARK_BG = 'rgba(236, 72, 153, 0.22)';
const HEART_PINK_LIGHT_BG = '#FCE7F3';
const HEART_PINK_BORDER = 'rgba(236, 72, 153, 0.48)';

function personLabel(p: FamilyPerson): string {
  return p.nickname ?? p.fullName;
}

function birthMeta(p: FamilyPerson): string | null {
  if (!p.birthDateSolar) return null;
  const { y } = parseIso(p.birthDateSolar);
  return `Sinh ${y}`;
}

export function FamilyTreeScreen({ route, navigation }: RootScreenProps<'FamilyTree'>) {
  const { palette, themeMode } = usePreferences();
  const heartBg = themeMode === 'light' ? HEART_PINK_LIGHT_BG : HEART_PINK_DARK_BG;
  const heartBorder = HEART_PINK_BORDER;
  const { familyId } = route.params;
  const { families } = useSession();
  const family = families.find(f => f.id === familyId);

  const personsQuery = useGetPersonsQuery(familyId);
  const membersQuery = useGetMembersQuery(familyId);
  const [syncMembers, { isLoading: syncing }] = useSyncMembersToTreeMutation();
  const [seedSample, { isLoading: seeding }] = useSeedSampleFamilyMutation();
  const [deletePerson] = useDeletePersonMutation();

  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const tx = useSharedValue(0);
  const ty = useSharedValue(16);
  const savedTx = useSharedValue(0);
  const savedTy = useSharedValue(16);
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);

  const persons = useMemo(() => personsQuery.data ?? [], [personsQuery.data]);
  const members = useMemo(() => membersQuery.data ?? [], [membersQuery.data]);
  const layout = useMemo(() => computeFamilyTreeLayout(persons), [persons]);

  const unlinkedCount = useMemo(() => {
    const linked = new Set(persons.filter(p => p.memberId).map(p => p.memberId as string));
    return members.filter(m => !linked.has(m.id)).length;
  }, [persons, members]);

  const selectedNode = useMemo<PositionedPerson | undefined>(
    () => (selectedId ? layout.nodes.find(n => n.person.id === selectedId) : undefined),
    [selectedId, layout.nodes],
  );

  const fitCanvas = useCallback(
    (animate: boolean) => {
      if (viewport.width <= 0 || layout.nodes.length === 0) return;
      const fitScale = Math.min(1, Math.max(0.58, (viewport.width - 20) / layout.width));
      const targetTx = (viewport.width - layout.width) / 2;
      const targetTy = 20 + ((fitScale - 1) * layout.height) / 2;
      if (animate) {
        scale.value = withSpring(fitScale, { damping: 18, stiffness: 180 });
        tx.value = withSpring(targetTx, { damping: 18, stiffness: 180 });
        ty.value = withSpring(targetTy, { damping: 18, stiffness: 180 });
      } else {
        scale.value = fitScale;
        tx.value = targetTx;
        ty.value = targetTy;
      }
    },
    [viewport.width, layout.width, layout.height, layout.nodes.length, scale, tx, ty],
  );

  const [didInitialFit, setDidInitialFit] = useState(false);
  useEffect(() => {
    if (!didInitialFit && viewport.width > 0 && layout.nodes.length > 0) {
      fitCanvas(false);
      setDidInitialFit(true);
    }
  }, [didInitialFit, viewport.width, layout.nodes.length, fitCanvas]);

  const onStageLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setViewport({ width, height });
  };

  const zoomBy = (delta: number) => {
    playSound('tap', 0.7);
    const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale.value + delta));
    scale.value = withSpring(next, { damping: 18, stiffness: 180 });
  };

  const focusNode = (node: PositionedPerson) => {
    playSound('mo', 0.55);
    setSelectedId(node.person.id);
    if (viewport.width <= 0 || viewport.height <= 0) return;
    const s = scale.value;
    const nodeCenterX = node.x + node.width / 2;
    const nodeCenterY = node.y + node.height / 2;
    const targetTx = viewport.width / 2 - layout.width / 2 - (nodeCenterX - layout.width / 2) * s;
    const targetTy = viewport.height * 0.36 - layout.height / 2 - (nodeCenterY - layout.height / 2) * s;
    tx.value = withSpring(targetTx, { damping: 18, stiffness: 170 });
    ty.value = withSpring(targetTy, { damping: 18, stiffness: 170 });
  };

  const panGesture = Gesture.Pan()
    .minDistance(6)
    .onStart(() => {
      savedTx.value = tx.value;
      savedTy.value = ty.value;
    })
    .onUpdate(e => {
      tx.value = savedTx.value + e.translationX;
      ty.value = savedTy.value + e.translationY;
    });

  const pinchGesture = Gesture.Pinch()
    .onStart(() => {
      savedScale.value = scale.value;
    })
    .onUpdate(e => {
      scale.value = Math.min(MAX_SCALE, Math.max(MIN_SCALE, savedScale.value * e.scale));
    });

  const composedGesture = Gesture.Simultaneous(panGesture, pinchGesture);

  const canvasAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.value },
      { translateY: ty.value },
      { scale: scale.value },
    ],
  }));

  if (personsQuery.isLoading || membersQuery.isLoading) {
    return <LoadingState />;
  }
  if (personsQuery.isError || !family) {
    return <ErrorState onRetry={() => personsQuery.refetch()} />;
  }

  const canEdit = can.managePersons(family.myRole);
  const byId = new Map(persons.map(p => [p.id, p]));

  const handleSyncMembers = async () => {
    await runAction(() => syncMembers(familyId).unwrap());
    setDidInitialFit(false);
  };

  const handleSeedSample = async () => {
    await runAction(() => seedSample(familyId).unwrap());
    setDidInitialFit(false);
  };

  const handleDeleteSelected = (p: FamilyPerson) => {
    Alert.alert(
      `Xóa hồ sơ ${personLabel(p)}?`,
      'Các sự kiện liên quan vẫn được giữ lại, chỉ gỡ liên kết trên cây gia phả.',
      [
        { text: 'Giữ lại', style: 'cancel' },
        {
          text: 'Xóa hồ sơ',
          style: 'destructive',
          onPress: async () => {
            setSelectedId(null);
            await runAction(() => deletePerson({ familyId, personId: p.id }).unwrap());
          },
        },
      ],
    );
  };

  const openAddChild = (parent: FamilyPerson) => {
    setSelectedId(null);
    const isFemale = parent.gender === 'FEMALE';
    const presetFatherId = isFemale ? parent.spouseId : parent.id;
    const presetMotherId = isFemale ? parent.id : parent.spouseId;
    navigation.navigate('AddPerson', {
      familyId,
      presetFatherId,
      presetMotherId,
    });
  };

  const openAddSpouse = (partner: FamilyPerson) => {
    setSelectedId(null);
    const presetGender =
      partner.gender === 'MALE' ? 'FEMALE' : partner.gender === 'FEMALE' ? 'MALE' : undefined;
    navigation.navigate('AddPerson', {
      familyId,
      presetSpouseId: partner.id,
      presetGender,
    });
  };

  const openAddParent = (child: FamilyPerson) => {
    setSelectedId(null);
    const presetGender = child.fatherId && !child.motherId ? 'FEMALE' : 'MALE';
    navigation.navigate('AddPerson', {
      familyId,
      childIdToLinkParent: child.id,
      presetGender,
    });
  };

  return (
    <SafeAreaView edges={['bottom']} style={[styles.root, { backgroundColor: palette.background }]}>
      <View style={[styles.topBar, { borderBottomColor: palette.border }]}>
        <View style={[styles.statPill, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <GitBranch size={14} color={palette.primary} />
          <AppText variant="caption" color={palette.text}>
            {`${layout.generations.length} thế hệ · ${persons.length} người`}
          </AppText>
        </View>

        <View style={styles.topActions}>
          {canEdit && unlinkedCount > 0 && persons.length > 0 && (
            <Pressable
              onPress={handleSyncMembers}
              disabled={syncing}
              accessibilityRole="button"
              style={[styles.syncChip, { backgroundColor: palette.goldSoft, borderColor: palette.border }]}
            >
              <Users size={13} color={palette.goldText} />
              <AppText style={[styles.syncChipText, { color: palette.goldText }]}>
                {`+${unlinkedCount} thành viên`}
              </AppText>
            </Pressable>
          )}
          {canEdit && (
            <Pressable
              onPress={() => navigation.navigate('AddPerson', { familyId })}
              accessibilityRole="button"
              style={[styles.addTopBtn, { backgroundColor: palette.primary }]}
            >
              <Plus size={15} color={palette.textOnPrimary} />
              <AppText style={[styles.addTopBtnText, { color: palette.textOnPrimary }]}>Thêm</AppText>
            </Pressable>
          )}
        </View>
      </View>

      {persons.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Card style={styles.emptyCard}>
            <View style={[styles.emptyIconCircle, { backgroundColor: palette.primarySoft }]}>
              <GitBranch size={28} color={palette.primary} />
            </View>
            <AppText variant="title" align="center">
              Khởi tạo Cây gia phả {family.name}
            </AppText>
            <AppText variant="body" color={palette.textSecondary} align="center">
              Lưu giữ các thế hệ Ông Bà, Cha Mẹ, Con Cháu cùng ngày sinh và ngày giỗ Âm lịch trên một sơ đồ trực quan.
            </AppText>
            {canEdit && (
              <Button
                label="Tạo cây gia phả mẫu 3 thế hệ"
                icon={Sparkles}
                loading={seeding}
                onPress={handleSeedSample}
              />
            )}
            {canEdit && unlinkedCount > 0 && (
              <Button
                label={`Chỉ đưa ${unlinkedCount} thành viên hiện tại vào cây`}
                icon={Users}
                variant="secondary"
                loading={syncing}
                onPress={handleSyncMembers}
              />
            )}
            {canEdit && (
              <Button
                label="Tự thêm người thân đầu tiên"
                icon={UserPlus}
                variant="ghost"
                onPress={() => navigation.navigate('AddPerson', { familyId })}
              />
            )}
          </Card>
        </View>
      ) : (
        <View style={styles.stage} onLayout={onStageLayout}>
          <GestureDetector gesture={composedGesture}>
            <Animated.View style={StyleSheet.absoluteFill}>
              <Animated.View
                style={[
                  { width: layout.width, height: layout.height },
                  canvasAnimatedStyle,
                ]}
              >
                {layout.generations.map(g => (
                  <View
                    key={`gen-${g.generation}`}
                    pointerEvents="none"
                    style={[
                      styles.genGuideRow,
                      { top: g.y + 42, borderBottomColor: palette.border },
                    ]}
                  >
                    <View
                      style={[
                        styles.genBadge,
                        { backgroundColor: palette.surface, borderColor: palette.borderStrong },
                      ]}
                    >
                      <AppText style={[styles.genBadgeText, { color: palette.goldText }]}>
                        {`Đời ${g.generation}`}
                      </AppText>
                    </View>
                  </View>
                ))}

                <Svg
                  width={layout.width}
                  height={layout.height}
                  style={StyleSheet.absoluteFill}
                  pointerEvents="none"
                >
                  {layout.lineageEdges.map(edge => {
                    const midY = (edge.fromY + edge.toY) / 2;
                    const d = `M ${edge.fromX} ${edge.fromY} C ${edge.fromX} ${midY}, ${edge.toX} ${midY}, ${edge.toX} ${edge.toY}`;
                    return (
                      <React.Fragment key={edge.id}>
                        <Path
                          d={d}
                          stroke={palette.borderStrong}
                          strokeWidth={2.2}
                          fill="none"
                        />
                        <Circle cx={edge.toX} cy={edge.toY} r={3.5} fill={palette.goldText} />
                      </React.Fragment>
                    );
                  })}

                  {layout.spouseEdges.map(se => (
                    <Line
                      key={se.id}
                      x1={se.x1}
                      y1={se.y1}
                      x2={se.x2}
                      y2={se.y2}
                      stroke={HEART_PINK}
                      strokeWidth={2}
                      strokeDasharray="4,3"
                    />
                  ))}
                </Svg>

                {layout.spouseEdges.map(se => (
                  <View
                    key={`heart-${se.id}`}
                    pointerEvents="none"
                    style={[
                      styles.heartPill,
                      {
                        left: se.midX - 11,
                        top: se.midY - 11,
                        backgroundColor: heartBg,
                        borderColor: heartBorder,
                      },
                    ]}
                  >
                    <Heart size={11} color={HEART_PINK} fill={HEART_PINK} />
                  </View>
                ))}

                {layout.nodes.map(node => {
                  const p = node.person;
                  const isSel = selectedId === p.id;
                  const bMeta = birthMeta(p);
                  return (
                    <Pressable
                      key={p.id}
                      onPress={() => focusNode(node)}
                      accessibilityRole="button"
                      accessibilityLabel={`${personLabel(p)}, đời thứ ${node.generation}`}
                      style={[
                        styles.nodeCard,
                        {
                          left: node.x,
                          top: node.y,
                          width: node.width,
                          height: node.height,
                          backgroundColor: p.isDeceased ? palette.surfaceSunken : palette.surface,
                          borderColor: isSel
                            ? palette.primary
                            : p.isDeceased
                              ? palette.gold
                              : palette.borderStrong,
                        },
                        isSel && styles.nodeSelected,
                      ]}
                    >
                      <View style={styles.avatarWrap}>
                        <Avatar name={p.fullName} nickname={p.nickname} size={40} />
                        {p.memberId && (
                          <View
                            style={[
                              styles.memberDot,
                              { backgroundColor: palette.leaf, borderColor: palette.surface },
                            ]}
                          />
                        )}
                      </View>
                      <AppText
                        style={[styles.nodeName, { color: palette.text }]}
                        numberOfLines={1}
                      >
                        {personLabel(p)}
                      </AppText>
                      {p.isDeceased ? (
                        <View style={[styles.memorialTag, { backgroundColor: palette.goldSoft }]}>
                          <Flame size={10} color={palette.goldText} />
                          <AppText
                            style={[styles.memorialTagText, { color: palette.goldText }]}
                            numberOfLines={1}
                          >
                            {p.deathLunar
                              ? `Giỗ ${p.deathLunar.day}/${p.deathLunar.month} ÂL`
                              : 'Đã khuất'}
                          </AppText>
                        </View>
                      ) : (
                        <AppText
                          variant="caption"
                          color={palette.textSecondary}
                          numberOfLines={1}
                          style={styles.nodeSub}
                        >
                          {p.nickname ? p.fullName : bMeta ?? `Đời ${node.generation}`}
                        </AppText>
                      )}
                    </Pressable>
                  );
                })}
              </Animated.View>
            </Animated.View>
          </GestureDetector>

          <View
            style={[
              styles.zoomDock,
              { backgroundColor: palette.surface, borderColor: palette.borderStrong },
            ]}
          >
            <Pressable
              onPress={() => zoomBy(-0.2)}
              accessibilityRole="button"
              accessibilityLabel="Thu nhỏ"
              style={styles.zoomBtn}
            >
              <Minus size={16} color={palette.text} />
            </Pressable>
            <View style={[styles.zoomDivider, { backgroundColor: palette.border }]} />
            <Pressable
              onPress={() => fitCanvas(true)}
              accessibilityRole="button"
              accessibilityLabel="Căn giữa sơ đồ"
              style={styles.zoomBtn}
            >
              <LocateFixed size={16} color={palette.primary} />
            </Pressable>
            <View style={[styles.zoomDivider, { backgroundColor: palette.border }]} />
            <Pressable
              onPress={() => zoomBy(0.2)}
              accessibilityRole="button"
              accessibilityLabel="Phóng to"
              style={styles.zoomBtn}
            >
              <Plus size={16} color={palette.text} />
            </Pressable>
          </View>
        </View>
      )}

      <Modal
        visible={Boolean(selectedNode)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedId(null)}
      >
        <View style={[styles.sheetScrim, { backgroundColor: palette.scrim }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setSelectedId(null)}
            accessibilityRole="button"
            accessibilityLabel="Đóng chi tiết người thân"
          />
          {selectedNode && (
            <PersonDetailSheet
              node={selectedNode}
              allNodes={layout.nodes}
              byId={byId}
              canEdit={canEdit}
              onClose={() => setSelectedId(null)}
              onJumpTo={focusNode}
              onAddChild={() => openAddChild(selectedNode.person)}
              onAddSpouse={() => openAddSpouse(selectedNode.person)}
              onAddParent={() => openAddParent(selectedNode.person)}
              onEdit={() => {
                const pid = selectedNode.person.id;
                setSelectedId(null);
                navigation.navigate('AddPerson', { familyId, personId: pid });
              }}
              onDelete={() => handleDeleteSelected(selectedNode.person)}
              onKinship={() => {
                const pid = selectedNode.person.id;
                setSelectedId(null);
                navigation.navigate('Kinship', { familyId, toId: pid });
              }}
            />
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

interface PersonDetailSheetProps {
  node: PositionedPerson;
  allNodes: PositionedPerson[];
  byId: Map<string, FamilyPerson>;
  canEdit: boolean;
  onClose: () => void;
  onJumpTo: (target: PositionedPerson) => void;
  onAddChild: () => void;
  onAddSpouse: () => void;
  onAddParent: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onKinship: () => void;
}

function PersonDetailSheet({
  node,
  allNodes,
  byId,
  canEdit,
  onClose,
  onJumpTo,
  onAddChild,
  onAddSpouse,
  onAddParent,
  onEdit,
  onDelete,
  onKinship,
}: PersonDetailSheetProps) {
  const { palette, themeMode } = usePreferences();
  const heartBg = themeMode === 'light' ? HEART_PINK_LIGHT_BG : HEART_PINK_DARK_BG;
  const heartBorder = HEART_PINK_BORDER;
  const p = node.person;
  const father = p.fatherId ? byId.get(p.fatherId) : undefined;
  const mother = p.motherId ? byId.get(p.motherId) : undefined;
  const spouse = p.spouseId ? byId.get(p.spouseId) : undefined;
  const children = allNodes
    .map(n => n.person)
    .filter(c => c.fatherId === p.id || c.motherId === p.id);

  const jumpId = (id: string) => {
    const found = allNodes.find(n => n.person.id === id);
    if (found) onJumpTo(found);
  };

  return (
    <SafeAreaView
      edges={['bottom']}
      style={[styles.detailSheet, { backgroundColor: palette.surface, borderColor: palette.border }]}
    >
      <View style={styles.sheetHeader}>
        <Avatar name={p.fullName} nickname={p.nickname} size={52} />
        <View style={styles.flex}>
          <View style={styles.sheetTitleRow}>
            <AppText variant="title" numberOfLines={1} style={styles.shrink}>
              {personLabel(p)}
            </AppText>
            <View style={[styles.genPill, { backgroundColor: palette.goldSoft }]}>
              <AppText style={[styles.genPillText, { color: palette.goldText }]}>
                {`Đời ${node.generation}`}
              </AppText>
            </View>
          </View>
          {p.nickname && (
            <AppText variant="caption" color={palette.textSecondary}>
              {p.fullName}
            </AppText>
          )}
          <View style={styles.metaLine}>
            {p.birthDateSolar && (
              <AppText variant="caption" color={palette.textSecondary}>
                {`Sinh ${formatDate(p.birthDateSolar)}`}
              </AppText>
            )}
            {p.isDeceased && (
              <AppText variant="caption" color={palette.goldText}>
                {p.deathLunar
                  ? `Giỗ ${p.deathLunar.day}/${p.deathLunar.month} ÂL${
                      p.nextAnniversary ? ` · tới: ${formatDayMonth(p.nextAnniversary)}` : ''
                    }`
                  : 'Đã khuất'}
              </AppText>
            )}
            {p.memberId && (
              <View style={styles.linkedTag}>
                <UserCheck size={12} color={palette.leaf} />
                <AppText variant="caption" color={palette.leaf}>
                  Thành viên dùng app
                </AppText>
              </View>
            )}
          </View>
        </View>
        <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn} accessibilityRole="button">
          <X size={20} color={palette.textSecondary} />
        </Pressable>
      </View>

      {(father || mother || spouse || children.length > 0) && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.relChips}>
          {father && (
            <Pressable
              onPress={() => jumpId(father.id)}
              style={[styles.relChip, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}
            >
              <AppText variant="caption" color={palette.textSecondary}>Cha:</AppText>
              <AppText variant="label">{personLabel(father)}</AppText>
            </Pressable>
          )}
          {mother && (
            <Pressable
              onPress={() => jumpId(mother.id)}
              style={[styles.relChip, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}
            >
              <AppText variant="caption" color={palette.textSecondary}>Mẹ:</AppText>
              <AppText variant="label">{personLabel(mother)}</AppText>
            </Pressable>
          )}
          {spouse && (
            <Pressable
              onPress={() => jumpId(spouse.id)}
              style={[styles.relChip, { backgroundColor: heartBg, borderColor: heartBorder }]}
            >
              <Heart size={11} color={HEART_PINK} fill={HEART_PINK} />
              <AppText variant="label" color={HEART_PINK}>{personLabel(spouse)}</AppText>
            </Pressable>
          )}
          {children.map(ch => (
            <Pressable
              key={ch.id}
              onPress={() => jumpId(ch.id)}
              style={[styles.relChip, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}
            >
              <AppText variant="caption" color={palette.textSecondary}>Con:</AppText>
              <AppText variant="label">{personLabel(ch)}</AppText>
            </Pressable>
          ))}
        </ScrollView>
      )}

      {canEdit && (
        <View style={styles.sheetActions}>
          <View style={styles.quickRelRow}>
            <Pressable
              onPress={onAddChild}
              style={[styles.quickRelBtn, { backgroundColor: palette.primarySoft, borderColor: palette.border }]}
            >
              <Plus size={14} color={palette.primary} />
              <AppText style={[styles.quickRelText, { color: palette.primary }]}>Thêm Con</AppText>
            </Pressable>
            {!spouse && (
              <Pressable
                onPress={onAddSpouse}
                style={[styles.quickRelBtn, { backgroundColor: heartBg, borderColor: heartBorder }]}
              >
                <Heart size={13} color={HEART_PINK} fill={HEART_PINK} />
                <AppText style={[styles.quickRelText, { color: HEART_PINK }]}>Thêm Vợ/Chồng</AppText>
              </Pressable>
            )}
            {(!father || !mother) && (
              <Pressable
                onPress={onAddParent}
                style={[styles.quickRelBtn, { backgroundColor: palette.goldSoft, borderColor: palette.border }]}
              >
                <Plus size={14} color={palette.goldText} />
                <AppText style={[styles.quickRelText, { color: palette.goldText }]}>Thêm Cha/Mẹ</AppText>
              </Pressable>
            )}
          </View>

          <View style={styles.editDeleteRow}>
            <Pressable
              onPress={onEdit}
              style={[styles.secondaryActionBtn, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}
            >
              <Pencil size={15} color={palette.text} />
              <AppText variant="label">Sửa hồ sơ & quan hệ</AppText>
            </Pressable>
            <Pressable
              onPress={onDelete}
              accessibilityLabel="Xóa hồ sơ"
              style={[styles.deleteBtn, { backgroundColor: palette.dangerSoft, borderColor: palette.border }]}
            >
              <Trash2 size={16} color={palette.danger} />
            </Pressable>
          </View>
        </View>
      )}
      <Pressable
        onPress={onKinship}
        accessibilityRole="button"
        style={[styles.secondaryActionBtn, styles.kinshipBtn, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}
      >
        <MessagesSquare size={15} color={palette.primary} />
        <AppText variant="label" style={{ color: palette.primary }}>
          {`Xưng hô với ${p.nickname ?? p.fullName}`}
        </AppText>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  kinshipBtn: { flex: 0, marginTop: spacing.md, paddingHorizontal: spacing.md },
  root: { flex: 1 },
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    gap: spacing.sm,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  syncChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  syncChipText: { fontFamily: fonts.sansSemiBold, fontSize: 12 },
  addTopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  addTopBtnText: { fontFamily: fonts.sansSemiBold, fontSize: 12.5 },
  emptyContainer: { flex: 1, justifyContent: 'center', paddingHorizontal: spacing.lg },
  emptyCard: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xl },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stage: { flex: 1, overflow: 'hidden' },
  genGuideRow: {
    position: 'absolute',
    left: 10,
    right: 16,
    borderBottomWidth: 1,
    borderStyle: 'dashed',
    opacity: 0.72,
  },
  genBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: 1,
    marginBottom: 4,
  },
  genBadgeText: { fontFamily: fonts.sansSemiBold, fontSize: 11 },
  heartPill: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeCard: {
    position: 'absolute',
    borderRadius: radius.lg,
    borderWidth: 1.5,
    paddingHorizontal: 8,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  nodeSelected: { borderWidth: 2.5 },
  avatarWrap: { position: 'relative' },
  memberDot: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
  nodeName: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 13,
    lineHeight: 17,
    textAlign: 'center',
  },
  nodeSub: { fontSize: 11, textAlign: 'center' },
  memorialTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.pill,
    maxWidth: '100%',
  },
  memorialTagText: { fontFamily: fonts.sansSemiBold, fontSize: 10, lineHeight: 13 },
  zoomDock: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    overflow: 'hidden',
  },
  zoomBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomDivider: { width: 1, height: 22 },
  sheetScrim: { flex: 1, justifyContent: 'flex-end' },
  detailSheet: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderTopWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  sheetHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  sheetTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  genPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill },
  genPillText: { fontFamily: fonts.sansSemiBold, fontSize: 11 },
  metaLine: { gap: 2, marginTop: 2 },
  linkedTag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  closeBtn: { padding: 4 },
  relChips: { flexDirection: 'row', gap: spacing.xs, paddingVertical: 2 },
  relChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  sheetActions: { gap: spacing.sm },
  quickRelRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  quickRelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  quickRelText: { fontFamily: fonts.sansSemiBold, fontSize: 12.5 },
  editDeleteRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  secondaryActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  deleteBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

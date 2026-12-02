import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, GitBranch, Heart, UserPlus } from 'lucide-react-native';
import { AppText, Button, Card, Screen, SelectField, SwitchRow, TextField } from '../../../shared/ui';
import { fonts, radius, spacing, usePreferences } from '../../../shared/theme';
import { runAction } from '../../../shared/api/runAction';
import type { FamilyPerson, PersonGender } from '../../../shared/types/domain';
import { parseIso } from '../../../shared/utils/date';
import type { RootScreenProps } from '../../../app/navigation/types';
import { PersonForm, personSchema } from '../schemas';
import {
  getFatherCandidates,
  getMotherCandidates,
  getSpouseCandidates,
  inferEffectiveGender,
  resolvePairedParentId,
} from '../tree/personRelations';
import {
  useCreatePersonMutation,
  useGetMembersQuery,
  useGetPersonsQuery,
  useUpdatePersonMutation,
} from '../api/familyApi';

const GENDER_OPTIONS: Array<{ value: PersonGender; label: string }> = [
  { value: 'MALE', label: 'Nam' },
  { value: 'FEMALE', label: 'Nữ' },
  { value: 'OTHER', label: 'Khác' },
];

type SpouseEntryMode = 'EXISTING' | 'NEW';

/**
 * Create or edit a relative profile in the family tree:
 * supports gender, solar birth date, genealogical relations (father, mother, non-consanguineous spouse
 * or inline new in-law creation), optional link to an active family member account, and lunar death anniversary.
 */
export function AddPersonScreen({ route, navigation }: RootScreenProps<'AddPerson'>) {
  const { palette } = usePreferences();
  const {
    familyId,
    personId,
    presetFatherId,
    presetMotherId,
    presetSpouseId,
    presetGender,
    childIdToLinkParent,
  } = route.params;

  const isEdit = Boolean(personId);
  const { data: persons = [] } = useGetPersonsQuery(familyId);
  const { data: members = [] } = useGetMembersQuery(familyId);
  const existing = useMemo(
    () => (personId ? persons.find(p => p.id === personId) : undefined),
    [personId, persons],
  );
  const childForParent = useMemo(
    () => (childIdToLinkParent ? persons.find(p => p.id === childIdToLinkParent) : undefined),
    [childIdToLinkParent, persons],
  );

  const [createPerson] = useCreatePersonMutation();
  const [updatePerson] = useUpdatePersonMutation();
  const [saving, setSaving] = useState(false);
  const [spouseMode, setSpouseMode] = useState<SpouseEntryMode>('EXISTING');
  const [newSpouseName, setNewSpouseName] = useState('');
  const [newSpouseNickname, setNewSpouseNickname] = useState('');
  const [newSpouseError, setNewSpouseError] = useState<string | null>(null);
  const hydratedIdRef = useRef<string | null>(null);

  useEffect(() => {
    navigation.setOptions({ title: isEdit ? 'Sửa người thân' : 'Thêm người thân' });
  }, [isEdit, navigation]);

  const { control, handleSubmit, formState, watch, reset, setValue, getValues } = useForm<PersonForm>({
    resolver: zodResolver(personSchema),
    defaultValues: {
      fullName: '',
      nickname: '',
      gender: presetGender ?? '',
      birthDay: '',
      birthMonth: '',
      birthYear: '',
      fatherId: presetFatherId ?? '',
      motherId: presetMotherId ?? '',
      spouseId: presetSpouseId ?? '',
      memberId: '',
      deceased: false,
      deathLunarDay: '',
      deathLunarMonth: '',
      createAnniversary: true,
    },
  });

  const presetPairedRef = useRef(false);

  useEffect(() => {
    if (existing && hydratedIdRef.current !== existing.id) {
      hydratedIdRef.current = existing.id;
      const b = existing.birthDateSolar ? parseIso(existing.birthDateSolar) : null;
      const inferredGender = existing.gender ?? inferEffectiveGender(existing, persons) ?? '';
      reset({
        fullName: existing.fullName,
        nickname: existing.nickname ?? '',
        gender: inferredGender,
        birthDay: b ? String(b.d) : '',
        birthMonth: b ? String(b.m) : '',
        birthYear: b ? String(b.y) : '',
        fatherId: existing.fatherId ?? '',
        motherId: existing.motherId ?? '',
        spouseId: existing.spouseId ?? '',
        memberId: existing.memberId ?? '',
        deceased: existing.isDeceased,
        deathLunarDay: existing.deathLunar ? String(existing.deathLunar.day) : '',
        deathLunarMonth: existing.deathLunar ? String(existing.deathLunar.month) : '',
        createAnniversary: false,
      });
    }
  }, [existing, persons, reset]);

  useEffect(() => {
    if (isEdit || presetPairedRef.current || persons.length === 0) {
      return;
    }
    presetPairedRef.current = true;
    if (presetFatherId && !presetMotherId) {
      const pairedMother = resolvePairedParentId(presetFatherId, 'FATHER', '', persons);
      if (pairedMother) {
        setValue('motherId', pairedMother);
      }
    } else if (presetMotherId && !presetFatherId) {
      const pairedFather = resolvePairedParentId(presetMotherId, 'MOTHER', '', persons);
      if (pairedFather) {
        setValue('fatherId', pairedFather);
      }
    }
  }, [isEdit, persons, presetFatherId, presetMotherId, setValue]);

  const deceased = watch('deceased');
  const watchedGender = watch('gender');
  const watchedBirthYear = watch('birthYear');
  const watchedFatherId = watch('fatherId') ?? '';
  const watchedMotherId = watch('motherId') ?? '';
  const watchedSpouseId = watch('spouseId') ?? '';

  const parsedBirthYear =
    watchedBirthYear && /^\d{4}$/.test(watchedBirthYear) ? Number(watchedBirthYear) : undefined;

  const toSelectOptions = (
    list: FamilyPerson[],
    currentId: string,
    emptyLabel: string,
    preserveCurrent = true,
  ) => {
    const ensured =
      preserveCurrent && currentId && !list.some(p => p.id === currentId)
        ? [...list, ...persons.filter(p => p.id === currentId)]
        : list;
    return [
      { value: '', label: emptyLabel },
      ...ensured.map(p => ({
        value: p.id,
        label: p.nickname ? `${p.nickname} (${p.fullName})` : p.fullName,
      })),
    ];
  };

  const fatherOptions = useMemo(
    () =>
      toSelectOptions(
        getFatherCandidates({
          allPersons: persons,
          selfId: personId,
          childIdToLinkParent,
          currentSpouseId: watchedSpouseId || undefined,
          selfBirthYear: parsedBirthYear,
        }),
        watchedFatherId,
        '— Không chọn —',
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [persons, personId, childIdToLinkParent, watchedSpouseId, parsedBirthYear, watchedFatherId],
  );

  const motherOptions = useMemo(
    () =>
      toSelectOptions(
        getMotherCandidates({
          allPersons: persons,
          selfId: personId,
          childIdToLinkParent,
          currentSpouseId: watchedSpouseId || undefined,
          selfBirthYear: parsedBirthYear,
        }),
        watchedMotherId,
        '— Không chọn —',
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [persons, personId, childIdToLinkParent, watchedSpouseId, parsedBirthYear, watchedMotherId],
  );

  const eligibleSpouses = useMemo(
    () =>
      getSpouseCandidates({
        allPersons: persons,
        selfId: personId,
        selfGender: watchedGender,
        fatherId: watchedFatherId || undefined,
        motherId: watchedMotherId || undefined,
        childIdToLinkParent,
      }),
    [persons, personId, watchedGender, watchedFatherId, watchedMotherId, childIdToLinkParent],
  );

  // Automatically clear any selected spouse if changing gender or parents makes that marriage invalid/consanguineous
  useEffect(() => {
    if (persons.length === 0) {
      return;
    }
    if (watchedGender !== 'MALE' && watchedGender !== 'FEMALE') {
      if (watchedSpouseId) {
        setValue('spouseId', '', { shouldDirty: true });
      }
      if (spouseMode !== 'EXISTING') {
        setSpouseMode('EXISTING');
      }
      return;
    }
    if (watchedSpouseId && !eligibleSpouses.some(p => p.id === watchedSpouseId)) {
      setValue('spouseId', '', { shouldDirty: true });
    }
  }, [persons.length, watchedGender, watchedSpouseId, eligibleSpouses, spouseMode, setValue]);

  const spouseOptions = useMemo(
    () =>
      toSelectOptions(
        eligibleSpouses,
        watchedSpouseId,
        watchedGender === 'MALE' ? '— Chưa chọn Vợ —' : '— Chưa chọn Chồng —',
        false,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [eligibleSpouses, watchedSpouseId, watchedGender],
  );

  const memberOptions = useMemo(() => {
    const takenByOthers = new Set(
      persons
        .filter(p => p.id !== personId && p.memberId)
        .map(p => p.memberId as string),
    );
    const available = members.filter(m => !takenByOthers.has(m.id));
    return [
      { value: '', label: '— Chưa liên kết tài khoản —' },
      ...available.map(m => ({
        value: m.id,
        label: m.nickname ? `${m.nickname} (${m.fullName})` : m.fullName,
      })),
    ];
  }, [members, persons, personId]);

  const canPickSpouse = watchedGender === 'MALE' || watchedGender === 'FEMALE';
  const spouseRoleNoun = watchedGender === 'MALE' ? 'Vợ' : 'Chồng';
  const oppositeGender: PersonGender = watchedGender === 'MALE' ? 'FEMALE' : 'MALE';

  const onSubmit = handleSubmit(async v => {
    setNewSpouseError(null);
    const creatingInlineSpouse = canPickSpouse && spouseMode === 'NEW' && newSpouseName.trim().length > 0;
    if (canPickSpouse && spouseMode === 'NEW' && newSpouseName.trim().length < 2) {
      setNewSpouseError(`Nhập họ và tên ${spouseRoleNoun} (tối thiểu 2 ký tự) hoặc chuyển về Chọn trên cây`);
      return;
    }

    setSaving(true);
    const hasLunar = v.deceased && v.deathLunarDay !== '' && v.deathLunarMonth !== '';
    const hasBirth = Boolean(v.birthDay && v.birthMonth && v.birthYear);
    const birthDateSolar = hasBirth
      ? `${v.birthYear}-${String(v.birthMonth).padStart(2, '0')}-${String(v.birthDay).padStart(2, '0')}`
      : undefined;

    const payload = {
      familyId,
      fullName: v.fullName.trim(),
      nickname: v.nickname.trim() || undefined,
      gender: (v.gender || undefined) as PersonGender | undefined,
      birthDateSolar,
      deceased: v.deceased,
      deathLunarDay: hasLunar ? Number(v.deathLunarDay) : undefined,
      deathLunarMonth: hasLunar ? Number(v.deathLunarMonth) : undefined,
      deathLunarLeap: existing?.deathLunarLeap ?? false,
      memberId: v.memberId ? Number(v.memberId) : undefined,
      fatherId: v.fatherId ? Number(v.fatherId) : undefined,
      motherId: v.motherId ? Number(v.motherId) : undefined,
      spouseId: spouseMode === 'EXISTING' && v.spouseId ? Number(v.spouseId) : undefined,
      generation: existing?.generation,
      createAnniversary: !isEdit && hasLunar && v.createAnniversary,
    };

    const saved = await runAction(async () => {
      const mainPerson =
        isEdit && personId
          ? await updatePerson({ ...payload, personId }).unwrap()
          : await createPerson(payload).unwrap();

      if (creatingInlineSpouse) {
        await createPerson({
          familyId,
          fullName: newSpouseName.trim(),
          nickname: newSpouseNickname.trim() || undefined,
          gender: oppositeGender,
          deceased: false,
          spouseId: Number(mainPerson.id),
          generation: mainPerson.generation,
        }).unwrap();
      }

      if (!isEdit && childForParent) {
        const asMother =
          mainPerson.gender === 'FEMALE' ||
          (!mainPerson.gender && Boolean(childForParent.fatherId) && !childForParent.motherId);
        await updatePerson({
          familyId,
          personId: childForParent.id,
          fullName: childForParent.fullName,
          nickname: childForParent.nickname,
          gender: childForParent.gender,
          birthDateSolar: childForParent.birthDateSolar,
          deceased: childForParent.isDeceased,
          deathDateSolar: childForParent.deathDateSolar,
          deathLunarDay: childForParent.deathLunar?.day,
          deathLunarMonth: childForParent.deathLunar?.month,
          deathLunarLeap: childForParent.deathLunarLeap,
          memberId: childForParent.memberId ? Number(childForParent.memberId) : undefined,
          spouseId: childForParent.spouseId ? Number(childForParent.spouseId) : undefined,
          generation: childForParent.generation,
          fatherId: asMother
            ? childForParent.fatherId
              ? Number(childForParent.fatherId)
              : undefined
            : Number(mainPerson.id),
          motherId: asMother
            ? Number(mainPerson.id)
            : childForParent.motherId
              ? Number(childForParent.motherId)
              : undefined,
        }).unwrap();
      }
      return mainPerson;
    });

    setSaving(false);
    if (saved) {
      navigation.goBack();
    }
  });

  return (
    <Screen
      footer={
        <View style={styles.footer}>
          <Button label="Hủy" variant="secondary" onPress={() => navigation.goBack()} />
          <Button
            label={isEdit ? 'Lưu thay đổi' : 'Lưu'}
            icon={Check}
            onPress={onSubmit}
            loading={saving}
            style={styles.flex}
          />
        </View>
      }
    >
      {childForParent && (
        <View
          style={[
            styles.contextBanner,
            { backgroundColor: palette.primarySoft, borderColor: palette.border },
          ]}
        >
          <GitBranch size={16} color={palette.primary} />
          <AppText variant="caption" color={palette.primary} style={styles.flex}>
            Đang thêm bậc sinh thành (Cha / Mẹ) cho{' '}
            {childForParent.nickname ?? childForParent.fullName}
          </AppText>
        </View>
      )}

      <Controller
        control={control}
        name="fullName"
        render={({ field }) => (
          <TextField
            label="Họ và tên"
            placeholder="Phạm Thị Hòa"
            autoCapitalize="words"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={formState.errors.fullName?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="nickname"
        render={({ field }) => (
          <TextField
            label="Cả nhà gọi là"
            placeholder="Ông nội, Bà nội, Cô Út, Bé An..."
            hint="Không bắt buộc"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={formState.errors.nickname?.message}
          />
        )}
      />

      <View style={styles.fieldGroup}>
        <AppText variant="label">Giới tính</AppText>
        <Controller
          control={control}
          name="gender"
          render={({ field }) => (
            <View style={styles.genderRow}>
              {GENDER_OPTIONS.map(opt => {
                const selected = field.value === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => field.onChange(selected ? '' : opt.value)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={[
                      styles.genderChip,
                      {
                        backgroundColor: selected ? palette.primary : palette.surface,
                        borderColor: selected ? palette.primary : palette.borderStrong,
                      },
                    ]}
                  >
                    <AppText
                      style={[
                        styles.genderChipText,
                        { color: selected ? palette.textOnPrimary : palette.text },
                      ]}
                    >
                      {opt.label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          )}
        />
      </View>

      <Card style={styles.groupCard}>
        <AppText variant="label">Ngày sinh dương lịch (không bắt buộc)</AppText>
        <View style={styles.row}>
          <Controller
            control={control}
            name="birthDay"
            render={({ field }) => (
              <View style={styles.flex}>
                <TextField
                  label="Ngày"
                  placeholder="15"
                  keyboardType="number-pad"
                  maxLength={2}
                  value={field.value ?? ''}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={formState.errors.birthDay?.message}
                />
              </View>
            )}
          />
          <Controller
            control={control}
            name="birthMonth"
            render={({ field }) => (
              <View style={styles.flex}>
                <TextField
                  label="Tháng"
                  placeholder="05"
                  keyboardType="number-pad"
                  maxLength={2}
                  value={field.value ?? ''}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={formState.errors.birthMonth?.message}
                />
              </View>
            )}
          />
          <Controller
            control={control}
            name="birthYear"
            render={({ field }) => (
              <View style={styles.yearCol}>
                <TextField
                  label="Năm"
                  placeholder="1965"
                  keyboardType="number-pad"
                  maxLength={4}
                  value={field.value ?? ''}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={formState.errors.birthYear?.message}
                />
              </View>
            )}
          />
        </View>
      </Card>

      <Card style={styles.groupCard}>
        <AppText variant="bodyStrong">Quan hệ trong cây gia phả</AppText>
        <AppText variant="caption" color={palette.textSecondary}>
          Mục Cha chỉ hiện những người Cha, mục Mẹ chỉ hiện những người Mẹ; chọn một bên sẽ tự điền người phối ngẫu tương ứng.
        </AppText>
        <Controller
          control={control}
          name="fatherId"
          render={({ field }) => (
            <SelectField
              label="Cha (Bố)"
              value={field.value ?? ''}
              options={fatherOptions}
              onChange={val => {
                const nextFatherId = String(val);
                const curMotherId = getValues('motherId') ?? '';
                field.onChange(nextFatherId);
                const pairedMotherId = resolvePairedParentId(
                  nextFatherId,
                  'FATHER',
                  curMotherId,
                  persons,
                  personId,
                );
                if (pairedMotherId !== curMotherId) {
                  setValue('motherId', pairedMotherId, {
                    shouldDirty: true,
                    shouldTouch: true,
                    shouldValidate: true,
                  });
                }
              }}
              placeholder="Chọn người Cha"
            />
          )}
        />
        <Controller
          control={control}
          name="motherId"
          render={({ field }) => (
            <SelectField
              label="Mẹ"
              value={field.value ?? ''}
              options={motherOptions}
              onChange={val => {
                const nextMotherId = String(val);
                const curFatherId = getValues('fatherId') ?? '';
                field.onChange(nextMotherId);
                const pairedFatherId = resolvePairedParentId(
                  nextMotherId,
                  'MOTHER',
                  curFatherId,
                  persons,
                  personId,
                );
                if (pairedFatherId !== curFatherId) {
                  setValue('fatherId', pairedFatherId, {
                    shouldDirty: true,
                    shouldTouch: true,
                    shouldValidate: true,
                  });
                }
              }}
              placeholder="Chọn người Mẹ"
            />
          )}
        />

        {!canPickSpouse ? (
          <View
            style={[
              styles.spouseLockedBox,
              { backgroundColor: palette.surfaceSunken, borderColor: palette.border },
            ]}
          >
            <Heart size={15} color={palette.textSecondary} />
            <AppText variant="caption" color={palette.textSecondary} style={styles.flex}>
              Chọn giới tính Nam ở trên để mở mục Chọn Vợ, hoặc Nữ để mở mục Chọn Chồng.
            </AppText>
          </View>
        ) : (
          <View style={styles.spouseSection}>
            <View style={styles.spouseHeaderRow}>
              <AppText variant="label">{`Chọn ${spouseRoleNoun}`}</AppText>
              {!presetSpouseId && (
                <View
                  style={[
                    styles.modeTabs,
                    { backgroundColor: palette.surfaceSunken, borderColor: palette.border },
                  ]}
                >
                  <Pressable
                    onPress={() => {
                      setSpouseMode('EXISTING');
                      setNewSpouseError(null);
                    }}
                    accessibilityRole="button"
                    style={[
                      styles.modeTab,
                      spouseMode === 'EXISTING' && { backgroundColor: palette.primary },
                    ]}
                  >
                    <AppText
                      style={[
                        styles.modeTabText,
                        {
                          color:
                            spouseMode === 'EXISTING' ? palette.textOnPrimary : palette.textSecondary,
                        },
                      ]}
                    >
                      {`Trên cây (${eligibleSpouses.length})`}
                    </AppText>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setSpouseMode('NEW');
                      setValue('spouseId', '', { shouldDirty: true });
                      setNewSpouseError(null);
                    }}
                    accessibilityRole="button"
                    style={[
                      styles.modeTab,
                      spouseMode === 'NEW' && { backgroundColor: palette.primary },
                    ]}
                  >
                    <AppText
                      style={[
                        styles.modeTabText,
                        {
                          color: spouseMode === 'NEW' ? palette.textOnPrimary : palette.textSecondary,
                        },
                      ]}
                    >
                      {`+ ${spouseRoleNoun} mới`}
                    </AppText>
                  </Pressable>
                </View>
              )}
            </View>

            {spouseMode === 'EXISTING' ? (
              eligibleSpouses.length > 0 ? (
                <Controller
                  control={control}
                  name="spouseId"
                  render={({ field }) => (
                    <SelectField
                      label={`Chọn ${spouseRoleNoun} từ cây gia phả`}
                      value={field.value ?? ''}
                      options={spouseOptions}
                      onChange={field.onChange}
                      placeholder={`Chọn người ${spouseRoleNoun.toLowerCase()} (khác huyết thống)`}
                    />
                  )}
                />
              ) : (
                <View
                  style={[
                    styles.emptySpouseCard,
                    { backgroundColor: palette.surfaceSunken, borderColor: palette.border },
                  ]}
                >
                  <AppText variant="caption" color={palette.textSecondary}>
                    {`Chưa có người ${
                      watchedGender === 'MALE' ? 'nữ' : 'nam'
                    } ngoại tộc độc thân nào trên cây (đã tự động ẩn toàn bộ người cùng huyết thống).`}
                  </AppText>
                  {!presetSpouseId && (
                    <Pressable
                      onPress={() => {
                        setSpouseMode('NEW');
                        setNewSpouseError(null);
                      }}
                      accessibilityRole="button"
                      style={[
                        styles.inlineCreateTrigger,
                        { backgroundColor: palette.primarySoft, borderColor: palette.primary },
                      ]}
                    >
                      <UserPlus size={15} color={palette.primary} />
                      <AppText style={[styles.inlineCreateTriggerText, { color: palette.primary }]}>
                        {`Nhập nhanh hồ sơ ${spouseRoleNoun} mới (${
                          watchedGender === 'MALE' ? 'con dâu' : 'con rể'
                        })`}
                      </AppText>
                    </Pressable>
                  )}
                </View>
              )
            ) : (
              <View
                style={[
                  styles.inlineSpouseForm,
                  { backgroundColor: palette.surfaceSunken, borderColor: palette.borderStrong },
                ]}
              >
                <AppText variant="caption" color={palette.primary}>
                  {`Thêm nhanh ${spouseRoleNoun} mới (${
                    watchedGender === 'MALE' ? 'Nữ · con dâu ngoại tộc' : 'Nam · con rể ngoại tộc'
                  }) — tự động kết đôi ♥ khi Lưu`}
                </AppText>
                <TextField
                  label={`Họ và tên ${spouseRoleNoun}`}
                  placeholder={watchedGender === 'MALE' ? 'Lê Minh Thư' : 'Trần Quốc Bảo'}
                  autoCapitalize="words"
                  value={newSpouseName}
                  onChangeText={t => {
                    setNewSpouseName(t);
                    if (newSpouseError) setNewSpouseError(null);
                  }}
                  error={newSpouseError ?? undefined}
                />
                <TextField
                  label={`Tên gọi của ${spouseRoleNoun} (không bắt buộc)`}
                  placeholder={watchedGender === 'MALE' ? 'Vợ Hiếu, Mợ Tư...' : 'Chồng Mai, Dượng Út...'}
                  value={newSpouseNickname}
                  onChangeText={setNewSpouseNickname}
                />
              </View>
            )}
          </View>
        )}

        <Controller
          control={control}
          name="memberId"
          render={({ field }) => (
            <SelectField
              label="Liên kết thành viên dùng ứng dụng"
              value={field.value ?? ''}
              options={memberOptions}
              onChange={field.onChange}
              placeholder="Chưa liên kết"
            />
          )}
        />
      </Card>

      <Card>
        <Controller
          control={control}
          name="deceased"
          render={({ field }) => (
            <SwitchRow
              label="Đã khuất"
              description="Để lưu ngày mất và nhắc ngày giỗ."
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      </Card>

      {deceased && (
        <Card style={styles.groupCard}>
          <AppText variant="label">Ngày mất (âm lịch)</AppText>
          <View style={styles.row}>
            <Controller
              control={control}
              name="deathLunarDay"
              render={({ field }) => (
                <View style={styles.flex}>
                  <TextField
                    label="Ngày"
                    placeholder="21"
                    keyboardType="number-pad"
                    maxLength={2}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    error={formState.errors.deathLunarDay?.message}
                  />
                </View>
              )}
            />
            <Controller
              control={control}
              name="deathLunarMonth"
              render={({ field }) => (
                <View style={styles.flex}>
                  <TextField
                    label="Tháng"
                    placeholder="10"
                    keyboardType="number-pad"
                    maxLength={2}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    error={formState.errors.deathLunarMonth?.message}
                  />
                </View>
              )}
            />
          </View>
          <AppText variant="caption" color={palette.textSecondary}>
            Năm nào tháng đó chỉ có 29 ngày thì giỗ ngày 30 sẽ được tính vào ngày 29.
          </AppText>
          {!isEdit && (
            <Controller
              control={control}
              name="createAnniversary"
              render={({ field }) => (
                <SwitchRow
                  label="Thêm ngày giỗ vào lịch"
                  description="Tạo sự kiện giỗ hằng năm theo âm lịch và nhắc cả nhà."
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          )}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  footer: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  yearCol: { flex: 1.3 },
  row: { flexDirection: 'row', gap: spacing.sm },
  fieldGroup: { gap: spacing.xs + 2 },
  genderRow: { flexDirection: 'row', gap: spacing.sm },
  genderChip: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  genderChipText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 14,
  },
  groupCard: { gap: spacing.md },
  contextBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  spouseLockedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  spouseSection: {
    gap: spacing.sm,
  },
  spouseHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  modeTabs: {
    flexDirection: 'row',
    borderRadius: radius.pill,
    borderWidth: 1,
    padding: 2,
    gap: 2,
  },
  modeTab: {
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  modeTabText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 12,
  },
  emptySpouseCard: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
  },
  inlineCreateTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  inlineCreateTriggerText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 13,
  },
  inlineSpouseForm: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
  },
});

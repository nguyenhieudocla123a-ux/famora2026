import type { FamilyPerson, PersonGender } from '../../../shared/types/domain';
import { parseIso } from '../../../shared/utils/date';

const MALE_PREFIX_RE = /^(cụ ông|ông|bố|ba|cha|tía|bác trai|chú|cậu|dượng|anh|em trai|con trai|cháu trai)\b/i;
const FEMALE_PREFIX_RE = /^(cụ bà|bà|mẹ|má|u|bác gái|cô|dì|mợ|thím|chị|em gái|con gái|cháu gái)\b/i;

/**
 * Infers effective gender ('MALE' | 'FEMALE' | 'OTHER' | undefined) using explicit gender first,
 * then existing parent roles in the tree, then Vietnamese kinship prefixes.
 */
export function inferEffectiveGender(
  person: FamilyPerson,
  allPersons: FamilyPerson[],
): PersonGender | undefined {
  if (person.gender) {
    return person.gender;
  }
  if (allPersons.some(p => p.fatherId === person.id)) {
    return 'MALE';
  }
  if (allPersons.some(p => p.motherId === person.id)) {
    return 'FEMALE';
  }
  const label = `${person.nickname ?? ''} ${person.fullName}`.trim();
  if (MALE_PREFIX_RE.test(label)) {
    return 'MALE';
  }
  if (FEMALE_PREFIX_RE.test(label)) {
    return 'FEMALE';
  }
  return undefined;
}

/** Collects all strict descendants (children, grandchildren, ...) of a person. */
export function collectDescendantIds(personId: string | undefined, allPersons: FamilyPerson[]): Set<string> {
  const result = new Set<string>();
  if (!personId) {
    return result;
  }
  const stack = [personId];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    for (const p of allPersons) {
      if ((p.fatherId === cur || p.motherId === cur) && !result.has(p.id)) {
        result.add(p.id);
        stack.push(p.id);
      }
    }
  }
  return result;
}

/** Collects all strict ancestors (parents, grandparents, ...) of a person. */
export function collectAncestorIds(
  fatherId: string | undefined,
  motherId: string | undefined,
  allPersons: FamilyPerson[],
): Set<string> {
  const byId = new Map(allPersons.map(p => [p.id, p]));
  const result = new Set<string>();
  const stack = [fatherId, motherId].filter((id): id is string => Boolean(id));
  while (stack.length > 0) {
    const cur = stack.pop()!;
    if (result.has(cur)) {
      continue;
    }
    result.add(cur);
    const node = byId.get(cur);
    if (node?.fatherId) stack.push(node.fatherId);
    if (node?.motherId) stack.push(node.motherId);
  }
  return result;
}

function birthYearOf(person: FamilyPerson): number | undefined {
  return person.birthDateSolar ? parseIso(person.birthDateSolar).y : undefined;
}

export interface ParentFilterContext {
  allPersons: FamilyPerson[];
  selfId?: string;
  childIdToLinkParent?: string;
  currentSpouseId?: string;
  selfBirthYear?: number;
}

/** Only eligible male relatives can appear in the "Cha (Bố)" selector. */
export function getFatherCandidates(ctx: ParentFilterContext): FamilyPerson[] {
  const descendants = collectDescendantIds(ctx.selfId, ctx.allPersons);
  return ctx.allPersons.filter(p => {
    if (p.id === ctx.selfId || p.id === ctx.childIdToLinkParent || p.id === ctx.currentSpouseId) {
      return false;
    }
    if (descendants.has(p.id)) {
      return false;
    }
    if (inferEffectiveGender(p, ctx.allPersons) !== 'MALE') {
      return false;
    }
    const pYear = birthYearOf(p);
    if (ctx.selfBirthYear && pYear && pYear >= ctx.selfBirthYear) {
      return false;
    }
    return true;
  });
}

/** Only eligible female relatives can appear in the "Mẹ" selector. */
export function getMotherCandidates(ctx: ParentFilterContext): FamilyPerson[] {
  const descendants = collectDescendantIds(ctx.selfId, ctx.allPersons);
  return ctx.allPersons.filter(p => {
    if (p.id === ctx.selfId || p.id === ctx.childIdToLinkParent || p.id === ctx.currentSpouseId) {
      return false;
    }
    if (descendants.has(p.id)) {
      return false;
    }
    if (inferEffectiveGender(p, ctx.allPersons) !== 'FEMALE') {
      return false;
    }
    const pYear = birthYearOf(p);
    if (ctx.selfBirthYear && pYear && pYear >= ctx.selfBirthYear) {
      return false;
    }
    return true;
  });
}

export interface SpouseFilterContext {
  allPersons: FamilyPerson[];
  selfId?: string;
  selfGender?: PersonGender | '';
  fatherId?: string;
  motherId?: string;
  childIdToLinkParent?: string;
}

/**
 * Eligible spouse candidates:
 * - Excludes self, ancestors, descendants, and siblings sharing the same father or mother
 * - Excludes people already married to someone else
 * - Filters to opposite gender when selfGender is MALE or FEMALE
 */
export function getSpouseCandidates(ctx: SpouseFilterContext): FamilyPerson[] {
  const descendants = collectDescendantIds(ctx.selfId, ctx.allPersons);
  const ancestors = collectAncestorIds(ctx.fatherId || undefined, ctx.motherId || undefined, ctx.allPersons);

  return ctx.allPersons.filter(p => {
    if (p.id === ctx.selfId || p.id === ctx.childIdToLinkParent) {
      return false;
    }
    if (descendants.has(p.id) || ancestors.has(p.id)) {
      return false;
    }
    if (ctx.fatherId && p.fatherId && p.fatherId === ctx.fatherId) {
      return false;
    }
    if (ctx.motherId && p.motherId && p.motherId === ctx.motherId) {
      return false;
    }
    if (p.spouseId && p.spouseId !== ctx.selfId) {
      return false;
    }
    const candidateGender = inferEffectiveGender(p, ctx.allPersons);
    if (ctx.selfGender === 'MALE' && candidateGender === 'MALE') {
      return false;
    }
    if (ctx.selfGender === 'FEMALE' && candidateGender === 'FEMALE') {
      return false;
    }
    return true;
  });
}

/**
 * Given a newly chosen parent (Father or Mother), returns the auto-paired co-parent ID:
 * - If the chosen parent has a valid spouse of compatible gender, returns that spouse's ID.
 * - If the chosen parent has no spouse, preserves `currentOtherParentId` ONLY if that other parent
 *   is not married to someone else; otherwise clears to `''`.
 */
export function resolvePairedParentId(
  selectedParentId: string,
  role: 'FATHER' | 'MOTHER',
  currentOtherParentId: string,
  allPersons: FamilyPerson[],
  selfId?: string,
): string {
  if (!selectedParentId) {
    return currentOtherParentId;
  }
  const byId = new Map(allPersons.map(p => [p.id, p]));
  const chosen = byId.get(selectedParentId);
  if (!chosen) {
    return currentOtherParentId;
  }
  if (chosen.spouseId && chosen.spouseId !== selfId) {
    const spouse = byId.get(chosen.spouseId);
    if (spouse) {
      const spouseGender = inferEffectiveGender(spouse, allPersons);
      const expectedGender = role === 'FATHER' ? 'FEMALE' : 'MALE';
      if (!spouseGender || spouseGender === expectedGender || spouseGender === 'OTHER') {
        return spouse.id;
      }
    }
  }
  if (currentOtherParentId) {
    const curOther = byId.get(currentOtherParentId);
    if (curOther?.spouseId && curOther.spouseId !== selectedParentId) {
      return '';
    }
  }
  return currentOtherParentId;
}

import type { FamilyPerson, PersonGender } from '../../../shared/types/domain';
import { parseIso } from '../../../shared/utils/date';

const MALE_PREFIX_RE = /^(?:cụ ông|ông|bố|ba|cha|tía|bác trai|chú|cậu|dượng|anh|em trai|con trai|cháu trai)(?=$|\s|[.,;:/()-])/i;
const FEMALE_PREFIX_RE = /^(?:cụ bà|bà|mẹ|má|u|bác gái|cô|dì|mợ|thím|chị|em gái|con gái|cháu gái)(?=$|\s|[.,;:/()-])/i;

const FATHER_TITLE_RE = /^(?:cụ ông|ông|bố|ba|cha|tía|bác trai|bác|chú|cậu|dượng)(?=$|\s|[.,;:/()-])/i;
const MOTHER_TITLE_RE = /^(?:cụ bà|bà|mẹ|má|u|bác gái|cô|dì|mợ|thím)(?=$|\s|[.,;:/()-])/i;
const CHILD_PREFIX_RE = /^(?:bé|con|con trai|con gái|cháu|cháu trai|cháu gái|út nhỏ)(?=$|\s|[.,;:/()-])/i;
const FEMALE_MIDDLE_RE = /(?:^|\s)thị(?=$|\s)/i;
const MALE_MIDDLE_RE = /(?:^|\s)văn(?=$|\s)/i;

const MIN_PARENT_AGE = 16;
const MIN_PARENT_AGE_GAP = 12;

function directGenderSignal(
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
  if (FEMALE_MIDDLE_RE.test(person.fullName)) {
    return 'FEMALE';
  }
  if (MALE_MIDDLE_RE.test(person.fullName)) {
    return 'MALE';
  }
  return undefined;
}

function findSpouseOf(person: FamilyPerson, allPersons: FamilyPerson[]): FamilyPerson | undefined {
  if (person.spouseId) {
    const direct = allPersons.find(p => p.id === person.spouseId);
    if (direct) {
      return direct;
    }
  }
  return allPersons.find(p => p.spouseId === person.id);
}

/**
 * Infers effective gender ('MALE' | 'FEMALE' | 'OTHER' | undefined) using explicit gender,
 * parent roles, kinship titles, Vietnamese middle-name cues, and spouse's gender.
 */
export function inferEffectiveGender(
  person: FamilyPerson,
  allPersons: FamilyPerson[],
): PersonGender | undefined {
  const direct = directGenderSignal(person, allPersons);
  if (direct) {
    return direct;
  }
  const spouse = findSpouseOf(person, allPersons);
  if (spouse) {
    const spouseGender = directGenderSignal(spouse, allPersons);
    if (spouseGender === 'FEMALE') {
      return 'MALE';
    }
    if (spouseGender === 'MALE') {
      return 'FEMALE';
    }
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

/** Collects a person's full blood lineage upward: {selfId} ∪ all strict ancestors. */
export function collectLineageIds(
  selfId: string | undefined,
  fatherId: string | undefined,
  motherId: string | undefined,
  allPersons: FamilyPerson[],
): Set<string> {
  const lineage = collectAncestorIds(fatherId, motherId, allPersons);
  if (selfId) {
    lineage.add(selfId);
  }
  return lineage;
}

/**
 * Returns true if two people share ANY common blood ancestor on the tree
 * (covers direct ancestor/descendant, full/half siblings, aunt/uncle-nephew/niece, and cousins of all degrees).
 */
export function sharesBloodline(
  self: { selfId?: string; fatherId?: string; motherId?: string },
  candidate: FamilyPerson,
  allPersons: FamilyPerson[],
): boolean {
  if (self.selfId && self.selfId === candidate.id) {
    return true;
  }
  const selfLineage = collectLineageIds(self.selfId, self.fatherId, self.motherId, allPersons);
  const candidateLineage = collectLineageIds(
    candidate.id,
    candidate.fatherId,
    candidate.motherId,
    allPersons,
  );
  for (const id of selfLineage) {
    if (candidateLineage.has(id)) {
      return true;
    }
  }
  return false;
}

function birthYearOf(person: FamilyPerson): number | undefined {
  return person.birthDateSolar ? parseIso(person.birthDateSolar).y : undefined;
}

function isMarriedOrParent(person: FamilyPerson, allPersons: FamilyPerson[]): boolean {
  if (person.spouseId || allPersons.some(p => p.spouseId === person.id)) {
    return true;
  }
  return allPersons.some(p => p.fatherId === person.id || p.motherId === person.id);
}

function isMinorOrChildProfile(person: FamilyPerson, allPersons: FamilyPerson[]): boolean {
  if (isMarriedOrParent(person, allPersons)) {
    return false;
  }
  const label = `${person.nickname ?? ''} ${person.fullName}`.trim();
  if (CHILD_PREFIX_RE.test(label)) {
    return true;
  }
  const pYear = birthYearOf(person);
  if (pYear !== undefined) {
    const currentYear = new Date().getFullYear();
    if (currentYear - pYear < MIN_PARENT_AGE) {
      return true;
    }
  }
  return false;
}

function isFatherFigure(person: FamilyPerson, allPersons: FamilyPerson[]): boolean {
  if (allPersons.some(c => c.fatherId === person.id)) {
    return true;
  }
  if (person.spouseId || allPersons.some(s => s.spouseId === person.id)) {
    return true;
  }
  const label = `${person.nickname ?? ''} ${person.fullName}`.trim();
  if (FATHER_TITLE_RE.test(label)) {
    return true;
  }
  return !person.fatherId && !person.motherId;
}

function isMotherFigure(person: FamilyPerson, allPersons: FamilyPerson[]): boolean {
  if (allPersons.some(c => c.motherId === person.id)) {
    return true;
  }
  if (person.spouseId || allPersons.some(s => s.spouseId === person.id)) {
    return true;
  }
  const label = `${person.nickname ?? ''} ${person.fullName}`.trim();
  if (MOTHER_TITLE_RE.test(label)) {
    return true;
  }
  return !person.fatherId && !person.motherId;
}

export interface ParentFilterContext {
  allPersons: FamilyPerson[];
  selfId?: string;
  childIdToLinkParent?: string;
  currentSpouseId?: string;
  selfBirthYear?: number;
}

/**
 * Only eligible father figures appear in the "Cha (Bố)" selector:
 * excludes females, self/spouse/descendants, children/minors (e.g. Bé Bắp), and unmarried
 * leaf-generation sons/siblings (e.g. Anh Cả) whenever parent figures already exist in the tree.
 */
export function getFatherCandidates(ctx: ParentFilterContext): FamilyPerson[] {
  const descendants = collectDescendantIds(ctx.selfId, ctx.allPersons);
  const eligibleMales = ctx.allPersons.filter(p => {
    if (p.id === ctx.selfId || p.id === ctx.childIdToLinkParent || p.id === ctx.currentSpouseId) {
      return false;
    }
    if (descendants.has(p.id)) {
      return false;
    }
    if (inferEffectiveGender(p, ctx.allPersons) !== 'MALE') {
      return false;
    }
    if (isMinorOrChildProfile(p, ctx.allPersons)) {
      return false;
    }
    const pYear = birthYearOf(p);
    if (ctx.selfBirthYear && pYear && pYear > ctx.selfBirthYear - MIN_PARENT_AGE_GAP) {
      return false;
    }
    return true;
  });

  const strictFathers = eligibleMales.filter(p => isFatherFigure(p, ctx.allPersons));
  return strictFathers.length > 0 ? strictFathers : eligibleMales;
}

/**
 * Only eligible mother figures appear in the "Mẹ" selector:
 * excludes males, self/spouse/descendants, children/minors, and unmarried leaf-generation
 * daughters/siblings (e.g. Em Gái) whenever mother figures already exist in the tree.
 */
export function getMotherCandidates(ctx: ParentFilterContext): FamilyPerson[] {
  const descendants = collectDescendantIds(ctx.selfId, ctx.allPersons);
  const eligibleFemales = ctx.allPersons.filter(p => {
    if (p.id === ctx.selfId || p.id === ctx.childIdToLinkParent || p.id === ctx.currentSpouseId) {
      return false;
    }
    if (descendants.has(p.id)) {
      return false;
    }
    if (inferEffectiveGender(p, ctx.allPersons) !== 'FEMALE') {
      return false;
    }
    if (isMinorOrChildProfile(p, ctx.allPersons)) {
      return false;
    }
    const pYear = birthYearOf(p);
    if (ctx.selfBirthYear && pYear && pYear > ctx.selfBirthYear - MIN_PARENT_AGE_GAP) {
      return false;
    }
    return true;
  });

  const strictMothers = eligibleFemales.filter(p => isMotherFigure(p, ctx.allPersons));
  return strictMothers.length > 0 ? strictMothers : eligibleFemales;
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
 * - Requires explicit MALE or FEMALE selfGender (MALE -> only FEMALE wives; FEMALE -> only MALE husbands)
 * - Excludes EVERY consanguineous relative sharing any common ancestor on the tree
 *   (direct ancestors/descendants, siblings, aunts/uncles-nephews/nieces, cousins of all generations)
 * - Excludes people already married to someone else and minors/child profiles
 */
export function getSpouseCandidates(ctx: SpouseFilterContext): FamilyPerson[] {
  if (ctx.selfGender !== 'MALE' && ctx.selfGender !== 'FEMALE') {
    return [];
  }
  const requiredSpouseGender: PersonGender = ctx.selfGender === 'MALE' ? 'FEMALE' : 'MALE';

  return ctx.allPersons.filter(p => {
    if (p.id === ctx.selfId || p.id === ctx.childIdToLinkParent) {
      return false;
    }
    if (
      sharesBloodline(
        {
          selfId: ctx.selfId,
          fatherId: ctx.fatherId || undefined,
          motherId: ctx.motherId || undefined,
        },
        p,
        ctx.allPersons,
      )
    ) {
      return false;
    }
    if (p.spouseId && p.spouseId !== ctx.selfId) {
      return false;
    }
    if (ctx.allPersons.some(other => other.id !== ctx.selfId && other.spouseId === p.id)) {
      return false;
    }
    if (isMinorOrChildProfile(p, ctx.allPersons)) {
      return false;
    }
    const candidateGender = inferEffectiveGender(p, ctx.allPersons);
    return candidateGender === requiredSpouseGender;
  });
}

function findPartnerParent(
  chosen: FamilyPerson,
  role: 'FATHER' | 'MOTHER',
  allPersons: FamilyPerson[],
  byId: Map<string, FamilyPerson>,
  selfId?: string,
): FamilyPerson | undefined {
  const directSpouse = findSpouseOf(chosen, allPersons);
  if (directSpouse && directSpouse.id !== selfId) {
    const spouseGender = inferEffectiveGender(directSpouse, allPersons);
    const expectedGender = role === 'FATHER' ? 'FEMALE' : 'MALE';
    if (!spouseGender || spouseGender === expectedGender || spouseGender === 'OTHER') {
      return directSpouse;
    }
  }

  for (const child of allPersons) {
    if (child.id === selfId) {
      continue;
    }
    if (role === 'FATHER' && child.fatherId === chosen.id && child.motherId && child.motherId !== selfId) {
      const coMother = byId.get(child.motherId);
      if (coMother) {
        return coMother;
      }
    }
    if (role === 'MOTHER' && child.motherId === chosen.id && child.fatherId && child.fatherId !== selfId) {
      const coFather = byId.get(child.fatherId);
      if (coFather) {
        return coFather;
      }
    }
  }
  return undefined;
}

/**
 * Given a newly chosen parent (Father or Mother), returns the auto-paired co-parent ID:
 * - If the chosen parent has a spouse (or co-parent from existing children), returns that partner's ID.
 * - If the chosen parent is single (e.g. Cô Út), clears the other field if that other person is married to someone else.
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

  const partner = findPartnerParent(chosen, role, allPersons, byId, selfId);
  if (partner) {
    return partner.id;
  }

  if (currentOtherParentId) {
    const curOther = byId.get(currentOtherParentId);
    if (curOther) {
      const otherSpouse = findSpouseOf(curOther, allPersons);
      if (otherSpouse && otherSpouse.id !== selectedParentId) {
        return '';
      }
      const otherPartner = findPartnerParent(
        curOther,
        role === 'FATHER' ? 'MOTHER' : 'FATHER',
        allPersons,
        byId,
        selfId,
      );
      if (otherPartner && otherPartner.id !== selectedParentId) {
        return '';
      }
    }
  }
  return currentOtherParentId;
}

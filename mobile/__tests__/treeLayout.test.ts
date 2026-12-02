import { computeFamilyTreeLayout } from '../src/features/family/tree/treeLayout';
import {
  getFatherCandidates,
  getMotherCandidates,
  getSpouseCandidates,
  resolvePairedParentId,
  sharesBloodline,
} from '../src/features/family/tree/personRelations';
import type { FamilyPerson } from '../src/shared/types/domain';

describe('computeFamilyTreeLayout', () => {
  it('handles empty list gracefully', () => {
    const res = computeFamilyTreeLayout([]);
    expect(res.nodes).toHaveLength(0);
    expect(res.generations).toHaveLength(0);
  });

  it('lays out 3 generations with couples and non-overlapping sibling subtrees', () => {
    const persons: FamilyPerson[] = [
      { id: '1', fullName: 'Nguyễn Văn Phúc', nickname: 'Ông nội', gender: 'MALE', isDeceased: true, spouseId: '2' },
      { id: '2', fullName: 'Phạm Thị Hòa', nickname: 'Bà nội', gender: 'FEMALE', isDeceased: true, spouseId: '1' },
      { id: '3', fullName: 'Nguyễn Văn Hùng', nickname: 'Bố', gender: 'MALE', isDeceased: false, fatherId: '1', motherId: '2', spouseId: '4' },
      { id: '4', fullName: 'Trần Thị Lan', nickname: 'Mẹ', gender: 'FEMALE', isDeceased: false, spouseId: '3' },
      { id: '5', fullName: 'Nguyễn Thị Mai', nickname: 'Cô Út', gender: 'FEMALE', isDeceased: false, fatherId: '1', motherId: '2' },
      { id: '6', fullName: 'Nguyễn Văn Hiếu', nickname: 'Hiếu', gender: 'MALE', isDeceased: false, fatherId: '3', motherId: '4' },
      { id: '7', fullName: 'Nguyễn Minh An', nickname: 'Bé An', gender: 'FEMALE', isDeceased: false, fatherId: '3', motherId: '4' },
    ];

    const layout = computeFamilyTreeLayout(persons);
    expect(layout.nodes).toHaveLength(7);
    expect(layout.spouseEdges).toHaveLength(2);
    expect(layout.generations.map(g => g.generation)).toEqual([1, 2, 3]);

    const byId = new Map(layout.nodes.map(n => [n.person.id, n]));
    expect(byId.get('1')!.generation).toBe(1);
    expect(byId.get('2')!.generation).toBe(1);
    expect(byId.get('3')!.generation).toBe(2);
    expect(byId.get('4')!.generation).toBe(2);
    expect(byId.get('5')!.generation).toBe(2);
    expect(byId.get('6')!.generation).toBe(3);
    expect(byId.get('7')!.generation).toBe(3);

    // Ensure no two cards on the same generation row overlap horizontally
    for (const gen of [1, 2, 3]) {
      const row = layout.nodes
        .filter(n => n.generation === gen)
        .sort((a, b) => a.x - b.x);
      for (let i = 1; i < row.length; i++) {
        expect(row[i].x).toBeGreaterThanOrEqual(row[i - 1].x + row[i - 1].width);
      }
    }
  });

  it('filters Father/Mother/Spouse candidates by gender and auto-fills paired spouse', () => {
    const persons: FamilyPerson[] = [
      { id: '1', fullName: 'Nguyễn Văn Phúc', nickname: 'Ông nội', gender: 'MALE', isDeceased: true, spouseId: '2' },
      { id: '2', fullName: 'Phạm Thị Hòa', nickname: 'Bà nội', gender: 'FEMALE', isDeceased: true, spouseId: '1' },
      { id: '3', fullName: 'Nguyễn Văn Hùng', nickname: 'Bố', gender: 'MALE', isDeceased: false, fatherId: '1', motherId: '2', spouseId: '4' },
      { id: '4', fullName: 'Trần Thị Lan', nickname: 'Mẹ', gender: 'FEMALE', isDeceased: false, spouseId: '3' },
      { id: '5', fullName: 'Nguyễn Thị Mai', nickname: 'Cô Út', gender: 'FEMALE', isDeceased: false, fatherId: '1', motherId: '2' },
      { id: '6', fullName: 'Lê Minh Tuấn', nickname: 'Chú Rể', gender: 'MALE', isDeceased: false },
    ];

    const fathers = getFatherCandidates({ allPersons: persons });
    expect(fathers.map(p => p.id)).toEqual(['1', '3', '6']);

    const mothers = getMotherCandidates({ allPersons: persons });
    expect(mothers.map(p => p.id)).toEqual(['2', '4', '5']);

    // Selecting Mother ('4') auto-fills Father ('3') and vice versa
    expect(resolvePairedParentId('4', 'MOTHER', '', persons)).toBe('3');
    expect(resolvePairedParentId('3', 'FATHER', '', persons)).toBe('4');
    // Switching Mother from '4' (married to '3') to unmarried '5' clears stale Father '3'
    expect(resolvePairedParentId('5', 'MOTHER', '3', persons)).toBe('');

    // Spouse candidates for unmarried female '5' ('Cô Út', parents '1' & '2'):
    // excludes ancestors ('1','2'), sibling ('3'), married people ('1','2','3','4'), and females -> leaves only '6'
    const spousesForCoUt = getSpouseCandidates({
      allPersons: persons,
      selfId: '5',
      selfGender: 'FEMALE',
      fatherId: '1',
      motherId: '2',
    });
    expect(spousesForCoUt.map(p => p.id)).toEqual(['6']);
  });

  it('excludes unmarried leaf-generation children and minors from Cha/Mẹ selectors and pairs co-parents both ways', () => {
    const sampleTree: FamilyPerson[] = [
      { id: '1', fullName: 'Nguyễn Văn Phúc', nickname: 'Ông nội', gender: 'MALE', birthDateSolar: '1942-02-10', isDeceased: true, spouseId: '2' },
      { id: '2', fullName: 'Phạm Thị Hòa', nickname: 'Bà nội', gender: 'FEMALE', birthDateSolar: '1945-07-19', isDeceased: true, spouseId: '1' },
      { id: '3', fullName: 'Nguyễn Văn Hùng', nickname: 'Bố', gender: 'MALE', birthDateSolar: '1970-05-12', isDeceased: false, fatherId: '1', motherId: '2', spouseId: '4' },
      { id: '4', fullName: 'Trần Thị Lan', nickname: 'Mẹ', gender: 'FEMALE', birthDateSolar: '1973-08-24', isDeceased: false, spouseId: '3' },
      { id: '5', fullName: 'Nguyễn Thị Mai', nickname: 'Cô Út', gender: 'FEMALE', birthDateSolar: '1978-11-03', isDeceased: false, fatherId: '1', motherId: '2' },
      { id: '6', fullName: 'Nguyễn Văn Hiếu', nickname: 'Anh Cả', isDeceased: false, fatherId: '3', motherId: '4' },
      { id: '7', fullName: 'Nguyễn Minh Anh', nickname: 'Em Gái', gender: 'FEMALE', birthDateSolar: '2004-09-18', isDeceased: false, fatherId: '3', motherId: '4' },
      { id: '8', fullName: 'Nguyễn Gia Bảo', nickname: 'Bé Bắp', gender: 'MALE', birthDateSolar: '2019-03-14', isDeceased: false, motherId: '5' },
    ];

    // Cha selector ONLY shows Ông nội ('1') and Bố ('3') — NOT Anh Cả ('6') or Bé Bắp ('8')
    expect(getFatherCandidates({ allPersons: sampleTree }).map(p => p.id)).toEqual(['1', '3']);

    // Mẹ selector ONLY shows Bà nội ('2'), Mẹ ('4'), and Cô Út ('5', mother of Bé Bắp) — NOT Em Gái ('7')
    expect(getMotherCandidates({ allPersons: sampleTree }).map(p => p.id)).toEqual(['2', '4', '5']);

    // Bidirectional auto-fill: Ông nội <-> Bà nội, Bố <-> Mẹ
    expect(resolvePairedParentId('1', 'FATHER', '', sampleTree)).toBe('2');
    expect(resolvePairedParentId('2', 'MOTHER', '', sampleTree)).toBe('1');
    expect(resolvePairedParentId('3', 'FATHER', '2', sampleTree)).toBe('4');
    expect(resolvePairedParentId('4', 'MOTHER', '1', sampleTree)).toBe('3');

    // Also infers co-parent from shared child even when spouseId was not set
    const unlinkedCouple: FamilyPerson[] = [
      { id: '10', fullName: 'Nguyễn Văn Nam', isDeceased: false },
      { id: '11', fullName: 'Lê Thị Hoa', isDeceased: false },
      { id: '12', fullName: 'Nguyễn Minh Khoa', nickname: 'Bé Khoa', gender: 'MALE', birthDateSolar: '2020-01-01', isDeceased: false, fatherId: '10', motherId: '11' },
    ];
    expect(getFatherCandidates({ allPersons: unlinkedCouple }).map(p => p.id)).toEqual(['10']);
    expect(getMotherCandidates({ allPersons: unlinkedCouple }).map(p => p.id)).toEqual(['11']);
    expect(resolvePairedParentId('10', 'FATHER', '', unlinkedCouple)).toBe('11');
    expect(resolvePairedParentId('11', 'MOTHER', '', unlinkedCouple)).toBe('10');

    // Consanguinity & gender-gated spouse rules (prevents To ♥ Cô Út, siblings, cousins, and wrong gender)
    const extendedTree: FamilyPerson[] = [
      ...sampleTree,
      { id: '9', fullName: 'Trần Thảo Vy', nickname: 'Em Họ', gender: 'FEMALE', birthDateSolar: '2003-04-10', isDeceased: false, motherId: '5' },
      { id: '15', fullName: 'Phạm Quốc Bảo', nickname: 'Chàng Rể', gender: 'MALE', birthDateSolar: '1999-06-01', isDeceased: false },
      { id: '16', fullName: 'Lê Minh Thư', nickname: 'Nàng Dâu', gender: 'FEMALE', birthDateSolar: '2002-08-15', isDeceased: false },
    ];

    // No gender selected -> spouse list stays empty (locked)
    expect(getSpouseCandidates({ allPersons: extendedTree, selfGender: '', fatherId: '3', motherId: '4' })).toEqual([]);

    // Aunt ('5' Cô Út) and Cousin ('9' Em Họ) share common ancestors Ông nội ('1') & Bà nội ('2') with To (son of '3' & '4')
    expect(sharesBloodline({ fatherId: '3', motherId: '4' }, extendedTree.find(p => p.id === '5')!, extendedTree)).toBe(true);
    expect(sharesBloodline({ fatherId: '3', motherId: '4' }, extendedTree.find(p => p.id === '9')!, extendedTree)).toBe(true);
    expect(sharesBloodline({ fatherId: '3', motherId: '4' }, extendedTree.find(p => p.id === '16')!, extendedTree)).toBe(false);

    // Male descendant of Bố & Mẹ -> ONLY non-blood female '16' (excludes aunt '5', sister '7', cousin '9', and male '15')
    expect(
      getSpouseCandidates({
        allPersons: extendedTree,
        selfGender: 'MALE',
        fatherId: '3',
        motherId: '4',
      }).map(p => p.id),
    ).toEqual(['16']);

    // Female '5' (Cô Út) -> ONLY non-blood male '15'
    expect(
      getSpouseCandidates({
        allPersons: extendedTree,
        selfId: '5',
        selfGender: 'FEMALE',
        fatherId: '1',
        motherId: '2',
      }).map(p => p.id),
    ).toEqual(['15']);
  });
});

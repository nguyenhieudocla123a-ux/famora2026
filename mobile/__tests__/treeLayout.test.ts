import { computeFamilyTreeLayout } from '../src/features/family/tree/treeLayout';
import {
  getFatherCandidates,
  getMotherCandidates,
  getSpouseCandidates,
  resolvePairedParentId,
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
});

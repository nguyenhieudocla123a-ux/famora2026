import { computeFamilyTreeLayout } from '../src/features/family/tree/treeLayout';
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
});

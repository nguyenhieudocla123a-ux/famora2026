import type { FamilyPerson } from '../../../shared/types/domain';

export const TREE_METRICS = {
  nodeWidth: 148,
  nodeHeight: 112,
  coupleGap: 28,
  siblingGap: 24,
  branchGap: 44,
  rowGap: 172,
  padLeft: 86,
  padRight: 40,
  padTop: 36,
  padBottom: 48,
} as const;

export interface PositionedPerson {
  person: FamilyPerson;
  x: number;
  y: number;
  width: number;
  height: number;
  generation: number;
}

export interface SpouseEdge {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  midX: number;
  midY: number;
}

export interface LineageEdge {
  id: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}

export interface GenerationBand {
  generation: number;
  y: number;
  count: number;
}

export interface FamilyTreeLayout {
  nodes: PositionedPerson[];
  spouseEdges: SpouseEdge[];
  lineageEdges: LineageEdge[];
  generations: GenerationBand[];
  width: number;
  height: number;
}

interface CoupleUnit {
  id: string;
  primary: FamilyPerson;
  partner?: FamilyPerson;
  parentUnit?: CoupleUnit;
  children: CoupleUnit[];
  depth: number;
  subtreeWidth: number;
  anchorX: number;
  y: number;
}

function hasParentInSet(p: FamilyPerson, byId: Map<string, FamilyPerson>): boolean {
  return Boolean((p.fatherId && byId.has(p.fatherId)) || (p.motherId && byId.has(p.motherId)));
}

function compareSiblingOrder(a: FamilyPerson, b: FamilyPerson): number {
  if (a.birthDateSolar && b.birthDateSolar && a.birthDateSolar !== b.birthDateSolar) {
    return a.birthDateSolar.localeCompare(b.birthDateSolar);
  }
  if (a.birthDateSolar && !b.birthDateSolar) return -1;
  if (!a.birthDateSolar && b.birthDateSolar) return 1;
  const numA = Number(a.id);
  const numB = Number(b.id);
  if (!Number.isNaN(numA) && !Number.isNaN(numB) && numA !== numB) {
    return numA - numB;
  }
  return a.fullName.localeCompare(b.fullName, 'vi');
}

function orderCouple(
  a: FamilyPerson,
  b: FamilyPerson,
  byId: Map<string, FamilyPerson>,
): [FamilyPerson, FamilyPerson] {
  const aHasParent = hasParentInSet(a, byId);
  const bHasParent = hasParentInSet(b, byId);
  if (aHasParent && !bHasParent) return [a, b];
  if (bHasParent && !aHasParent) return [b, a];
  if (a.gender === 'MALE' && b.gender === 'FEMALE') return [a, b];
  if (b.gender === 'MALE' && a.gender === 'FEMALE') return [b, a];
  return compareSiblingOrder(a, b) <= 0 ? [a, b] : [b, a];
}

/**
 * Deterministic Reingold-Tilford-inspired genealogical layout:
 * 1. Pairs spouses side-by-side into CoupleUnits.
 * 2. Computes generation depth via DAG longest-path relaxation (immune to cycles).
 * 3. Measures bottom-up subtree widths so sibling branches never overlap.
 * 4. Centers parents above children and emits spouse + lineage connector geometry.
 */
export function computeFamilyTreeLayout(persons: FamilyPerson[]): FamilyTreeLayout {
  if (persons.length === 0) {
    return {
      nodes: [],
      spouseEdges: [],
      lineageEdges: [],
      generations: [],
      width: 360,
      height: 320,
    };
  }

  const {
    nodeWidth,
    nodeHeight,
    coupleGap,
    siblingGap,
    branchGap,
    rowGap,
    padLeft,
    padRight,
    padTop,
    padBottom,
  } = TREE_METRICS;

  const byId = new Map<string, FamilyPerson>();
  for (const p of persons) {
    byId.set(p.id, p);
  }

  // 1. Group spouses into CoupleUnits
  const paired = new Set<string>();
  const units: CoupleUnit[] = [];
  const unitOfPerson = new Map<string, CoupleUnit>();

  const sortedPersons = [...persons].sort(compareSiblingOrder);
  for (const p of sortedPersons) {
    if (paired.has(p.id)) continue;
    let partner: FamilyPerson | undefined;
    if (p.spouseId && byId.has(p.spouseId) && !paired.has(p.spouseId) && p.spouseId !== p.id) {
      partner = byId.get(p.spouseId);
    } else {
      // Fallback if only the other side holds spouseId
      partner = sortedPersons.find(
        cand => !paired.has(cand.id) && cand.id !== p.id && cand.spouseId === p.id,
      );
    }

    if (partner) {
      paired.add(p.id);
      paired.add(partner.id);
      const [primary, second] = orderCouple(p, partner, byId);
      const explicitGen = primary.generation ?? second.generation;
      const unit: CoupleUnit = {
        id: `u-${primary.id}-${second.id}`,
        primary,
        partner: second,
        children: [],
        depth: explicitGen ? Math.max(0, explicitGen - 1) : 0,
        subtreeWidth: 0,
        anchorX: 0,
        y: 0,
      };
      units.push(unit);
      unitOfPerson.set(primary.id, unit);
      unitOfPerson.set(second.id, unit);
    } else {
      paired.add(p.id);
      const unit: CoupleUnit = {
        id: `u-${p.id}`,
        primary: p,
        children: [],
        depth: p.generation ? Math.max(0, p.generation - 1) : 0,
        subtreeWidth: 0,
        anchorX: 0,
        y: 0,
      };
      units.push(unit);
      unitOfPerson.set(p.id, unit);
    }
  }

  // 2. Link each unit to its primary parent unit (avoiding cycles)
  const canReach = (start: CoupleUnit, target: CoupleUnit): boolean => {
    let cur: CoupleUnit | undefined = start;
    const seen = new Set<string>();
    while (cur && !seen.has(cur.id)) {
      if (cur === target) return true;
      seen.add(cur.id);
      cur = cur.parentUnit;
    }
    return false;
  };

  for (const u of units) {
    const parentPersonId =
      (u.primary.fatherId && byId.has(u.primary.fatherId) ? u.primary.fatherId : undefined) ??
      (u.primary.motherId && byId.has(u.primary.motherId) ? u.primary.motherId : undefined) ??
      (u.partner?.fatherId && byId.has(u.partner.fatherId) ? u.partner.fatherId : undefined) ??
      (u.partner?.motherId && byId.has(u.partner.motherId) ? u.partner.motherId : undefined);

    if (parentPersonId) {
      const candidateParent = unitOfPerson.get(parentPersonId);
      if (candidateParent && candidateParent !== u && !canReach(candidateParent, u)) {
        u.parentUnit = candidateParent;
        candidateParent.children.push(u);
      }
    }
  }

  for (const u of units) {
    u.children.sort((a, b) => compareSiblingOrder(a.primary, b.primary));
  }

  // 3. Relax generation depths top-down
  for (let pass = 0; pass <= units.length; pass++) {
    let changed = false;
    for (const u of units) {
      if (u.parentUnit && u.depth < u.parentUnit.depth + 1) {
        u.depth = u.parentUnit.depth + 1;
        changed = true;
      }
    }
    if (!changed) break;
  }

  const minDepth = Math.min(...units.map(u => u.depth));
  if (minDepth > 0) {
    for (const u of units) {
      u.depth -= minDepth;
    }
  }

  // 4. Measure subtree widths bottom-up
  const ownWidth = (u: CoupleUnit) => (u.partner ? nodeWidth * 2 + coupleGap : nodeWidth);

  const measure = (u: CoupleUnit, visited: Set<string>): number => {
    if (visited.has(u.id)) return ownWidth(u);
    visited.add(u.id);
    if (u.children.length === 0) {
      u.subtreeWidth = ownWidth(u);
      return u.subtreeWidth;
    }
    const childWidths = u.children.map(c => measure(c, visited));
    const childrenSpan =
      childWidths.reduce((sum, w) => sum + w, 0) + siblingGap * (u.children.length - 1);
    u.subtreeWidth = Math.max(ownWidth(u), childrenSpan);
    return u.subtreeWidth;
  };

  const roots = units
    .filter(u => !u.parentUnit)
    .sort((a, b) => a.depth - b.depth || compareSiblingOrder(a.primary, b.primary));

  const visitedMeasure = new Set<string>();
  for (const r of roots) {
    measure(r, visitedMeasure);
  }

  // 5. Place coordinates top-down
  const nodeMap = new Map<string, PositionedPerson>();
  const spouseEdges: SpouseEdge[] = [];

  const place = (u: CoupleUnit, leftX: number, visited: Set<string>) => {
    if (visited.has(u.id)) return;
    visited.add(u.id);
    const centerX = leftX + u.subtreeWidth / 2;
    const y = padTop + u.depth * rowGap;
    u.y = y;
    const generation = u.depth + 1;

    if (u.partner) {
      const pX = centerX - coupleGap / 2 - nodeWidth;
      const sX = centerX + coupleGap / 2;
      u.anchorX = centerX;
      nodeMap.set(u.primary.id, {
        person: u.primary,
        x: pX,
        y,
        width: nodeWidth,
        height: nodeHeight,
        generation,
      });
      nodeMap.set(u.partner.id, {
        person: u.partner,
        x: sX,
        y,
        width: nodeWidth,
        height: nodeHeight,
        generation,
      });
      const midY = y + nodeHeight / 2;
      spouseEdges.push({
        id: `sp-${u.primary.id}-${u.partner.id}`,
        x1: pX + nodeWidth,
        y1: midY,
        x2: sX,
        y2: midY,
        midX: centerX,
        midY,
      });
    } else {
      const pX = centerX - nodeWidth / 2;
      u.anchorX = centerX;
      nodeMap.set(u.primary.id, {
        person: u.primary,
        x: pX,
        y,
        width: nodeWidth,
        height: nodeHeight,
        generation,
      });
    }

    if (u.children.length > 0) {
      const childrenSpan =
        u.children.reduce((sum, c) => sum + c.subtreeWidth, 0) +
        siblingGap * (u.children.length - 1);
      let cursor = centerX - childrenSpan / 2;
      for (const child of u.children) {
        place(child, cursor, visited);
        cursor += child.subtreeWidth + siblingGap;
      }
    }
  };

  const visitedPlace = new Set<string>();
  let rootCursor = padLeft;
  for (const r of roots) {
    place(r, rootCursor, visitedPlace);
    rootCursor += r.subtreeWidth + branchGap;
  }

  const nodes = Array.from(nodeMap.values());
  const minX = Math.min(...nodes.map(n => n.x));
  if (minX < padLeft) {
    const shift = padLeft - minX;
    for (const n of nodes) {
      n.x += shift;
    }
    for (const se of spouseEdges) {
      se.x1 += shift;
      se.x2 += shift;
      se.midX += shift;
    }
    for (const u of units) {
      u.anchorX += shift;
    }
  }

  // 6. Build parent -> child lineage edges
  const lineageEdges: LineageEdge[] = [];
  for (const n of nodes) {
    const p = n.person;
    const father = p.fatherId ? nodeMap.get(p.fatherId) : undefined;
    const mother = p.motherId ? nodeMap.get(p.motherId) : undefined;
    if (!father && !mother) continue;

    const toX = n.x + n.width / 2;
    const toY = n.y;

    const fUnit = father ? unitOfPerson.get(father.person.id) : undefined;
    const mUnit = mother ? unitOfPerson.get(mother.person.id) : undefined;

    if (father && mother && fUnit && fUnit === mUnit) {
      lineageEdges.push({
        id: `ln-${fUnit.id}-${p.id}`,
        fromX: fUnit.anchorX,
        fromY: father.y + father.height / 2,
        toX,
        toY,
      });
    } else {
      if (father) {
        lineageEdges.push({
          id: `ln-${father.person.id}-${p.id}`,
          fromX: father.x + father.width / 2,
          fromY: father.y + father.height,
          toX,
          toY,
        });
      }
      if (mother) {
        lineageEdges.push({
          id: `ln-${mother.person.id}-${p.id}`,
          fromX: mother.x + mother.width / 2,
          fromY: mother.y + mother.height,
          toX,
          toY,
        });
      }
    }
  }

  // 7. Generation summary bands
  const genCounts = new Map<number, { y: number; count: number }>();
  for (const n of nodes) {
    const cur = genCounts.get(n.generation);
    if (cur) {
      cur.count += 1;
    } else {
      genCounts.set(n.generation, { y: n.y, count: 1 });
    }
  }
  const generations: GenerationBand[] = Array.from(genCounts.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([generation, info]) => ({ generation, y: info.y, count: info.count }));

  const maxRight = Math.max(...nodes.map(n => n.x + n.width)) + padRight;
  const maxBottom = Math.max(...nodes.map(n => n.y + n.height)) + padBottom;

  return {
    nodes,
    spouseEdges,
    lineageEdges,
    generations,
    width: Math.max(360, maxRight),
    height: Math.max(320, maxBottom),
  };
}

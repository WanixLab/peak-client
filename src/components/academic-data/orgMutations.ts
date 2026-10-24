import type { OrgUnit } from '@/data/academicData';
import type { DepartmentDto, FacultyDto } from '@/models';

/** แปลงรายการคณะ/ภาควิชาจาก API เป็นต้นไม้ (คณะ → ภาควิชา) ให้ OrgTree แสดงผล */
export function buildOrgTree(faculties: FacultyDto[], departments: DepartmentDto[]): OrgUnit[] {
  return faculties.map((faculty) => ({
    id: faculty.id,
    name: `${faculty.code} · ${faculty.name}`,
    kind: 'faculty',
    children: departments
      .filter((department) => department.faculty.id === faculty.id)
      .map((department) => ({ id: department.id, name: `${department.code} · ${department.name}`, kind: 'department' })),
  }));
}

/** Move an existing department without changing its ID or related data. */
export function moveDepartment(tree: OrgUnit[], id: string, parentId: string, name: string): OrgUnit[] {
  const destination = tree.find((unit) => unit.id === parentId && unit.kind === 'faculty');
  const source = tree.find((unit) => unit.children?.some((child) => child.id === id && child.kind === 'department'));
  const department = source?.children?.find((child) => child.id === id);
  if (!destination || !source || !department) return tree;
  if (source.id === destination.id) return updateNode(tree, id, { name });
  return tree.map((unit) => {
    if (unit.id === source.id) return { ...unit, children: unit.children?.filter((child) => child.id !== id) };
    if (unit.id === destination.id) return { ...unit, children: [...(unit.children ?? []), { ...department, name }] };
    return unit;
  });
}

/** ใส่ node ใหม่ — ถ้ามี parentId จะเพิ่มเป็นลูกของ parent นั้น ไม่งั้นเพิ่มเป็นคณะระดับบน */
export const insertNode = (
  tree: OrgUnit[],
  node: OrgUnit,
  parentId?: string,
): OrgUnit[] => {
  if (!parentId) return [...tree, node];
  return tree.map((u) =>
    u.id === parentId
      ? { ...u, children: [...(u.children ?? []), node] }
      : u.children
        ? { ...u, children: insertNode(u.children, node, parentId) }
        : u,
  );
};

/** อัปเดตฟิลด์ของ node ตาม id */
export const updateNode = (
  tree: OrgUnit[],
  id: string,
  patch: Partial<OrgUnit>,
): OrgUnit[] =>
  tree.map((u) =>
    u.id === id
      ? { ...u, ...patch }
      : u.children
        ? { ...u, children: updateNode(u.children, id, patch) }
        : u,
  );


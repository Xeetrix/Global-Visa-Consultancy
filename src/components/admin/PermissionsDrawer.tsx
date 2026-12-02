'use client';

import { useMemo, useState } from 'react';
import { CheckSquare, RotateCcw, Shield, Square, X } from 'lucide-react';
import {
  PERMISSION_CATALOG,
  ROLE_PRESET_PERMISSIONS,
  normalizeRole,
  resolvePermissionsForEmployee,
} from '@/lib/permissions';
import type { Employee, PermissionKey } from '@/lib/types';

interface PermissionsDrawerProps {
  employee: Employee;
  onClose: () => void;
  onSave: (employeeId: string, permissions: PermissionKey[]) => Promise<boolean>;
}

export function PermissionsDrawer({ employee, onClose, onSave }: PermissionsDrawerProps) {
  const initialPerms = useMemo(() => resolvePermissionsForEmployee(employee), [employee]);
  const [selected, setSelected] = useState<Set<PermissionKey>>(new Set(initialPerms));
  const [saving, setSaving] = useState(false);

  const visibleCatalog = useMemo(
    () => PERMISSION_CATALOG.filter((def) => def.key !== 'settings.clear_demo'),
    []
  );

  const grouped = useMemo(() => {
    const map = new Map<string, typeof visibleCatalog>();
    for (const def of visibleCatalog) {
      const list = map.get(def.group) || [];
      list.push(def);
      map.set(def.group, list);
    }
    return Array.from(map.entries());
  }, [visibleCatalog]);

  const activeVisibleCount = useMemo(
    () => visibleCatalog.filter((d) => selected.has(d.key)).length,
    [visibleCatalog, selected]
  );

  const isSuperAdmin = normalizeRole(employee.role) === 'Super Admin';

  const togglePerm = (key: PermissionKey) => {
    if (isSuperAdmin) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleGroup = (keys: PermissionKey[], enable: boolean) => {
    if (isSuperAdmin) return;
    setSelected((prev) => {
      const next = new Set(prev);
      for (const k of keys) {
        if (enable) next.add(k);
        else next.delete(k);
      }
      return next;
    });
  };

  const applyRolePreset = () => {
    const role = normalizeRole(employee.role);
    setSelected(new Set(ROLE_PRESET_PERMISSIONS[role]));
  };

  const handleSave = async () => {
    setSaving(true);
    const ok = await onSave(employee.employee_id, Array.from(selected));
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Granular Permissions Matrix for ${employee.full_name}`}
      className="fixed inset-0 z-50 bg-[#091324]/55 flex justify-end"
    >
      <div className="bg-white w-full max-w-2xl h-full flex flex-col border-l border-slate-200 shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-[#F8FAFC]">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#D49B2A] shrink-0" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#0F1E36] truncate">
                Granular Access Matrix — {employee.full_name}
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {employee.role} · {employee.email} ·{' '}
              <span className="font-mono font-medium text-[#0F1E36]">
                {activeVisibleCount}/{visibleCatalog.length} active
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close permissions matrix"
            className="p-1.5 text-slate-500 hover:text-[#0F1E36] rounded-md cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-white text-xs">
          {isSuperAdmin ? (
            <p className="text-[#9A6D14] font-semibold">
              Super Admin automatically holds all {visibleCatalog.length} permissions.
            </p>
          ) : (
            <>
              <p className="text-slate-600">
                Toggle exact action-level access for this staff member.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={applyRolePreset}
                  className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-300 rounded text-slate-700 hover:border-[#D49B2A] hover:text-[#0F1E36] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Reset to {employee.role} Preset
                </button>
              </div>
            </>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {grouped.map(([groupName, defs]) => {
            const groupKeys = defs.map((d) => d.key);
            const activeInGroup = groupKeys.filter((k) => selected.has(k)).length;
            return (
              <section key={groupName} className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-semibold text-[#0F1E36]">{groupName}</h3>
                    <span className="font-mono text-[11px] text-slate-500">
                      ({activeInGroup}/{defs.length})
                    </span>
                  </div>
                  {!isSuperAdmin && (
                    <div className="flex items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => toggleGroup(groupKeys, true)}
                        className="inline-flex items-center gap-1 text-[#9A6D14] font-medium hover:underline cursor-pointer"
                      >
                        <CheckSquare className="w-3 h-3" aria-hidden="true" />
                        Select All
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() => toggleGroup(groupKeys, false)}
                        className="inline-flex items-center gap-1 text-slate-500 hover:text-[#0F1E36] cursor-pointer"
                      >
                        <Square className="w-3 h-3" aria-hidden="true" />
                        Clear
                      </button>
                    </div>
                  )}
                </div>

                <div className="divide-y divide-slate-100">
                  {defs.map((def) => {
                    const checked = selected.has(def.key);
                    return (
                      <label
                        key={def.key}
                        className={`flex items-start gap-3 px-4 py-2.5 text-xs ${
                          isSuperAdmin ? 'opacity-75' : 'hover:bg-[#F8FAFC] cursor-pointer'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={isSuperAdmin}
                          onChange={() => togglePerm(def.key)}
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#0F1E36] focus:ring-[#D49B2A]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="font-medium text-[#0F1E36]">{def.label_en}</span>
                            <span className="font-mono text-[10px] text-slate-400">{def.key}</span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">{def.label_bn}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        <div className="px-6 py-4 border-t border-slate-200 bg-[#F8FAFC] flex items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Changes apply immediately on the staff member&apos;s next request.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:border-[#0F1E36] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving || isSuperAdmin}
              onClick={handleSave}
              className="px-4 py-2 text-xs font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Permissions'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

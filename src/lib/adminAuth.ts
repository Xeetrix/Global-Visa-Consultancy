import { NextResponse } from 'next/server';
import { extractBearerSession, type SessionPayload } from './auth';
import { getAllEmployeesForAuth } from './dataStore';
import { hasPermission, resolvePermissionsForEmployee } from './permissions';
import type { PermissionKey } from './types';

export interface AuthenticatedAdminContext {
  ok: true;
  session: SessionPayload;
  email: string;
  fullName: string;
  role: string;
  permissions: PermissionKey[];
}

export interface UnauthenticatedAdminResult {
  ok: false;
  response: NextResponse;
}

export type AdminAuthResult = AuthenticatedAdminContext | UnauthenticatedAdminResult;

/**
 * Unified server-side Bearer session + live employee status + granular RBAC guard
 * shared across /api/admin/* route handlers.
 */
export async function authenticateAdminRequest(
  request: Request,
  options?: {
    requiredAnyPermission?: PermissionKey | PermissionKey[];
    forbiddenMessage?: string;
  }
): Promise<AdminAuthResult> {
  const session = extractBearerSession(request);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 }),
    };
  }

  let permissions: PermissionKey[];

  if (session.role === 'Super Admin') {
    permissions = resolvePermissionsForEmployee({ role: 'Super Admin' });
  } else {
    const employees = await getAllEmployeesForAuth();
    const matched = employees.find(
      (e) => e.email.toLowerCase() === session.email.toLowerCase()
    );

    if (matched && matched.status === 'Inactive') {
      return {
        ok: false,
        response: NextResponse.json(
          { ok: false, error: 'Your staff account is inactive.' },
          { status: 403 }
        ),
      };
    }

    permissions = matched ? resolvePermissionsForEmployee(matched) : session.permissions;
  }

  if (options?.requiredAnyPermission) {
    const allowed = hasPermission(permissions, options.requiredAnyPermission);
    if (!allowed) {
      return {
        ok: false,
        response: NextResponse.json(
          {
            ok: false,
            error: options.forbiddenMessage || 'Permission denied for this operation.',
          },
          { status: 403 }
        ),
      };
    }
  }

  return {
    ok: true,
    session,
    email: session.email,
    fullName: session.fullName || session.email,
    role: session.role,
    permissions,
  };
}

import { TUserRole, TUserStatus } from './user.types';

const userRoles: Record<TUserRole, TUserRole> = {
  admin: 'admin',
  subscriber: 'subscriber',
} as const;

const userStatus: Record<TUserStatus, TUserStatus> = {
  active: 'active',
  inactive: 'inactive',
  blocked: 'blocked',
} as const;

export { userRoles, userStatus };

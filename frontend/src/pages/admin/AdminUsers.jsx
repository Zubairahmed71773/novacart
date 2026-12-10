import { useState } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { FiCheckCircle, FiSearch, FiTrash2 } from 'react-icons/fi';

import { ErrorBox, Pagination, Spinner } from '../../components/common';
import { adminApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import useDebounce from '../../hooks/useDebounce';
import useFetch from '../../hooks/useFetch';
import { formatDate, formatPrice } from '../../utils/format';
import { AdminHeader } from './AdminLayout';

/** User & customer management. */
export default function AdminUsers() {
  const me = useSelector((s) => s.auth.user);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const debounced = useDebounce(search, 300);
  const { data, loading, error, reload } = useFetch(
    () => adminApi.users({ search: debounced || undefined, is_staff: role || undefined, page, ordering: '-total_spent' }),
    [debounced, role, page],
  );

  const update = async (user, changes, message) => {
    try {
      await adminApi.updateUser(user.id, changes);
      toast.success(message);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async (user) => {
    if (!window.confirm(`Permanently delete ${user.email}?`)) return;
    try {
      await adminApi.deleteUser(user.id);
      toast.success('User deleted');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <>
      <AdminHeader title="Customers" subtitle={`${data?.count ?? '…'} accounts`} />
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative w-full max-w-xs">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
          <input aria-label="Search users" className="input pl-10" placeholder="Search by name or email" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <select aria-label="Role" className="input !w-auto" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}>
          <option value="">All users</option>
          <option value="false">Customers</option>
          <option value="true">Staff</option>
        </select>
      </div>
      {error && <ErrorBox message={error} onRetry={reload} />}
      <div className="card overflow-x-auto">
        <table className="table-base">
          <thead><tr><th>User</th><th>Joined</th><th className="text-right">Orders</th><th className="text-right">Spent</th><th>Role</th><th>Active</th><th /></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="py-10 text-center"><Spinner /></td></tr>}
            {!loading && data?.results.map((u) => (
              <tr key={u.id}>
                <td>
                  <span className="flex items-center gap-3">
                    <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-brand-100 font-bold uppercase text-brand-800">{(u.full_name || u.email).charAt(0)}</span>
                    <span>
                      <span className="block font-medium">{u.full_name || '-'}</span>
                      <span className="flex items-center gap-1 text-xs text-stone-500">{u.email} {u.is_email_verified && <FiCheckCircle className="text-emerald-500" aria-label="Verified" />}</span>
                    </span>
                  </span>
                </td>
                <td className="whitespace-nowrap text-stone-500">{formatDate(u.date_joined)}</td>
                <td className="text-right">{u.order_count}</td>
                <td className="text-right font-medium">{formatPrice(u.total_spent)}</td>
                <td>
                  <select aria-label="Role" className="rounded-lg border border-stone-200 bg-transparent px-2 py-1 text-xs dark:border-stone-700" value={u.is_staff ? 'staff' : 'customer'} disabled={u.id === me.id}
                    onChange={(e) => update(u, { is_staff: e.target.value === 'staff' }, 'Role updated')}>
                    <option value="customer">Customer</option>
                    <option value="staff">Admin</option>
                  </select>
                </td>
                <td>
                  <button type="button" role="switch" aria-checked={u.is_active} disabled={u.id === me.id} aria-label={`${u.is_active ? 'Deactivate' : 'Activate'} ${u.email}`}
                    onClick={() => update(u, { is_active: !u.is_active }, u.is_active ? 'Account deactivated' : 'Account activated')}
                    className={`relative h-6 w-11 rounded-full transition disabled:opacity-40 ${u.is_active ? 'bg-emerald-500' : 'bg-stone-300 dark:bg-stone-700'}`}>
                    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${u.is_active ? 'left-[1.375rem]' : 'left-0.5'}`} />
                  </button>
                </td>
                <td className="text-right">
                  {u.id !== me.id && <button type="button" className="icon-btn text-red-600" onClick={() => remove(u)} aria-label={`Delete ${u.email}`}><FiTrash2 /></button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} totalPages={data?.total_pages} onChange={setPage} />
    </>
  );
}

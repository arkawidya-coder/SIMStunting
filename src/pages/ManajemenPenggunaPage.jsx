import { Edit2, Plus, Power, Search, ShieldCheck, Users, X } from 'lucide-react';
import { useState } from 'react';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  UnauthorizedState,
} from '../components/StateFeedback';
import { StatusBadge, UserStatusBadge } from '../components/StatusBadge';
import { ALL_ROLE_LIST, ROLES } from '../constants/roles';
import { useAsyncData } from '../hooks/useAsyncData';
import { useAuth } from '../hooks/useAuth';
import { userService } from '../services/userService';
import { formatInt } from '../utils/formatters';
import { validateEmail, validateRequiredText } from '../utils/validators';

export function ManajemenPenggunaPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('semua');
  const [statusFilter, setStatusFilter] = useState('semua');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formState, setFormState] = useState({
    nama: '',
    email: '',
    role: ROLES.BIDAN_KOORDINATOR,
    wilayah: '',
  });
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  const [confirmToggleUser, setConfirmToggleUser] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const { data, setData, loading, error, isForbidden, reload } = useAsyncData(
    () => userService.getUsers(),
    [user?.role]
  );

  if (loading) return <LoadingState message="Memuat daftar pengguna dan penugasan peran..." />;
  if (isForbidden) {
    return (
      <UnauthorizedState
        roleName={user?.role}
        title="Akses Manajemen Pengguna Ditolak (HTTP 403)"
        description={
          error ||
          'Halaman Manajemen Pengguna hanya dapat diakses oleh peran Administrator Sistem.'
        }
      />
    );
  }
  if (error || !data) return <ErrorState message={error} onRetry={reload} />;

  const users = data.items || [];
  const filteredUsers = users.filter((u) => {
    if (roleFilter !== 'semua' && u.role !== roleFilter) return false;
    if (statusFilter !== 'semua' && u.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        u.nama.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.wilayah.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const openCreateModal = () => {
    setEditingUser(null);
    setFormState({
      nama: '',
      email: '',
      role: ROLES.BIDAN_KOORDINATOR,
      wilayah: 'Puskesmas Bojongsoang',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (target) => {
    setEditingUser(target);
    setFormState({
      nama: target.nama,
      email: target.email,
      role: target.role,
      wilayah: target.wilayah,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    setFormError(null);

    const namaErr = validateRequiredText(formState.nama, 'Nama lengkap', 3);
    const emailErr = validateEmail(formState.email);
    const wilErr = validateRequiredText(formState.wilayah, 'Cakupan wilayah kerja', 3);
    if (namaErr || emailErr || wilErr) {
      setFormError(namaErr || emailErr || wilErr);
      return;
    }

    setSaving(true);
    try {
      if (editingUser) {
        const res = await userService.updateUser(editingUser.id, formState);
        setData((prev) => ({
          ...prev,
          items: prev.items.map((u) => (u.id === editingUser.id ? res.item : u)),
        }));
        setFeedback(`Data pengguna "${res.item.nama}" berhasil diperbarui dan dicatat pada audit_logs.`);
      } else {
        const res = await userService.createUser(formState);
        setData((prev) => ({ ...prev, items: [res.item, ...prev.items] }));
        setFeedback(`Akun "${res.item.nama}" (${res.item.role}) berhasil ditambahkan.`);
      }
      setModalOpen(false);
    } catch (apiErr) {
      setFormError(apiErr?.message || 'Gagal menyimpan data pengguna.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmToggle = async () => {
    if (!confirmToggleUser) return;
    setSaving(true);
    try {
      const res = await userService.toggleUserStatus(confirmToggleUser.id);
      setData((prev) => ({
        ...prev,
        items: prev.items.map((u) => (u.id === confirmToggleUser.id ? res.item : u)),
      }));
      setFeedback(
        res.item.status === 'Nonaktif'
          ? `Akun "${res.item.nama}" dinonaktifkan dan seluruh token Laravel Sanctum telah dicabut.`
          : `Akun "${res.item.nama}" diaktifkan kembali.`
      );
      setConfirmToggleUser(null);
    } catch (apiErr) {
      setFeedback(apiErr?.message || 'Gagal mengubah status akun.');
    } finally {
      setSaving(false);
    }
  };

  const activeCount = users.filter((u) => u.status === 'Aktif').length;
  const kaderCount = users.filter((u) => u.role === ROLES.KADER_POSYANDU).length;

  return (
    <div className="space-y-5">
      {/* KPI Ringkasan */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface border border-border rounded-lg p-4 card-elevation">
          <p className="text-xs font-semibold text-text-secondary">Total Akun Pengguna</p>
          <p className="text-2xl font-bold text-text-primary mt-1 tabular-nums">
            {formatInt(users.length)}
          </p>
          <p className="text-xs text-text-muted mt-0.5">Menggunakan 5 peran baku PRD/SRS</p>
        </div>
        <div className="bg-surface border border-border rounded-lg p-4 card-elevation">
          <p className="text-xs font-semibold text-text-secondary">Akun Berstatus Aktif</p>
          <p className="text-2xl font-bold text-success mt-1 tabular-nums">
            {formatInt(activeCount)}
          </p>
          <p className="text-xs text-text-muted mt-0.5">
            {formatInt(users.length - activeCount)} akun dinonaktifkan (token dicabut)
          </p>
        </div>
        <div className="bg-surface border border-border rounded-lg p-4 card-elevation">
          <p className="text-xs font-semibold text-text-secondary">Akun Mobile Kader Posyandu</p>
          <p className="text-2xl font-bold text-primary mt-1 tabular-nums">
            {formatInt(kaderCount)}
          </p>
          <p className="text-xs text-text-muted mt-0.5">Tersambung ke aplikasi Flutter Offline-First</p>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-lg border border-success/30 bg-success-subtle px-4 py-2.5 text-xs font-semibold text-on-success-subtle"
        >
          {feedback}
        </div>
      )}

      {/* Filter & Aksi Tambah */}
      <div className="bg-surface border border-border rounded-lg p-4 card-elevation flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, email, atau wilayah..."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-border bg-background text-xs text-text-primary focus:outline-none focus:border-border-focus"
            />
          </div>

          <select
            aria-label="Filter Peran"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="h-9 rounded-lg border border-border bg-background px-3 text-xs text-text-primary focus:outline-none focus:border-border-focus"
          >
            <option value="semua">Semua Peran (5 Baku)</option>
            {ALL_ROLE_LIST.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-lg border border-border bg-background px-3 text-xs text-text-primary focus:outline-none focus:border-border-focus"
          >
            <option value="semua">Semua Status</option>
            <option value="Aktif">Aktif</option>
            <option value="Nonaktif">Nonaktif</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Tambah Pengguna
        </button>
      </div>

      {/* Tabel Pengguna */}
      <div className="bg-surface border border-border rounded-lg card-elevation overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" />
            Daftar Akun & Penugasan Wilayah (users, roles, user_wilayah_assignments)
          </h2>
          <span className="text-xs text-text-muted">{filteredUsers.length} pengguna</span>
        </div>

        {filteredUsers.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Pengguna Tidak Ditemukan"
              description="Ubah kata kunci pencarian atau filter peran untuk melihat akun lainnya."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-background border-b border-border text-[11px] font-bold uppercase text-text-muted">
                  <th className="py-3 px-4">Nama & Email</th>
                  <th className="py-3 px-3">Peran Baku</th>
                  <th className="py-3 px-3">Cakupan Wilayah Kerja</th>
                  <th className="py-3 px-3">Klien / Sesi</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredUsers.map((item) => (
                  <tr key={item.id} className="hover:bg-background/70">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-text-primary">{item.nama}</p>
                      <p className="text-[11px] text-text-muted">{item.email}</p>
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge
                        variant={item.role === ROLES.ADMINISTRATOR_SISTEM ? 'info' : 'primary'}
                      >
                        {item.role}
                      </StatusBadge>
                    </td>
                    <td className="py-3 px-3 text-text-secondary">{item.wilayah}</td>
                    <td className="py-3 px-3">
                      <p className="text-text-secondary">{item.perangkat}</p>
                      <p className="text-[11px] text-text-muted">Masuk: {item.loginTerakhir}</p>
                    </td>
                    <td className="py-3 px-3">
                      <UserStatusBadge status={item.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="p-1.5 rounded-md border border-border bg-surface text-text-secondary hover:text-primary hover:border-primary/40 cursor-pointer"
                          title="Ubah pengguna"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmToggleUser(item)}
                          className={`p-1.5 rounded-md border cursor-pointer ${
                            item.status === 'Aktif'
                              ? 'border-danger/30 bg-danger-subtle text-danger hover:bg-danger hover:text-on-primary'
                              : 'border-success/30 bg-success-subtle text-success hover:bg-success hover:text-on-primary'
                          }`}
                          title={item.status === 'Aktif' ? 'Nonaktifkan akun' : 'Aktifkan akun'}
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Tambah / Ubah Pengguna */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-text-primary/45 flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-lg w-full max-w-md p-5 card-elevation space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-bold text-text-primary">
                {editingUser ? 'Ubah Data & Peran Pengguna' : 'Tambah Pengguna Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-md text-text-muted hover:bg-surface-muted cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-text-primary mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  value={formState.nama}
                  onChange={(e) => setFormState((s) => ({ ...s, nama: e.target.value }))}
                  placeholder="Contoh: Bd. Siti Rahmawati"
                  className="w-full h-9 px-3 rounded-lg border border-border bg-background text-text-primary focus:outline-none focus:border-border-focus"
                />
              </div>

              <div>
                <label className="block font-semibold text-text-primary mb-1">Email Resmi</label>
                <input
                  type="email"
                  value={formState.email}
                  onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                  placeholder="nama@dinkes.bandungkab.go.id"
                  className="w-full h-9 px-3 rounded-lg border border-border bg-background text-text-primary focus:outline-none focus:border-border-focus"
                />
              </div>

              <div>
                <label className="block font-semibold text-text-primary mb-1">
                  Peran Pengguna (5 Peran Baku)
                </label>
                <select
                  value={formState.role}
                  onChange={(e) => setFormState((s) => ({ ...s, role: e.target.value }))}
                  className="w-full h-9 px-3 rounded-lg border border-border bg-background text-text-primary focus:outline-none focus:border-border-focus"
                >
                  {ALL_ROLE_LIST.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-text-primary mb-1">
                  Penugasan Wilayah Kerja (user_wilayah_assignments)
                </label>
                <input
                  type="text"
                  value={formState.wilayah}
                  onChange={(e) => setFormState((s) => ({ ...s, wilayah: e.target.value }))}
                  placeholder="Contoh: Puskesmas Bojongsoang"
                  className="w-full h-9 px-3 rounded-lg border border-border bg-background text-text-primary focus:outline-none focus:border-border-focus"
                />
              </div>

              {formError && (
                <p className="text-danger bg-danger-subtle border border-danger/25 rounded-md px-3 py-2">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-border bg-surface text-text-secondary font-semibold hover:bg-surface-muted cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-primary text-on-primary font-semibold hover:bg-primary-hover disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Pengguna'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dialog Konfirmasi Nonaktifkan/Aktifkan + Pencabutan Token Sanctum */}
      {confirmToggleUser && (
        <div className="fixed inset-0 z-50 bg-text-primary/45 flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-lg w-full max-w-md p-5 card-elevation space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-warning-subtle text-warning flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-text-primary">
                  {confirmToggleUser.status === 'Aktif'
                    ? 'Nonaktifkan Akun & Cabut Token Sesi?'
                    : 'Aktifkan Kembali Akun Pengguna?'}
                </h3>
                <p className="text-xs text-text-secondary mt-1 leading-relaxed">
                  {confirmToggleUser.status === 'Aktif'
                    ? `Menonaktifkan "${confirmToggleUser.nama}" akan segera mencabut seluruh token autentikasi Laravel Sanctum (web maupun mobile Flutter) dan mencatat perubahan ini ke tabel audit_logs.`
                    : `Akun "${confirmToggleUser.nama}" akan diaktifkan kembali sesuai peran ${confirmToggleUser.role}.`}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmToggleUser(null)}
                className="px-3.5 py-2 rounded-lg border border-border bg-surface text-xs font-semibold text-text-secondary hover:bg-surface-muted cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleConfirmToggle}
                className={`px-4 py-2 rounded-lg text-xs font-semibold text-on-primary cursor-pointer ${
                  confirmToggleUser.status === 'Aktif'
                    ? 'bg-danger hover:opacity-90'
                    : 'bg-success hover:opacity-90'
                }`}
              >
                {saving
                  ? 'Memproses...'
                  : confirmToggleUser.status === 'Aktif'
                    ? 'Ya, Nonaktifkan & Cabut Token'
                    : 'Ya, Aktifkan Akun'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

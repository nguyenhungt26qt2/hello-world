import { useEffect, useState } from 'react';
import { ArrowRight, BadgeCheck, Eye, EyeOff, KeyRound, LayoutDashboard, LockKeyhole, LogOut, Mail, ShieldCheck, Trash2, UserRound, UserPlus, Users } from 'lucide-react';

const API = import.meta.env.VITE_API_BASE || '/api';

async function api(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    credentials: 'include',
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || 'Có lỗi xảy ra, vui lòng thử lại.');
  return payload;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [csrf, setCsrf] = useState('');
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  async function refreshCsrf() {
    const result = await api('/auth/csrf');
    setCsrf(result.csrfToken);
    return result.csrfToken;
  }

  async function loadUsers() {
    setLoadingUsers(true);
    try {
      const result = await api('/admin/users');
      setUsers(result.users);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingUsers(false);
    }
  }

  useEffect(() => {
    let mounted = true;
    Promise.all([api('/auth/csrf'), api('/auth/me')])
      .then(([token, session]) => {
        if (!mounted) return;
        setCsrf(token.csrfToken);
        setUser(session.user);
      })
      .catch((err) => mounted && setError(err.message));
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') loadUsers();
  }, [user]);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const token = csrf || await refreshCsrf();
      const result = await api(`/auth/${mode === 'register' ? 'register' : 'login'}`, {
        method: 'POST',
        headers: { 'X-CSRF-Token': token },
        body: JSON.stringify(form),
      });
      setUser(result.user);
      setCsrf(result.csrfToken);
      setForm({ name: '', email: '', password: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setError('');
    try {
      await api('/auth/logout', { method: 'POST', headers: { 'X-CSRF-Token': csrf } });
      setUser(null);
      setUsers([]);
      await refreshCsrf();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteUser(id) {
    if (!window.confirm('Bạn chắc chắn muốn xóa tài khoản này?')) return;
    setError('');
    try {
      await api(`/admin/users/${id}`, { method: 'DELETE', headers: { 'X-CSRF-Token': csrf } });
      setUsers((items) => items.filter((item) => Number(item.id) !== Number(id)));
    } catch (err) {
      setError(err.message);
    }
  }

  if (user) {
    return <Dashboard user={user} users={users} loading={loadingUsers} error={error} onLogout={logout} onDelete={deleteUser} />;
  }

  return (
    <main className="auth-page">
      <section className="brand-panel">
        <div className="brand"><span className="brand-mark"><ShieldCheck size={23} /></span><span>hello<span className="brand-accent">world</span></span></div>
        <div className="brand-copy">
          <span className="eyebrow">KHÔNG GIAN CỦA BẠN</span>
          <h1>Mọi thứ bạn cần,<br />trong một nơi <span>an toàn.</span></h1>
          <p>Đăng nhập để tiếp tục. Tài khoản của bạn được bảo vệ bằng phiên đăng nhập an toàn.</p>
        </div>
        <div className="brand-foot"><LockKeyhole size={15} /> Bảo mật tài khoản của bạn là ưu tiên của chúng tôi</div>
        <div className="orb orb-one" /><div className="orb orb-two" />
      </section>
      <section className="form-panel">
        <div className="mobile-brand brand"><span className="brand-mark"><ShieldCheck size={22} /></span><span>hello<span className="brand-accent">world</span></span></div>
        <div className="auth-card">
          <div className="welcome-icon">{mode === 'login' ? <KeyRound size={23} /> : <UserPlus size={23} />}</div>
          <span className="eyebrow">{mode === 'login' ? 'CHÀO MỪNG TRỞ LẠI' : 'BẮT ĐẦU MIỄN PHÍ'}</span>
          <h2>{mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}</h2>
          <p className="subheading">{mode === 'login' ? 'Nhập thông tin để truy cập tài khoản của bạn.' : 'Điền thông tin bên dưới để tạo tài khoản mới.'}</p>
          {error && <div className="alert" role="alert">{error}</div>}
          <form onSubmit={submit}>
            {mode === 'register' && <label>Họ và tên<div className="input-wrap"><UserRound size={17} /><input autoComplete="name" required minLength="2" maxLength="100" placeholder="Nguyễn Văn An" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></div></label>}
            <label>Email<div className="input-wrap"><Mail size={17} /><input type="email" autoComplete="email" required maxLength="254" placeholder="ban@email.com" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></div></label>
            <label>Mật khẩu<div className="input-wrap"><LockKeyhole size={17} /><input type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength="8" maxLength="72" placeholder="Tối thiểu 8 ký tự" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /><button className="icon-button" type="button" aria-label="Hiện hoặc ẩn mật khẩu" onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
            <button className="primary-button" disabled={busy}>{busy ? 'Đang xử lý…' : mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'} <ArrowRight size={17} /></button>
          </form>
          <p className="switch-mode">{mode === 'login' ? 'Chưa có tài khoản?' : 'Đã có tài khoản?'} <button onClick={() => { setError(''); setMode(mode === 'login' ? 'register' : 'login'); }}>{mode === 'login' ? 'Đăng ký' : 'Đăng nhập'}</button></p>
        </div>
        <p className="legal">Tiếp tục đồng nghĩa bạn đồng ý với điều khoản sử dụng và chính sách bảo mật.</p>
      </section>
    </main>
  );
}

function Dashboard({ user, users, loading, error, onLogout, onDelete }) {
  const isAdmin = user.role === 'admin';
  return (
    <main className="dashboard-page">
      <header className="topbar">
        <div className="brand"><span className="brand-mark"><ShieldCheck size={22} /></span><span>hello<span className="brand-accent">world</span></span></div>
        <div className="topbar-right"><span className="avatar">{user.name.slice(0, 1).toUpperCase()}</span><div className="top-user"><strong>{user.name}</strong><small>{isAdmin ? 'Quản trị viên' : 'Thành viên'}</small></div><button className="logout-button" onClick={onLogout}><LogOut size={17} /><span>Đăng xuất</span></button></div>
      </header>
      <section className="dashboard-content">
        <div className="dashboard-heading"><div><span className="eyebrow">TỔNG QUAN TÀI KHOẢN</span><h1>Xin chào, {user.name.split(' ')[0]} <span className="wave">✦</span></h1><p>Chào mừng bạn quay lại không gian làm việc của mình.</p></div><span className={`role-pill ${isAdmin ? 'admin' : ''}`}>{isAdmin ? <ShieldCheck size={15} /> : <BadgeCheck size={15} />}{isAdmin ? 'Admin' : 'Tài khoản đã xác thực'}</span></div>
        {error && <div className="alert dashboard-alert" role="alert">{error}</div>}
        <div className="summary-grid">
          <article className="summary-card"><div className="summary-icon purple"><UserRound size={20} /></div><span>Tên tài khoản</span><strong>{user.name}</strong></article>
          <article className="summary-card"><div className="summary-icon blue"><Mail size={20} /></div><span>Địa chỉ email</span><strong>{user.email}</strong></article>
          <article className="summary-card"><div className="summary-icon green"><ShieldCheck size={20} /></div><span>Vai trò</span><strong>{isAdmin ? 'Quản trị viên' : 'Thành viên'}</strong></article>
        </div>
        {isAdmin ? (
          <section className="users-card">
            <div className="users-heading"><div className="users-title-icon"><Users size={20} /></div><div><h2>Quản lý người dùng</h2><p>Danh sách tối đa 200 tài khoản mới nhất.</p></div><span className="count-pill">{users.length} tài khoản</span></div>
            {loading ? <p className="empty-state">Đang tải danh sách…</p> : users.length === 0 ? <p className="empty-state">Chưa có người dùng nào.</p> : (
              <div className="table-wrap"><table><thead><tr><th>Người dùng</th><th>Email</th><th>Vai trò</th><th>Ngày tạo</th><th></th></tr></thead><tbody>
                {users.map((item) => <tr key={item.id}><td><span className="table-avatar">{item.name.slice(0, 1).toUpperCase()}</span><strong>{item.name}</strong></td><td>{item.email}</td><td><span className={`mini-role ${item.role}`}>{item.role === 'admin' ? 'Admin' : 'Thành viên'}</span></td><td>{new Date(item.created_at).toLocaleDateString('vi-VN')}</td><td>{item.role === 'user' && <button className="delete-button" title="Xóa người dùng" aria-label={`Xóa ${item.name}`} onClick={() => onDelete(item.id)}><Trash2 size={16} /></button>}</td></tr>)}
              </tbody></table></div>
            )}
          </section>
        ) : (
          <section className="member-note"><div className="summary-icon purple"><LayoutDashboard size={20} /></div><div><strong>Tài khoản của bạn đã sẵn sàng</strong><p>Khu vực quản trị chỉ hiển thị với tài khoản được cấp quyền admin.</p></div></section>
        )}
        <footer className="dashboard-footer">hello<span className="brand-accent">world</span> <span>·</span> Tài khoản an toàn, trải nghiệm đơn giản.</footer>
      </section>
    </main>
  );
}

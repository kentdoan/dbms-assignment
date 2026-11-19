import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError } from '../lib/api';

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      showToast('Đăng nhập thành công');
      navigate('/', { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Email hoặc mật khẩu không chính xác'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAccount = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Password123@');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-[360px] space-y-3">
        {/* Main Login Card */}
        <div className="bg-white border border-[#DBDBDB] rounded-lg px-8 pt-9 pb-7">
          <div className="text-center mb-6">
            <h1 className="font-brand text-5xl text-[#262626] tracking-wide">
              instaBK
            </h1>
            <p className="text-xs text-[#737373] mt-2">
              Mạng xã hội chia sẻ hình ảnh &amp; đồ thị bạn bè HCMUT
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email (ví dụ: vietduc@instabk.vn)"
                className="w-full px-3 py-2.5 text-xs bg-[#FAFAFA] border border-[#DBDBDB] rounded-[4px] focus:outline-none focus:border-[#A8A8A8]"
              />
            </div>

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mật khẩu"
                className="w-full pl-3 pr-10 py-2.5 text-xs bg-[#FAFAFA] border border-[#DBDBDB] rounded-[4px] focus:outline-none focus:border-[#A8A8A8]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#737373] hover:text-[#262626] cursor-pointer"
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {error && (
              <p className="text-xs text-[#ED4956] text-center bg-[#FEF2F2] border border-[#FECACA] rounded px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2 mt-1 text-sm font-semibold text-white bg-[#0095F6] hover:bg-[#1877F2] disabled:opacity-60 rounded-lg flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Đăng nhập
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 my-5">
            <div className="h-px bg-[#DBDBDB] flex-1" />
            <span className="text-[11px] font-semibold text-[#8E8E8E] uppercase">
              Tài khoản mẫu
            </span>
            <div className="h-px bg-[#DBDBDB] flex-1" />
          </div>

          {/* Demo account quick-fill */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemoAccount('vietduc@instabk.vn')}
              className="px-2.5 py-1.5 text-xs font-medium bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#262626] rounded-md border border-[#E5E7EB] transition cursor-pointer"
            >
              User (vietduc)
            </button>
            <button
              type="button"
              onClick={() => fillDemoAccount('admin@instabk.vn')}
              className="px-2.5 py-1.5 text-xs font-medium bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#0369A1] rounded-md border border-[#BFDBFE] transition cursor-pointer"
            >
              Admin (admin)
            </button>
          </div>
          <p className="text-[11px] text-[#8E8E8E] text-center mt-2">
            Mật khẩu mặc định seed data: <code className="font-mono">Password123@</code>
          </p>
        </div>

        {/* Register Redirect Card */}
        <div className="bg-white border border-[#DBDBDB] rounded-lg py-4 px-6 text-center text-sm text-[#262626]">
          Bạn chưa có tài khoản?{' '}
          <Link to="/register" className="font-semibold text-[#0095F6] hover:underline">
            Đăng ký
          </Link>
        </div>

        <p className="text-center text-[11px] text-[#8E8E8E] pt-2">
          PostgreSQL 18 + Neo4j 5.26 LTS • BTL DBMS HK261
        </p>
      </div>
    </div>
  );
}

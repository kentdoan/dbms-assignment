import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError } from '../lib/api';

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await register({
        email: email.trim(),
        username: username.trim(),
        password,
        full_name: fullName.trim() || undefined,
      });
      showToast('Đăng ký tài khoản thành công');
      navigate('/', { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Không thể đăng ký tài khoản'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-[360px] space-y-3">
        <div className="bg-white border border-[#DBDBDB] rounded-lg px-8 pt-9 pb-7">
          <div className="text-center mb-5">
            <h1 className="font-brand text-5xl text-[#262626] tracking-wide">
              instaBK
            </h1>
            <p className="text-sm font-semibold text-[#737373] mt-2 leading-snug">
              Đăng ký để xem ảnh và kết nối cùng bạn bè Bách Khoa.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-2.5">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Địa chỉ email"
              className="w-full px-3 py-2.5 text-xs bg-[#FAFAFA] border border-[#DBDBDB] rounded-[4px] focus:outline-none focus:border-[#A8A8A8]"
            />
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Họ và tên đầy đủ"
              className="w-full px-3 py-2.5 text-xs bg-[#FAFAFA] border border-[#DBDBDB] rounded-[4px] focus:outline-none focus:border-[#A8A8A8]"
            />
            <input
              type="text"
              required
              minLength={3}
              maxLength={50}
              pattern="^[a-zA-Z0-9._]+$"
              title="Username chỉ được chứa chữ cái, chữ số, dấu chấm và dấu gạch dưới (tối thiểu 3 ký tự)"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Tên người dùng (username)"
              className="w-full px-3 py-2.5 text-xs bg-[#FAFAFA] border border-[#DBDBDB] rounded-[4px] focus:outline-none focus:border-[#A8A8A8]"
            />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mật khẩu (tối thiểu 6 ký tự)"
              className="w-full px-3 py-2.5 text-xs bg-[#FAFAFA] border border-[#DBDBDB] rounded-[4px] focus:outline-none focus:border-[#A8A8A8]"
            />

            <p className="text-[11px] text-[#8E8E8E] text-center py-1">
              Tài khoản mới sẽ được đồng bộ đồng thời sang PostgreSQL 18 và nút User trong Neo4j 5.26 LTS.
            </p>

            {error && (
              <p className="text-xs text-[#ED4956] text-center bg-[#FEF2F2] border border-[#FECACA] rounded px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2 text-sm font-semibold text-white bg-[#0095F6] hover:bg-[#1877F2] disabled:opacity-60 rounded-lg flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Đăng ký
            </button>
          </form>
        </div>

        <div className="bg-white border border-[#DBDBDB] rounded-lg py-4 px-6 text-center text-sm text-[#262626]">
          Bạn đã có tài khoản?{' '}
          <Link to="/login" className="font-semibold text-[#0095F6] hover:underline">
            Đăng nhập
          </Link>
        </div>
      </div>
    </div>
  );
}

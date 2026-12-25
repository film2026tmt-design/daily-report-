import React, { useState, useEffect, useRef } from 'react';
import {
  Warehouse,
  Lock,
  User,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  Sun,
  Moon,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import warehouseHeroImg from './src/assets/images/warehouse_film_logistics_1798179002201.jpg';

export interface AuthSession {
  token: string;
  expiresAt: number;
  user: {
    username: string;
    role: string;
  };
}

interface LoginViewProps {
  onLoginSuccess: (session: AuthSession) => void;
  isDarkMode: boolean;
  setIsDarkMode: (dark: boolean | ((prev: boolean) => boolean)) => void;
}

type AuthStatusState = 'loading' | 'ready' | 'setup' | 'error';

export const LoginView: React.FC<LoginViewProps> = ({
  onLoginSuccess,
  isDarkMode,
  setIsDarkMode,
}) => {
  const [status, setStatus] = useState<AuthStatusState>('loading');
  const [statusError, setStatusError] = useState('');
  const [username, setUsername] = useState('WAREHOUSE');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const retryTimerRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);

  const checkBackendStatus = async (attempt = 0) => {
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    if (!isMountedRef.current) return;

    setStatus('loading');
    setStatusError('');
    setErrorMessage('');
    try {
      const res = await fetch('/api/auth/status', {
        cache: 'no-store',
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
      });
      if (!isMountedRef.current) return;

      const contentType = res.headers.get('content-type') || '';

      if (!res.ok) {
        if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt < 2) {
          retryTimerRef.current = window.setTimeout(() => {
            checkBackendStatus(attempt + 1);
          }, (attempt + 1) * 800);
          return;
        }
        if (res.status === 404) {
          setStatusError('ไม่พบบริการตรวจสอบสิทธิ์บนเซิร์ฟเวอร์ (HTTP 404) — กรุณาตรวจสอบว่าแอปที่เผยแพร่รันโหมด Backend (server.ts) อยู่');
        } else {
          setStatusError(`ไม่สามารถเชื่อมต่อระบบตรวจสอบสิทธิ์ได้ (HTTP ${res.status}) กรุณาลองใหม่อีกครั้ง`);
        }
        setStatus('error');
        return;
      }

      if (!contentType.includes('application/json')) {
        setStatusError('เซิร์ฟเวอร์ไม่ได้ส่งข้อมูลยืนยันตัวตนกลับมาเป็น JSON (อาจทำงานเป็นหน้าเว็บแบบ Static โดยไม่ได้เปิด Backend server.ts)');
        setStatus('error');
        return;
      }

      const data = (await res.json()) as { configured?: boolean; username?: string };
      if (!isMountedRef.current) return;
      if (data.username) {
        setUsername(data.username);
      }
      setStatus(data.configured ? 'ready' : 'setup');
    } catch {
      if (!isMountedRef.current) return;
      if (attempt < 2) {
        retryTimerRef.current = window.setTimeout(() => {
          checkBackendStatus(attempt + 1);
        }, (attempt + 1) * 800);
        return;
      }
      setStatusError('ไม่สามารถเชื่อมต่อระบบตรวจสอบสิทธิ์ได้ กรุณาลองใหม่อีกครั้ง');
      setStatus('error');
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    checkBackendStatus(0);
    return () => {
      isMountedRef.current = false;
      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    };
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const trimmedUser = username.trim();
    if (!trimmedUser || !password) {
      setErrorMessage('กรุณากรอกชื่อผู้ใช้และรหัสผ่านให้ครบถ้วน');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          username: trimmedUser,
          password,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? ((await res.json().catch(() => ({}))) as Partial<AuthSession> & { error?: string })
        : {};

      if (!res.ok) {
        if (res.status === 503) {
          setStatus('setup');
        }
        setErrorMessage(
          data.error ||
            (res.status === 404
              ? 'ไม่พบบริการเข้าสู่ระบบบนเซิร์ฟเวอร์ (HTTP 404)'
              : 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง')
        );
        return;
      }

      if (!contentType.includes('application/json')) {
        setErrorMessage('เซิร์ฟเวอร์ไม่ได้ตอบกลับเป็น JSON กรุณาตรวจสอบว่าแอปทำงานผ่าน Backend (server.ts)');
        return;
      }

      if (!data.token || !data.user || typeof data.expiresAt !== 'number') {
        setErrorMessage('ข้อมูลการเข้าสู่ระบบจากเซิร์ฟเวอร์ไม่สมบูรณ์');
        return;
      }

      setPassword('');
      onLoginSuccess({
        token: data.token,
        expiresAt: data.expiresAt,
        user: data.user,
      });
    } catch {
      setErrorMessage('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (password.length < 8) {
      setErrorMessage('รหัสผ่านกลางต้องมีอย่างน้อย 8 ตัวอักษร');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          password,
          confirmPassword,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? ((await res.json().catch(() => ({}))) as Partial<AuthSession> & { error?: string })
        : {};

      if (!res.ok) {
        if (res.status === 403) {
          setStatus('ready');
        }
        setErrorMessage(
          data.error ||
            (res.status === 404
              ? 'ไม่พบบริการตั้งค่ารหัสผ่านบนเซิร์ฟเวอร์ (HTTP 404)'
              : 'ไม่สามารถตั้งค่ารหัสผ่านกลางได้')
        );
        return;
      }

      if (!contentType.includes('application/json')) {
        setErrorMessage('เซิร์ฟเวอร์ไม่ได้ตอบกลับเป็น JSON กรุณาตรวจสอบว่าแอปทำงานผ่าน Backend (server.ts)');
        return;
      }

      if (!data.token || !data.user || typeof data.expiresAt !== 'number') {
        setErrorMessage('ตั้งค่ารหัสผ่านสำเร็จ กรุณาเข้าสู่ระบบ');
        setStatus('ready');
        setPassword('');
        setConfirmPassword('');
        return;
      }

      setPassword('');
      setConfirmPassword('');
      onLoginSuccess({
        token: data.token,
        expiresAt: data.expiresAt,
        user: data.user,
      });
    } catch {
      setErrorMessage('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`${isDarkMode ? 'dark' : ''} min-h-screen w-full`}>
      <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300">
        {/* Left Visual Panel */}
        <div className="relative lg:col-span-7 min-h-[260px] lg:min-h-screen bg-slate-900 overflow-hidden flex flex-col justify-between p-8 sm:p-12 lg:p-14">
          {!imgFailed ? (
            <img
              src={warehouseHeroImg}
              alt="คลังสินค้าจัดเก็บม้วนฟิล์มและคอยล์อุตสาหกรรม"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 flex items-center justify-center">
              <Warehouse size={120} className="text-slate-700/60" strokeWidth={1.25} />
            </div>
          )}

          {/* Measured contrast scrim */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-slate-950/35"
          />

          {/* Top brand line */}
          <div className="relative z-10 flex items-center gap-3 text-white">
            <div className="w-10 h-10 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
              <Warehouse size={20} strokeWidth={2.25} />
            </div>
            <span className="text-base font-bold tracking-tight whitespace-nowrap">
              ระบบสรุปงานย้ายฟิล์ม
            </span>
          </div>

          {/* Bottom editorial statement */}
          <div className="relative z-10 max-w-xl mt-12 lg:mt-0">
            <p className="text-xs font-medium text-amber-300 tracking-wide mb-3">
              แผนกคลังสินค้า · งานผลิตและจ่ายฟิล์ม
            </p>
            <h1 className="text-2xl sm:text-4xl font-bold text-white leading-tight tracking-tight [text-wrap:balance] mb-4">
              ศูนย์กลางติดตามยอดเบิก จ่าย และประสิทธิภาพประจำวัน
            </h1>
            <p className="text-sm sm:text-base text-slate-200/90 leading-relaxed max-w-lg">
              ตรวจสอบงานค้างรายเครื่องจักร จัดการกำลังพลกะเช้า กะดึก และ OT วันอาทิตย์ได้ในที่เดียว
            </p>

            <div className="mt-8 pt-6 border-t border-white/15 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-300">
              <span>วันทำงานปกติ (จ.-ส.)</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span>OT วันอาทิตย์</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span>กำลังพลและ Man-Hours</span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="relative lg:col-span-5 flex flex-col justify-between bg-white dark:bg-slate-950 p-6 sm:p-10 lg:p-14">
          {/* Quiet theme toggle */}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setIsDarkMode((prev) => !prev)}
              className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors cursor-pointer"
              aria-label={isDarkMode ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'}
              title={isDarkMode ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'}
            >
              {isDarkMode ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} />}
            </button>
          </div>

          {/* Centered Form Area */}
          <div className="w-full max-w-md mx-auto my-8 lg:my-0">
            {status === 'loading' && (
              <div className="py-12 flex flex-col items-center justify-center text-center">
                <div className="w-10 h-10 rounded-full border-2 border-slate-200 dark:border-slate-800 border-t-slate-900 dark:border-t-amber-400 animate-spin mb-4" />
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  กำลังตรวจสอบสถานะระบบ...
                </p>
              </div>
            )}

            {status === 'error' && (
              <div className="space-y-5">
                <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 flex items-start gap-3 text-rose-700 dark:text-rose-300" role="alert">
                  <AlertCircle size={20} className="shrink-0 mt-0.5" />
                  <div className="text-sm leading-relaxed">{statusError}</div>
                </div>
                <button
                  type="button"
                  onClick={() => checkBackendStatus(0)}
                  className="w-full py-3 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <RefreshCw size={16} />
                  <span>ลองเชื่อมต่อใหม่</span>
                </button>
              </div>
            )}

            {status === 'ready' && (
              <div>
                <div className="mb-8">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                    บัญชีกลางแผนกคลังสินค้า
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-2">
                    เข้าสู่ระบบ
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    กรอกชื่อผู้ใช้และรหัสผ่านกลางเพื่อเปิดหน้าแดชบอร์ด
                  </p>
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    className="mb-6 p-3.5 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 flex items-start gap-2.5 text-sm text-rose-700 dark:text-rose-300 animate-fadeIn"
                  >
                    <AlertCircle size={18} className="shrink-0 mt-0.5" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <form onSubmit={handleLoginSubmit} className="space-y-5" noValidate>
                  <div>
                    <label
                      htmlFor="login-username"
                      className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      ชื่อผู้ใช้ (Username)
                    </label>
                    <div className="relative">
                      <User
                        size={18}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                      <input
                        id="login-username"
                        name="username"
                        type="text"
                        autoComplete="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="WAREHOUSE"
                        className="w-full h-11 pl-11 pr-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm font-mono font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-amber-500 focus:border-transparent transition-colors"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      รหัสผ่าน (Password)
                    </label>
                    <div className="relative">
                      <Lock
                        size={18}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                      <input
                        id="login-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="กรอกรหัสผ่านกลาง"
                        className="w-full h-11 pl-11 pr-11 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-amber-500 focus:border-transparent transition-colors"
                        autoFocus
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                        aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                        title={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <button
                    id="login-submit-btn"
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-11 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
                        <span>กำลังตรวจสอบ...</span>
                      </>
                    ) : (
                      <>
                        <span>เข้าสู่ระบบ</span>
                        <ArrowRight size={17} />
                      </>
                    )}
                  </button>
                </form>

                <p className="mt-6 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  ตรวจสอบรหัสผ่านผ่านระบบเซิร์ฟเวอร์โดยตรง · หากลืมรหัสผ่านกรุณาติดต่อผู้ดูแลระบบแผนกคลังสินค้า
                </p>
              </div>
            )}

            {status === 'setup' && (
              <div>
                <div className="mb-8">
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-amber-700 dark:text-amber-400 mb-2">
                    <ShieldCheck size={15} />
                    <span>ตั้งค่าครั้งแรกสำหรับผู้ดูแลระบบ</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-2">
                    กำหนดรหัสผ่านกลาง
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                    ตั้งรหัสผ่านกลางสำหรับบัญชี <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">WAREHOUSE</span> เพื่อให้พนักงานทั้งแผนกใช้ร่วมกัน
                  </p>
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    className="mb-6 p-3.5 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 flex items-start gap-2.5 text-sm text-rose-700 dark:text-rose-300 animate-fadeIn"
                  >
                    <AlertCircle size={18} className="shrink-0 mt-0.5" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <form onSubmit={handleSetupSubmit} className="space-y-4" noValidate>
                  <div>
                    <label
                      htmlFor="setup-username"
                      className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      ชื่อผู้ใช้กลาง (Username)
                    </label>
                    <div className="relative">
                      <User
                        size={18}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                      <input
                        id="setup-username"
                        type="text"
                        value="WAREHOUSE"
                        readOnly
                        className="w-full h-11 pl-11 pr-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 text-sm font-mono font-semibold cursor-default"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="setup-password"
                      className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)
                    </label>
                    <div className="relative">
                      <Lock
                        size={18}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                      <input
                        id="setup-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="กำหนดรหัสผ่านกลาง"
                        className="w-full h-11 pl-11 pr-11 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-amber-500 focus:border-transparent transition-colors"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                        aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="setup-confirm-password"
                      className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      ยืนยันรหัสผ่าน
                    </label>
                    <div className="relative">
                      <Lock
                        size={18}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                      <input
                        id="setup-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="กรอกรหัสผ่านอีกครั้ง"
                        className="w-full h-11 pl-11 pr-11 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-amber-500 focus:border-transparent transition-colors"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                        aria-label={showConfirmPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                      >
                        {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <button
                    id="setup-submit-btn"
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-11 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
                        <span>กำลังบันทึก...</span>
                      </>
                    ) : (
                      <>
                        <span>บันทึกรหัสผ่านและเข้าสู่ระบบ</span>
                        <ArrowRight size={17} />
                      </>
                    )}
                  </button>
                </form>

                <p className="mt-6 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  รหัสผ่านจะถูกเข้ารหัสแบบทางเดียวบนเซิร์ฟเวอร์เท่านั้น สำหรับการใช้งานจริงผู้ดูแลระบบสามารถกำหนดค่า <span className="font-mono">WAREHOUSE_PASSWORD</span> ในการตั้งค่า Secrets ได้โดยตรง
                </p>
              </div>
            )}
          </div>

          {/* Minimal footer */}
          <div className="text-xs text-slate-400 dark:text-slate-500 flex items-center justify-between gap-2">
            <span>แผนกคลังสินค้า</span>
            <span>Warehouse Production Portal</span>
          </div>
        </div>
      </div>
    </div>
  );
};

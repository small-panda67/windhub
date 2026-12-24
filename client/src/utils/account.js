const LAST_ACCOUNT_KEY = 'windhub_last_account';

/** 记住最近一次注册/登录使用的账号，用于登录页自动填充。 */
export function rememberAccount(account, channel) {
  if (!account) return;
  try {
    localStorage.setItem(LAST_ACCOUNT_KEY, JSON.stringify({ account, channel: channel || guessChannel(account), at: Date.now() }));
  } catch { /* storage 不可用时静默 */ }
}

export function getLastAccount() {
  try {
    const raw = JSON.parse(localStorage.getItem(LAST_ACCOUNT_KEY) || 'null');
    if (raw && typeof raw.account === 'string') return raw;
  } catch { /* ignore */ }
  return null;
}

export function guessChannel(account) {
  return String(account || '').includes('@') ? 'email' : 'phone';
}

export function maskAccount(account) {
  const value = String(account || '');
  if (value.includes('@')) {
    const [name, domain] = value.split('@');
    return `${name.slice(0, 2)}***@${domain}`;
  }
  return value.length >= 7 ? `${value.slice(0, 3)}****${value.slice(-4)}` : value;
}

import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { WebAgyError } from './errors.mjs';

const MAX_CONNECT_ATTEMPTS = 5;
const quickOAuthError = () => new WebAgyError('QUICK_TUNNEL_OAUTH_REQUIRED', '快速临时隧道仅支持私有 MCP 地址。请使用固定域名，或先关闭公网 OAuth 强制要求。');

const powershell = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32/WindowsPowerShell/v1.0/powershell.exe');
function secret(mode, value) {
  return new Promise((resolve, reject) => {
    const child = spawn(powershell, ['-NoProfile', '-NonInteractive', '-File', fileURLToPath(new URL('./secret.ps1', import.meta.url)), '-Mode', mode], { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    const output = [];
    child.stdout.on('data', chunk => output.push(chunk));
    child.stderr.resume();
    child.on('error', () => reject(new WebAgyError('TOKEN_STORAGE_FAILED', '无法调用 Windows 密钥保护。')));
    child.on('close', code => code === 0 ? resolve(Buffer.concat(output).toString('utf8').trim()) : reject(new WebAgyError('TOKEN_STORAGE_FAILED', '无法读取或保存此 Windows 用户的密钥。')));
    child.stdin.end(value);
  });
}
export const protectSecret = value => secret('Protect', value);
export const unprotectSecret = value => secret('Unprotect', value);

export function validateDomain(value, provider = 'ngrok') {
  const text = String(value || '').trim().replace(/\/$/, '');
  const invalidDomain = () => provider === 'cloudflared'
    ? new WebAgyError('INVALID_CLOUDFLARE_DOMAIN', '请输入 Cloudflare 隧道对应的 HTTPS 域名，不含路径或连接密钥。')
    : new WebAgyError('INVALID_NGROK_DOMAIN', '请输入 ngrok 账户中的 HTTPS 开发域名，不含路径或连接密钥。');
  let url;
  try { url = new URL(text.includes('://') ? text : 'https://' + text); }
  catch { throw invalidDomain(); }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/' || url.port) {
    throw invalidDomain();
  }
  if (provider === 'cloudflared') {
    if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(url.hostname)) {
      throw invalidDomain();
    }
    return url.origin;
  }
  if (!/^[a-z0-9-]+\.ngrok(?:-free)?\.(?:app|dev|io)$/.test(url.hostname)) {
    throw invalidDomain();
  }
  return url.origin;
}

export function buildTrafficPolicy(config) {
  const allowedPaths = ['/mcp', `/mcp/${config.key}`, '/.well-known/google-connected-apps', '/.well-known/oauth-authorization-server', '/.well-known/oauth-protected-resource', '/oauth/token', '/privacy', '/terms', '/help', '/favicon.ico', '/app-icon-512.png', '/app-icon.svg', '/apple-touch-icon.png'];
  const blockedExpression = allowedPaths.map(value => `req.url.path != '${value}'`).join(' && ');
  return { on_http_request: [{ expressions: [blockedExpression], actions: [{ type: 'custom-response', config: { status_code: 404, body: 'Not found', headers: { 'content-type': 'text/plain' } } }] }] };
}

function findInPath(executable) {
  const pathEnv = process.env.PATH || process.env.Path || '';
  for (const dir of pathEnv.split(path.delimiter).filter(Boolean)) {
    const candidate = path.join(dir, executable);
    try { if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate; } catch {}
  }
  return '';
}

export class Tunnel {
  constructor({ base, stateRoot, port, getConfig, update, retryDelays = [1000, 2000, 4000, 8000] }) {
    Object.assign(this, { base, stateRoot, port, getConfig, update, retryDelays });
    this.tokenPath = path.join(stateRoot, 'ngrok-token.encrypted');
    this.cfTokenPath = path.join(stateRoot, 'cloudflared-token.encrypted');
    this.child = null;
    this.status = 'stopped';
    this.error = '';
    this.errorCode = '';
    this.connectedAt = null;
    this.attempt = 0;
    this.connection = null;
    this.controller = null;
    this.established = false;
    this.lastVerifiedAt = null;
    this.activePublicBase = '';
    this.events = [];
  }
  provider() {
    return this.getConfig().tunnelProvider === 'cloudflared' ? 'cloudflared' : 'ngrok';
  }
  cloudflareMode() {
    return this.getConfig().cloudflareMode === 'token' ? 'token' : 'quick';
  }
  isQuickTunnel() { return this.provider() === 'cloudflared' && this.cloudflareMode() === 'quick'; }
  currentPublicBase() {
    return this.activePublicBase || (this.isQuickTunnel() ? '' : this.getConfig().publicBase || '');
  }
  binary(provider = this.provider()) {
    if (provider === 'cloudflared') {
      if (process.env.GEMINI_CLOUDFLARED_PATH) return process.env.GEMINI_CLOUDFLARED_PATH;
      const bundled = path.join(this.base, '.local', 'bin', 'cloudflared.exe');
      if (fs.existsSync(bundled)) return bundled;
      return findInPath('cloudflared.exe') || bundled;
    }
    return process.env.GEMINI_NGROK_PATH || path.join(this.base, '.local', 'bin', 'ngrok.exe');
  }
  info() {
    const provider = this.provider();
    const cfMode = this.cloudflareMode();
    const ngrokInstalled = fs.existsSync(this.binary('ngrok'));
    const ngrokConfigured = fs.existsSync(this.tokenPath);
    const cloudflaredInstalled = fs.existsSync(this.binary('cloudflared'));
    const cloudflaredConfigured = cfMode === 'quick' ? true : fs.existsSync(this.cfTokenPath);
    return {
      status: this.status,
      error: this.error,
      errorCode: this.errorCode,
      attempt: this.attempt,
      maxAttempts: MAX_CONNECT_ATTEMPTS,
      attempting: !!this.connection,
      exhausted: this.status === 'stopped' && !this.established && this.attempt === MAX_CONNECT_ATTEMPTS,
      connectedAt: this.connectedAt,
      lastVerifiedAt: this.lastVerifiedAt,
      events: this.events,
      provider,
      cloudflareMode: cfMode,
      activePublicBase: this.activePublicBase,
      configured: provider === 'cloudflared' ? cloudflaredConfigured : ngrokConfigured,
      installed: provider === 'cloudflared' ? cloudflaredInstalled : ngrokInstalled,
      ngrokInstalled,
      ngrokConfigured,
      cloudflaredInstalled,
      cloudflaredConfigured,
      autoStart: !!this.getConfig().tunnelAutoStart
    };
  }
  confirmReachable(source = 'agent') {
    if (!this.child || this.child.exitCode !== null || this.child.killed) return;
    this.status = 'online'; this.error = ''; this.errorCode = ''; this.established = true;
    this.connectedAt ||= new Date().toISOString();
    if (source === 'public-request') this.lastVerifiedAt = new Date().toISOString();
    this.ready?.();
  }
  async configure({ provider, cloudflareMode, domain, token, autoStart }) {
    if (this.child || this.status === 'connecting') throw new WebAgyError('TUNNEL_ACTIVE', '请先断开外网连接，再修改连接设置。');
    if (autoStart !== undefined && typeof autoStart !== 'boolean') throw new Error('自动连接设置必须是布尔值。');
    const startupPreference = autoStart === undefined ? {} : { tunnelAutoStart: autoStart };
    const selectedProvider = provider === undefined ? this.provider() : (provider === 'cloudflared' ? 'cloudflared' : 'ngrok');
    if (selectedProvider === 'cloudflared') {
      const mode = cloudflareMode === 'token' ? 'token' : 'quick';
      if (mode === 'quick') {
        if (this.getConfig().oauthRequired === true) throw quickOAuthError();
        this.update({ tunnelProvider: 'cloudflared', cloudflareMode: 'quick', ...startupPreference });
        return;
      }
      const publicBase = validateDomain(domain, 'cloudflared');
      if (token) {
        const trimmed = token.trim();
        if (trimmed.length < 40 || trimmed.length > 4096 || /\s/.test(trimmed)) {
          throw new WebAgyError('INVALID_CLOUDFLARE_TOKEN', 'Cloudflare Tunnel Token 格式不正确，请复制完整的隧道令牌。');
        }
        fs.writeFileSync(this.cfTokenPath, await secret('Protect', trimmed));
      }
      this.update({ tunnelProvider: 'cloudflared', cloudflareMode: 'token', publicBase, ...startupPreference });
      return;
    }
    const publicBase = validateDomain(domain, 'ngrok');
    if (token) {
      if (!/^[A-Za-z0-9_]{20,200}$/.test(token.trim())) throw new WebAgyError('INVALID_NGROK_TOKEN', 'Authtoken 格式不正确，请复制 ngrok 的完整令牌。');
      fs.writeFileSync(this.tokenPath, await secret('Protect', token.trim()));
    }
    this.update({ tunnelProvider: 'ngrok', publicBase, ...startupPreference });
  }
  start() {
    if (this.connection) return this.connection;
    if (this.child) return Promise.resolve(this.info());
    this.controller = new AbortController();
    this.status = 'connecting'; this.error = ''; this.errorCode = ''; this.attempt = 0;
    this.connectedAt = null; this.established = false; this.activePublicBase = '';
    this.connection = this.#connect(this.controller.signal).finally(() => { this.connection = null; });
    return this.connection;
  }
  async #connect(signal) {
    try {
      const agent = this.provider() === 'cloudflared' ? await this.#prepareCloudflared() : await this.#prepareNgrok();
      for (let attempt = 1; attempt <= MAX_CONNECT_ATTEMPTS; attempt++) {
        if (signal.aborted) break;
        this.attempt = attempt;
        this.error = ''; this.errorCode = '';
        try { return await this.#watchAgent(agent, signal); }
        catch (error) {
          if (attempt === MAX_CONNECT_ATTEMPTS) throw error;
          this.error = error.message;
          this.errorCode = error instanceof WebAgyError ? error.code : '';
          this.#addEvent('connection-retry', 'warn');
          await delay(this.retryDelays[attempt - 1], undefined, { signal });
        }
      }
    } catch (error) {
      if (!signal.aborted) {
        this.status = 'stopped'; this.error = error.message; this.errorCode = error instanceof WebAgyError ? error.code : '';
        throw error;
      }
    }
    return this.info();
  }
  #addEvent(kind, level = 'info', code) {
    this.events.push({ time: new Date().toISOString(), kind, level, ...(code ? { code } : {}) });
    if (this.events.length > 12) this.events.shift();
  }
  #watchAgent(agent, signal) {
    const { binary, args, env, timeout, timedOut, failedStart, closed, consume } = agent;
    const child = spawn(binary, args, { windowsHide: true, env, stdio: ['ignore', 'pipe', 'pipe'] });
    this.child = child;
    return new Promise((resolve, reject) => {
      let online = false, failure;
      const terminate = () => child.kill();
      const timer = setTimeout(() => {
        failure = new WebAgyError(this.errorCode || 'TUNNEL_TIMEOUT', this.error || timedOut);
        terminate();
      }, timeout);
      this.ready = () => {
        if (online || failure || signal.aborted) return;
        online = true;
        clearTimeout(timer);
        resolve(this.info());
      };
      for (const stream of [child.stdout, child.stderr]) {
        let pending = '';
        stream.setEncoding('utf8').on('data', chunk => {
          if (signal.aborted || failure) return;
          const lines = (pending + chunk).split(/\r?\n/);
          pending = lines.pop();
          for (const line of lines) consume(line);
        });
      }
      signal.addEventListener('abort', terminate, { once: true });
      child.once('error', () => { failure ||= new WebAgyError('TUNNEL_START_FAILED', failedStart); });
      child.once('close', () => {
        clearTimeout(timer);
        signal.removeEventListener('abort', terminate);
        this.child = null; this.ready = null;
        this.connectedAt = null; this.activePublicBase = '';
        if (online || signal.aborted) this.status = 'stopped';
        if (signal.aborted) resolve(this.info());
        else if (online) {
          if (!this.error) { this.error = closed; this.errorCode = 'TUNNEL_CLOSED'; }
        } else reject(failure || new WebAgyError(this.errorCode || 'TUNNEL_CLOSED', this.error || closed));
      });
    });
  }
  async #prepareCloudflared() {
    const config = this.getConfig();
    if (this.isQuickTunnel() && config.oauthRequired === true) throw quickOAuthError();
    const binary = this.binary('cloudflared');
    if (!fs.existsSync(binary)) throw new WebAgyError('CLOUDFLARED_MISSING', '尚未安装 cloudflared 客户端，请先点击安装或运行 Install-Tunnel.ps1 -Provider cloudflared。');
    const mode = this.cloudflareMode();
    let publicBase = '';
    if (mode === 'token') {
      if (!fs.existsSync(this.cfTokenPath)) throw new WebAgyError('CLOUDFLARE_TOKEN_MISSING', '请先保存 Cloudflare Tunnel Token。');
      publicBase = validateDomain(config.publicBase, 'cloudflared');
    }
    let token = '';
    if (mode === 'token') token = await unprotectSecret(fs.readFileSync(this.cfTokenPath, 'utf8'));
    const env = { ...process.env };
    for (const key of Object.keys(env)) if (/^(?:GEMINI_WORKSPACE_|GEMINI_NGROK_|NGROK_AUTHTOKEN$|CODEX_)/i.test(key)) delete env[key];
    if (mode === 'token') env.TUNNEL_TOKEN = token;
    const args = mode === 'token'
      ? ['tunnel', '--no-autoupdate', 'run']
      : ['tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${this.port}`];
    let registered = false;
    const consume = line => {
      if (mode === 'quick') {
        const urlMatch = line.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
        if (urlMatch) {
          this.activePublicBase = urlMatch[0].toLowerCase();
          if (registered) this.confirmReachable();
          return;
        }
      }
      if (/Unregistered tunnel connection|connection.*lost|retrying connection/i.test(line)) {
        registered = false;
        this.#addEvent('session-interrupted', 'warn');
        if (this.status === 'online') { this.status = 'connecting'; this.connectedAt = null; }
        return;
      }
      if (/Registered tunnel connection/i.test(line)) {
        registered = true;
        if (mode === 'token') this.activePublicBase = publicBase;
        this.#addEvent(this.established ? 'session-established' : 'tunnel-started');
        if (mode === 'token' || this.activePublicBase) this.confirmReachable();
        return;
      }
      if (/\bERR\b|unauthorized|invalid tunnel token|failed to sufficiently|failed to connect/i.test(line)) {
        this.#addEvent('agent-error', 'error');
        if (/invalid.*token|unauthorized/i.test(line)) {
          this.error = 'Cloudflare Tunnel Token 无效或已被吊销，请重新复制保存。';
          this.errorCode = 'INVALID_CLOUDFLARE_TOKEN';
        } else if (!this.established) {
          this.error = 'Cloudflare 隧道未能建立连接，请检查网络与隧道配置。';
          this.errorCode = 'TUNNEL_CONNECTION_FAILED';
        }
      }
    };
    return { binary, args, env, consume, timeout: 30000,
      timedOut: 'Cloudflare 隧道连接超时，请检查网络或配置后重试。', failedStart: 'cloudflared 客户端无法启动。', closed: 'Cloudflare 隧道连接已结束。' };
  }
  async #prepareNgrok() {
    const config = this.getConfig();
    if (!fs.existsSync(this.binary('ngrok'))) throw new WebAgyError('NGROK_MISSING', '尚未安装 ngrok 客户端，请先运行安装依赖脚本。');
    if (!fs.existsSync(this.tokenPath)) throw new WebAgyError('NGROK_TOKEN_MISSING', '请先保存 ngrok Authtoken。');
    const publicBase = validateDomain(config.publicBase, 'ngrok');
    const token = await unprotectSecret(fs.readFileSync(this.tokenPath, 'utf8'));
    const policyPath = path.join(this.stateRoot, 'tunnel-policy.json');
    const agentPath = path.join(this.stateRoot, 'ngrok-agent.yml');
    fs.writeFileSync(policyPath, JSON.stringify(buildTrafficPolicy(config)));
    fs.writeFileSync(agentPath, 'version: 3\nagent:\n  web_addr: false\n  update_check: false\n  remote_management: false\n');
    const env = { ...process.env, NGROK_AUTHTOKEN: token };
    // Avoid ngrok's paid explicit HTTP proxy mode; OS routing may still select an egress.
    for (const key of Object.keys(env)) if (/^(?:(?:https?|all)_proxy(?:_env)?|ngrok_proxy_url)$/i.test(key)) delete env[key];
    const args = ['http', `http://127.0.0.1:${this.port}`, '--url', publicBase, '--inspect=false', '--config', agentPath,
      '--traffic-policy-file', policyPath, '--log', 'stdout', '--log-format', 'json'];
    const consume = line => {
      let event; try { event = JSON.parse(line); } catch { return; }
      if (!event || typeof event !== 'object') return;
      const code = line.match(/ERR_NGROK_\d+/)?.[0];
      const kind = event.msg === 'started tunnel' ? 'tunnel-started'
        : ['client session established', 'tunnel session started'].includes(event.msg) ? 'session-established'
        : /heartbeat|session.*(?:closed|failed|reconnect)/i.test(event.msg || '') ? 'session-interrupted'
        : ['eror', 'error', 'crit'].includes(event.lvl) ? 'agent-error' : 'agent-event';
      this.#addEvent(kind, event.lvl || 'info', code);
      if (event.msg === 'started tunnel' && event.url === publicBase) {
        this.activePublicBase = publicBase;
        this.confirmReachable();
      }
      if (kind === 'session-established' && this.established) this.confirmReachable();
      if (['eror', 'error', 'crit'].includes(event.lvl)) {
        const sessionFailure = !this.established || code || kind === 'session-interrupted' || /session/i.test(event.obj || '');
        if (!sessionFailure) return;
        const unsupportedProxy = ['ERR_NGROK_9009', 'ERR_NGROK_9010'].includes(code);
        const revocationListFailed = String(event.err || '').includes('failed to fetch CRL');
        this.errorCode = unsupportedProxy ? 'NGROK_PROXY_UNSUPPORTED' : revocationListFailed ? 'NGROK_CRL_FAILED' : 'TUNNEL_CONNECTION_FAILED';
        this.error = unsupportedProxy ? `当前 ngrok 账户不支持客户端显式代理连接（${code}）。请使用可达的系统路由或单独配置进程分流。`
          : revocationListFailed ? '当前网络无法取得 ngrok 证书撤销列表，请检查 DNS 和直连网络。'
          : 'ngrok 未能建立连接' + (code ? `（${code}）` : '') + '。请检查账户令牌、域名和网络。';
        if (this.status === 'online') { this.status = 'connecting'; this.connectedAt = null; }
      }
    };
    return { binary: this.binary('ngrok'), args, env, consume, timeout: 25000,
      timedOut: 'ngrok 连接超时，请检查网络或账户设置后重试。', failedStart: 'ngrok 客户端无法启动。', closed: 'ngrok 连接已结束。' };
  }
  async stop() {
    const child = this.child;
    const closed = child && new Promise(resolve => child.once('close', resolve));
    this.controller?.abort();
    await closed;
    await this.connection?.catch(() => {});
    this.controller = null; this.attempt = 0;
    this.status = 'stopped'; this.connectedAt = null; this.error = ''; this.errorCode = ''; this.established = false; this.activePublicBase = ''; this.ready = null;
  }
}

import dns from 'dns';

export function ensureSrvDnsSupport(connectionString: string): void {
  if (!connectionString.startsWith('mongodb+srv://')) return;
  const servers = dns.getServers();
  const onlyLoopback =
    servers.length === 0 ||
    servers.every((addr) => addr === '127.0.0.1' || addr === '::1');
  if (onlyLoopback) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }
}

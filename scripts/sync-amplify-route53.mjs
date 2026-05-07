/**
 * Writes Amplify custom-domain DNS (ACM verification + branch CNAMEs) into Route 53.
 * Fixes sites stuck on AWAITING_APP_CNAME / PENDING_VERIFICATION when records were never created.
 *
 * Requires: aws CLI, AMPLIFY_APP_ID, ROUTE53_ROOT_DOMAIN (default naab-app.com).
 */
import { spawnSync } from 'node:child_process';
import { writeFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const appId = process.env.AMPLIFY_APP_ID;
const apex = (process.env.ROUTE53_ROOT_DOMAIN || 'naab-app.com').replace(/\.$/, '');
const region = process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || 'eu-north-1';

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function aws(args) {
  const r = spawnSync('aws', [...args, '--region', region], {
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024
  });
  if (r.error) throw r.error;
  if (r.status !== 0) {
    throw new Error((r.stderr || r.stdout || 'aws failed').trim());
  }
  return r.stdout;
}

function parseDnsLine(dnsRecord, prefix, apexDomain) {
  const s = String(dnsRecord || '').trim();
  if (!s) return [];

  const parts = s.split(/\s+/);
  if (parts.length >= 3) {
    const type = parts[1].toUpperCase();
    if (type === 'CNAME' || type === 'TXT') {
      let name = parts[0].replace(/\.$/, '');
      if (!name.includes('.')) {
        name = `${name}.${apexDomain}`;
      }
      const value = parts.slice(2).join(' ').replace(/\.$/, '');
      return [{ name, type, value }];
    }
  }

  if (
    /^[a-z0-9*-][a-z0-9*.-]*\.(cloudfront\.net|amazonaws\.com)\.?$/i.test(s)
  ) {
    const host = prefix ? `${prefix}.${apexDomain}` : apexDomain;
    return [{ name: host, type: 'CNAME', value: s.replace(/\.$/, '') }];
  }

  throw new Error(`Unrecognized dnsRecord string from Amplify: ${s}`);
}

function hostedZoneId() {
  const out = aws([
    'route53',
    'list-hosted-zones-by-name',
    '--dns-name',
    `${apex}.`,
    '--max-items',
    '1',
    '--output',
    'json'
  ]);
  const z = JSON.parse(out).HostedZones?.[0];
  if (!z?.Id) {
    throw new Error(`No Route 53 hosted zone found for ${apex}.`);
  }
  return z.Id.replace(/^\/hostedzone\//, '');
}

/** @returns {Promise<Record<string, unknown>>} */
async function getAssociation() {
  const out = aws([
    'amplify',
    'get-domain-association',
    '--app-id',
    appId,
    '--domain-name',
    apex,
    '--output',
    'json'
  ]);
  return JSON.parse(out);
}

function listRecordsForExactName(zoneId, nameWithDot) {
  const out = aws([
    'route53',
    'list-resource-record-sets',
    '--hosted-zone-id',
    zoneId,
    '--output',
    'json'
  ]);
  const sets = JSON.parse(out).ResourceRecordSets || [];
  return sets.filter((s) => s.Name === nameWithDot);
}

/** @param {{ name: string, type: string, value: string }[]} records */
function upsertBatch(zoneId, records) {
  const unique = new Map();
  for (const r of records) {
    const key = `${r.type}|${r.name.toLowerCase()}`;
    unique.set(key, r);
  }
  const list = [...unique.values()];
  if (list.length === 0) {
    console.log('No DNS records to sync.');
    return;
  }

  /** Route 53 cannot hold an A alias and a CNAME on the same name — remove stale Amplify A/ALIAS. */
  const deletes = [];
  for (const r of list) {
    if (r.type !== 'CNAME') continue;
    const nameDot = r.name.endsWith('.') ? r.name : `${r.name}.`;
    for (const ex of listRecordsForExactName(zoneId, nameDot)) {
      if (ex.Type === 'A' && ex.AliasTarget) {
        deletes.push({ Action: 'DELETE', ResourceRecordSet: ex });
      }
    }
  }

  const upserts = list.map((r) => ({
    Action: 'UPSERT',
    ResourceRecordSet: {
      Name: r.name.endsWith('.') ? r.name : `${r.name}.`,
      Type: r.type,
      TTL: 300,
      ResourceRecords: [{ Value: quoteRoute53Value(r.type, r.value) }]
    }
  }));

  const Changes = [...deletes, ...upserts];

  const batch = { Comment: 'Amplify custom domain (CI)', Changes };
  const f = path.join(tmpdir(), `amplify-dns-${Date.now()}.json`);
  try {
    writeFileSync(f, JSON.stringify(batch), 'utf8');
    const out = aws([
      'route53',
      'change-resource-record-sets',
      '--hosted-zone-id',
      zoneId,
      '--change-batch',
      `file://${f.replace(/\\/g, '/')}`
    ]);
    console.log(out.trim() || 'change-resource-record-sets OK');
  } finally {
    try {
      unlinkSync(f);
    } catch {
      /* ignore */
    }
  }
}

function quoteRoute53Value(type, value) {
  const v = value.replace(/\.$/, '');
  if (type === 'TXT' && !v.startsWith('"')) {
    const chunks = v.match(/.{1,255}/g) || [v];
    return chunks.map((c) => `"${c}"`).join(' ');
  }
  return v.endsWith('.') ? v : `${v}.`;
}

async function main() {
  if (!appId) {
    console.error('Set AMPLIFY_APP_ID.');
    process.exit(1);
  }

  let data;
  let dnsReady = false;
  for (let attempt = 0; attempt < 40; attempt++) {
    data = await getAssociation();
    const da = data.domainAssociation;
    if (!da) throw new Error('Unexpected get-domain-association response.');

    const status = da.domainStatus;
    const subs = da.subDomains || [];
    dnsReady =
      subs.length > 0 &&
      subs.every((s) => s.dnsRecord && String(s.dnsRecord).trim().length > 0);

    console.log(
      `domainStatus=${status} subDomains=${subs.length} dnsReady=${dnsReady}`
    );

    if (dnsReady) break;
    if (status === 'FAILED') {
      throw new Error(
        `Amplify domain association is ${status}: ${da.statusReason || 'no reason'}`
      );
    }
    console.log(`Waiting for Amplify to publish DNS targets (${attempt + 1}/40)...`);
    await sleep(15000);
  }

  const da = data.domainAssociation;
  if (
    !dnsReady ||
    !(da.subDomains || []).every(
      (s) => s.dnsRecord && String(s.dnsRecord).trim().length > 0
    )
  ) {
    const missing = (da.subDomains || [])
      .filter((s) => !s.dnsRecord || String(s.dnsRecord).trim().length === 0)
      .map((s) => s.subDomainSetting?.prefix || '(apex)')
      .join(', ');
    throw new Error(
      [
        `Timed out before Amplify returned dnsRecord for every subdomain (missing: ${missing}).`,
        'Check AWS Console -> Amplify -> apps/' + appId + ' -> Domain management.',
        'Common causes:',
        ' - Domain association is FAILED: re-create it in the console.',
        ' - Hosted zone for ' + apex + ' not in this account: move the zone or use the right account.',
        ' - Branch does not exist in the Amplify app yet: push to dev/main first.'
      ].join('\n')
    );
  }
  const collected = [];

  const certStrings = [
    da.certificateVerificationDNSRecord,
    da.certificate?.certificateVerificationDNSRecord
  ].filter(Boolean);

  for (const c of certStrings) {
    for (const line of String(c).split('\n')) {
      if (line.trim()) {
        collected.push(...parseDnsLine(line, null, apex));
      }
    }
  }

  for (const sub of da.subDomains || []) {
    const prefix = sub.subDomainSetting?.prefix || '';
    collected.push(...parseDnsLine(sub.dnsRecord, prefix || null, apex));
  }

  const zoneId = hostedZoneId();
  console.log(`Upserting ${collected.length} record(s) into hosted zone ${zoneId}`);
  upsertBatch(zoneId, collected);
  console.log('Done. DNS may take a few minutes to propagate (check: nslookup -type=CNAME dev.' + apex + ')');
}

await main();

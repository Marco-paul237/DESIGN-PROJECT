import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { AccessEvent } from '../../../shared/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const AUDIT_LOG_PATH = path.join(__dirname, '../../data/audit_trail.log');

export class AuditService {
  private lastHash: string = '0'.repeat(64);

  constructor() {
    if (!fs.existsSync(path.dirname(AUDIT_LOG_PATH))) {
      fs.mkdirSync(path.dirname(AUDIT_LOG_PATH), { recursive: true });
    }
  }

  async logEvent(event: Omit<AccessEvent, 'id'>): Promise<AccessEvent> {
    const id = crypto.randomBytes(16).toString('hex');
    const fullEvent: AccessEvent = { ...event, id };
    
    // Cryptographic sealing: link this log entry to the previous one
    const entryData = JSON.stringify(fullEvent) + this.lastHash;
    const currentHash = crypto.createHash('sha256').update(entryData).digest('hex');
    
    const signedEntry = {
      event: fullEvent,
      prevHash: this.lastHash,
      hash: currentHash,
      sealedAt: new Date().toISOString()
    };

    fs.appendFileSync(AUDIT_LOG_PATH, JSON.stringify(signedEntry) + '\n');
    this.lastHash = currentHash;
    
    return fullEvent;
  }

  getLogs(): AccessEvent[] {
    if (!fs.existsSync(AUDIT_LOG_PATH)) return [];
    const lines = fs.readFileSync(AUDIT_LOG_PATH, 'utf-8').trim().split('\n');
    return lines.map(line => JSON.parse(line).event);
  }
}

export const auditService = new AuditService();

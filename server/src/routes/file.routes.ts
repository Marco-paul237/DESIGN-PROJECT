import { Router } from 'express';
import { storageService } from '../services/storage.service.js';
import { iapMiddleware, AuthRequest } from '../middleware/iap.middleware.js';
import { auditService } from '../services/audit.service.js';

const router = Router();

// Secure file upload
router.post('/upload', iapMiddleware, async (req: AuthRequest, res) => {
  const { name, type, size, security } = req.body;
  // In a real app, use multer for file buffer
  const dummyBuffer = Buffer.from('Sensitive IP Content Simulation');
  
  try {
    const file = await storageService.uploadFile(dummyBuffer, {
      name,
      type,
      size,
      owner: req.user?.username || 'unknown',
      accessLevel: 'manage',
      security: security || { isSensitive: true, watermarkEnabled: true, geofenceEnabled: false }
    });
    
    res.status(201).json(file);
  } catch (error) {
    res.status(500).json({ error: 'Upload failed' });
  }
});

// Secure file retrieval
router.get('/:id', iapMiddleware, async (req: AuthRequest, res) => {
  try {
    const fileData = await storageService.getFile(req.params.id);
    if (!fileData) return res.status(404).json({ error: 'File not found' });

    // Log Access Event
    await auditService.logEvent({
      timestamp: new Date().toISOString(),
      userId: req.user?.id || 'anonymous',
      userName: req.user?.username || 'anonymous',
      fileId: fileData.meta.id,
      fileName: fileData.meta.name,
      action: fileData.meta.accessLevel,
      location: { city: 'New York', country: 'USA' }, // Simulated
      riskScore: req.user?.riskScore || 0,
      anomalyDetected: (req.user?.riskScore || 0) > 50
    });

    res.json({
      meta: fileData.meta,
      content: fileData.buffer.toString('base64') // Base64 for demo transfer
    });
  } catch (error) {
    res.status(500).json({ error: 'Retrieval failed' });
  }
});

router.get('/audit/logs', iapMiddleware, async (req, res) => {
  try {
    const logs = auditService.getLogs();
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch logs' });
  }
});

export default router;

import { Router } from 'express'
import multer from 'multer'
import {
  analyzeDiagnosis,
  deleteDiagnosis,
  getDiagnosisDetail,
  listDiagnoses,
  saveDiagnosis,
} from '../controllers/diagnoses-controller.js'
import { optionalAuth, requireAuth } from '../middleware/auth.js'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
})

function maybeMultipart(req, res, next) {
  if (req.is('multipart/form-data')) {
    upload.any()(req, res, (err) => {
      if (err) {
        next(err)
        return
      }
      if (!req.file && Array.isArray(req.files) && req.files.length > 0) {
        req.file = req.files[0]
      }
      next()
    })
    return
  }
  next()
}

const router = Router()

router.post('/analyze', optionalAuth, maybeMultipart, analyzeDiagnosis)
router.post('/', requireAuth, saveDiagnosis)
router.get('/', requireAuth, listDiagnoses)
router.get('/:id', requireAuth, getDiagnosisDetail)
router.delete('/:id', requireAuth, deleteDiagnosis)

export default router
